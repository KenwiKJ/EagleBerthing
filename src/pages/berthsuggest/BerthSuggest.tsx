/**
 * BerthSuggest.tsx  — Material UI edition
 *
 * All custom CSS replaced with MUI components & system.
 * Scoring logic, types, and props unchanged.
 *
 * Integration in GraphManageBerth:
 *   import BerthSuggestionModal, { BerthSuggestionButton } from "../berthsuggest/BerthSuggest";
 *
 *   const [suggestionOpen, setSuggestionOpen] = useState(false);
 *
 *   <BerthSuggestionButton onClick={() => setSuggestionOpen(true)} />
 *
 *   <BerthSuggestionModal
 *     open={suggestionOpen}
 *     onClose={() => setSuggestionOpen(false)}
 *     groups={groups}
 *     tasks={tasks}
 *     weather="clear"
 *     onAccept={(vesId, berthId) => console.log("accepted", vesId, berthId)}
 *     onReject={(vesId) => console.log("rejected", vesId)}
 *   />
 */

import React, {
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import { useTranslation } from "react-i18next";

// MUI imports
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  LinearProgress,
  Tooltip,
  Stack,
  Divider,
  Paper,
  alpha,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CheckIcon from "@mui/icons-material/Check";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AnchorIcon from "@mui/icons-material/Anchor";
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import StraightenIcon from "@mui/icons-material/Straighten";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import GrainIcon from "@mui/icons-material/Grain";
import UmbrellaIcon from "@mui/icons-material/Umbrella";
import ThunderstormIcon from "@mui/icons-material/Thunderstorm";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import { SvgIconProps } from "@mui/material/SvgIcon";

// ─── Design tokens ────────────────────────────────────────────────────────────
const ACCENT = "#6C3FC5";
const ACCENT_DARK = "#4c1d95";
const ACCENT_LIGHT = "#f5f3ff";
const ACCENT_BORDER = "#c4b5fd";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface BerthTimelineGroup {
  id: string;
  title: string;
  vesselCount: number;
  meterMarkings: number[];
}

export interface BerthTimelineItem {
  id: string;
  vesName: string;
  kdTo: string;
  reqStartTs: string;
  reqEndTs: string;
  vesselLength: number;
  startMeter: number;
  gangNumbers: number[];
  status: string;
  portCode: string;
  moves?: number;
  movesPlanned?: number;
  cmph?: number;
  barPosition?: "top" | "bottom";
  company?: string;
  companyCode?: string;
  serviceCode?: string;
  serviceName?: string;
  direction?: string;
  voyageIn?: string;
  voyageOut?: string;
  arrivalDraft?: number;
  departureDraft?: number;
  depth?: number;
  bmph?: number;
  bmphPlanned?: number;
  craneLift?: number;
}

// ─── Static berth data ────────────────────────────────────────────────────────
const BERTH_STATIC: Record<string, { cranes: number; baseCmph: number }> = {
  "Berth East #1":  { cranes: 4, baseCmph: 25 },
  "Berth West #2":  { cranes: 3, baseCmph: 24 },
  "Berth North #3": { cranes: 3, baseCmph: 23 },
  "Berth South #4": { cranes: 4, baseCmph: 26 },
};

// ─── Weather options ──────────────────────────────────────────────────────────
export const WEATHER_OPTIONS = [
  { val: "clear" as const, label: "Clear",        penalty: 1.00, Icon: WbSunnyIcon },
  { val: "rain"  as const, label: "Light rain",   penalty: 0.85, Icon: GrainIcon },
  { val: "heavy" as const, label: "Heavy rain",   penalty: 0.65, Icon: UmbrellaIcon },
  { val: "storm" as const, label: "Storm/Wind",   penalty: 0.40, Icon: ThunderstormIcon },
];
export type WeatherVal = (typeof WEATHER_OPTIONS)[number]["val"];

// ─── Prev vessel info ─────────────────────────────────────────────────────────
export interface PrevVesselInfo {
  vesName: string;
  etd: Date;
  gapHours: number;
  isBerthEmpty: boolean;
}

// ─── Internal types ───────────────────────────────────────────────────────────
interface ScoredBerth {
  id: string;
  label: string;
  berthLength: number;
  cranes: number;
  effectiveCmph: number;
  totalThroughput: number;
  hoursNeeded: number;
  availableLength: number;
  occupiedCount: number;
  fits: boolean;
  margin: number;
  score: number;
  prevVessel: PrevVesselInfo | null;
}

interface VesselSuggestion {
  vessel: BerthTimelineItem;
  ranked: ScoredBerth[];
  bestBerth: ScoredBerth | null;
  decision: "pending" | "accepted" | "rejected";
  acceptedBerthId?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function calcPrevVesselInfo(
  allTasks: BerthTimelineItem[],
  groupId: string,
  incomingEta: Date,
  excludeVesId: string,
): PrevVesselInfo | null {
  const now = new Date();
  const SIX_HOURS_MS = 6 * 3_600_000;
  const berthTasks = allTasks.filter((t) => t.kdTo === groupId && t.id !== excludeVesId);
  if (berthTasks.length === 0) return null;
  const candidates = berthTasks.filter((t) => {
    const etd = new Date(t.reqEndTs);
    return incomingEta.getTime() - etd.getTime() >= -SIX_HOURS_MS;
  });
  if (candidates.length === 0) return null;
  const closest = candidates.reduce((best, t) => {
    const da = Math.abs(incomingEta.getTime() - new Date(best.reqEndTs).getTime());
    const db = Math.abs(incomingEta.getTime() - new Date(t.reqEndTs).getTime());
    return db < da ? t : best;
  });
  const etd = new Date(closest.reqEndTs);
  const gapHours = (incomingEta.getTime() - etd.getTime()) / 3_600_000;
  const isBerthEmpty = !berthTasks.some((t) => {
    const s = new Date(t.reqStartTs);
    const e = new Date(t.reqEndTs);
    return s <= now && e >= now;
  });
  return { vesName: closest.vesName, etd, gapHours, isBerthEmpty };
}

function scoreAllBerths(
  groups: BerthTimelineGroup[],
  allTasks: BerthTimelineItem[],
  vessel: BerthTimelineItem,
  weatherPenalty: number,
): ScoredBerth[] {
  const now = new Date();
  const vesLen   = vessel.vesselLength;
  const vesMoves = vessel.moves ?? vessel.movesPlanned ?? 500;
  const vesCmph  = vessel.cmph ?? 20;
  const incomingEta = new Date(vessel.reqStartTs);

  return groups
    .map((g): ScoredBerth => {
      const st = BERTH_STATIC[g.id] ?? { cranes: 2, baseCmph: 20 };
      const minM = g.meterMarkings[0] ?? 0;
      const maxM = g.meterMarkings[g.meterMarkings.length - 1] ?? 300;
      const berthLength = maxM - minM;
      const occupyingTasks = allTasks.filter((t) => {
        if (t.kdTo !== g.id || t.id === vessel.id) return false;
        const s = new Date(t.reqStartTs);
        const e = new Date(t.reqEndTs);
        return s <= now && e >= now;
      });
      const occupiedLength = occupyingTasks.reduce((acc, t) => acc + t.vesselLength + 14, 0);
      const availableLength = berthLength - occupiedLength;
      const fits  = availableLength >= vesLen;
      const margin = availableLength - vesLen;
      const effectiveCmph   = Math.min(vesCmph, st.baseCmph) * weatherPenalty;
      const totalThroughput = effectiveCmph * st.cranes;
      const hoursNeeded     = totalThroughput > 0 ? vesMoves / totalThroughput : 999;
      const score = fits
        ? totalThroughput * 2.5 + Math.min(margin / 15, 6) * 2 - hoursNeeded * 1.2 - occupyingTasks.length * 6
        : -9999;
      const prevVessel = calcPrevVesselInfo(allTasks, g.id, incomingEta, vessel.id);
      return {
        id: g.id, label: g.title, berthLength, cranes: st.cranes,
        effectiveCmph, totalThroughput, hoursNeeded,
        availableLength, occupiedCount: occupyingTasks.length,
        fits, margin, score, prevVessel,
      };
    })
    .sort((a, b) => b.score - a.score);
}

function fmtDateShort(d: Date): string {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return `${days[d.getDay()]} ${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function fmtGap(h: number): string {
  const a = Math.abs(h);
  return a < 1 ? `${Math.round(a * 60)} min` : `${a.toFixed(1)} hrs`;
}

// ─── PrevVesselChip ───────────────────────────────────────────────────────────
const PrevVesselChip: React.FC<{ prev: PrevVesselInfo | null }> = ({ prev }) => {
  const { t } = useTranslation("common");
  if (!prev) {
    return (
      <Box display="flex" alignItems="center" gap={0.75}
        sx={{ px: 1, py: 0.4, border: "1px solid", borderColor: "divider",
              borderRadius: 1, bgcolor: "grey.50", width: "fit-content" }}>
        <FiberManualRecordIcon sx={{ fontSize: 8, color: "grey.400" }} />
        <Typography variant="caption" color="text.secondary">
          {t("Berth empty — no previous vessel")}
        </Typography>
      </Box>
    );
  }

  const { vesName, etd, gapHours, isBerthEmpty } = prev;
  const etdStr = fmtDateShort(etd);
  const gapStr = fmtGap(gapHours);

  let dotColor: string;
  let detail: string;

  if (gapHours < 0) {
    dotColor = "#f87171";
    detail   = t("still berthed · ETD {{etd}} · overlap {{gap}}", { etd: etdStr, gap: gapStr });
  } else if (isBerthEmpty) {
    dotColor = "#22c55e";
    detail   = t("departed · ETD {{etd}} · gap {{gap}}", { etd: etdStr, gap: gapStr });
  } else {
    dotColor = "#f59e0b";
    detail   = t("ETD {{etd}} · gap {{gap}}", { etd: etdStr, gap: gapStr });
  }

  return (
    <Box display="flex" alignItems="center" gap={0.75}
      sx={{ px: 1, py: 0.5, border: "1px solid", borderColor: "divider",
            borderRadius: 1, bgcolor: "grey.50", width: "fit-content", flexWrap: "wrap" }}>
      <FiberManualRecordIcon sx={{ fontSize: 8, color: dotColor, flexShrink: 0 }} />
      <Typography variant="caption" fontWeight={600} color="text.primary">
        {vesName}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        — {detail}
      </Typography>
    </Box>
  );
};

// ─── StatRow ──────────────────────────────────────────────────────────────────
const StatRow: React.FC<{
  icon: React.ReactElement<SvgIconProps>;
  label: string;
  value: string;
  hint?: string;
  valueColor?: string;
  isTop?: boolean;
}> = ({ icon, label, value, hint, valueColor, isTop }) => (
  <Box display="flex" alignItems="baseline" gap={1}>
    <Box display="flex" alignItems="center" gap={0.5} sx={{ minWidth: 148 }}>
      {React.cloneElement(icon, {
        sx: { fontSize: 12, color: isTop ? alpha(ACCENT, 0.7) : "text.disabled", mb: "-1px" }
      })}
      <Typography variant="caption"
        sx={{ color: isTop ? alpha(ACCENT_DARK, 0.8) : "text.secondary", fontWeight: 500 }}>
        {label}
      </Typography>
    </Box>
    <Typography variant="caption"
      sx={{ fontFamily: "monospace", fontWeight: 700,
            color: valueColor ?? (isTop ? ACCENT_DARK : "text.primary") }}>
      {value}
    </Typography>
    {hint && (
      <Typography variant="caption" sx={{ color: isTop ? alpha(ACCENT, 0.55) : "text.disabled" }}>
        {hint}
      </Typography>
    )}
  </Box>
);

// ─── BerthRow ─────────────────────────────────────────────────────────────────
const BerthRow: React.FC<{
  berth: ScoredBerth;
  rank: number;
  isChosen: boolean;
}> = ({ berth, rank, isChosen }) => {
  const { t } = useTranslation("common");
  const isTop    = rank === 1 && berth.fits;
  const isSecond = rank === 2 && berth.fits;

  const bgColor = isTop
    ? alpha(ACCENT, 0.06)
    : isSecond
    ? alpha("#16a34a", 0.05)
    : "transparent";

  const borderColor = isTop
    ? ACCENT_BORDER
    : isSecond
    ? alpha("#16a34a", 0.4)
    : "divider";

  const rankBg = isTop ? ACCENT : isSecond ? "#16a34a" : "#e5e7eb";
  const rankColor = isTop || isSecond ? "#fff" : "#6b7280";

  const hintText =
    rank === 1 ? t("Best recommendation — highest throughput & most efficient space")
    : rank === 2 ? t("Good alternative — slightly lower performance than top pick")
    : t("Backup alternative — available if top 2 berths are full");

  const durColor = berth.hoursNeeded > 24 ? "#dc2626" : berth.hoursNeeded > 12 ? "#d97706" : "#16a34a";

  return (
    <Paper variant="outlined" sx={{
      p: 1.5, borderRadius: 2, bgcolor: bgColor,
      borderColor, opacity: berth.fits ? 1 : 0.45,
      transition: "box-shadow 0.15s",
      "&:hover": berth.fits ? { boxShadow: 2 } : {},
    }}>
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        {/* Rank badge */}
        <Box sx={{
          width: 24, height: 24, borderRadius: "50%",
          bgcolor: rankBg, color: rankColor,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 11, fontWeight: 700, flexShrink: 0, mt: 0.2,
        }}>
          {rank}
        </Box>

        <Box flex={1} minWidth={0}>
          {/* Berth name + chosen tag */}
          <Stack direction="row" alignItems="center" spacing={1} mb={0.25}>
            <Typography variant="body2" fontWeight={700}
              sx={{ color: isTop ? ACCENT_DARK : isSecond ? "#14532d" : "text.primary" }}>
              {berth.label}
            </Typography>
            {isChosen && (
              <Chip label={t("← selected")} size="small"
                sx={{ height: 16, fontSize: 9.5, fontWeight: 700, bgcolor: "#dcfce7",
                      color: "#15803d", border: "none", "& .MuiChip-label": { px: 0.75 } }} />
            )}
          </Stack>

          {/* Rank hint */}
          {berth.fits && (
            <Typography variant="caption" fontStyle="italic" mb={0.75} display="block"
              sx={{ color: isTop ? ACCENT : isSecond ? "#15803d" : "text.disabled" }}>
              {hintText}
            </Typography>
          )}

          {/* Prev vessel */}
          <Box mb={0.75}>
            <PrevVesselChip prev={berth.prevVessel} />
          </Box>

          {/* Stats */}
          {berth.fits ? (
            <Stack spacing={0.4}>
              <StatRow icon={<AccessTimeIcon />} label={t("Estimated duration")}
                value={`${berth.hoursNeeded.toFixed(1)} hrs`}
                hint={t("— until loading/unloading complete")}
                valueColor={durColor} isTop={isTop} />
              <StatRow icon={<PrecisionManufacturingIcon />} label={t("Crane count")}
                value={`${berth.cranes} units`}
                hint={t("— cranes available at this berth")} isTop={isTop} />
              <StatRow icon={<Inventory2Icon />} label={t("Throughput")}
                value={`${Math.round(berth.totalThroughput)} moves/hr`}
                hint={t("— all crane capacity × CMPH")} isTop={isTop} />
              <StatRow icon={<StraightenIcon />} label={t("Remaining space")}
                value={`+${Math.round(berth.margin)} m`}
                hint={t("— free berth length")}
                valueColor="#16a34a" isTop={isTop} />
              {berth.occupiedCount > 0 && (
                <StatRow icon={<AnchorIcon />} label={t("Active vessels")}
                  value={`${berth.occupiedCount} vessel(s)`}
                  hint={t("— currently occupying berth")}
                  valueColor="#d97706" isTop={isTop} />
              )}
            </Stack>
          ) : (
            <Chip label={t("✗ Does not fit — short by {{meters}} m", { meters: Math.round(-berth.margin) })}
              size="small"
              sx={{ bgcolor: "#fee2e2", color: "#991b1b", border: "1.5px solid #fca5a5",
                    fontWeight: 600, height: 22, "& .MuiChip-label": { px: 1 } }} />
          )}
        </Box>
      </Stack>
    </Paper>
  );
};

// ─── VesselCard ───────────────────────────────────────────────────────────────
const VesselCard: React.FC<{
  suggestion: VesselSuggestion;
  onAccept: (vesId: string, berthId: string) => void;
  onReject: (vesId: string) => void;
}> = ({ suggestion, onAccept, onReject }) => {
  const { t } = useTranslation("common");
  const { vessel, ranked, bestBerth, decision } = suggestion;
  const top3 = ranked.slice(0, 3);
  const allNoFit = ranked.every((b) => !b.fits);

  const cardBorderColor =
    decision === "accepted" ? "#86efac" :
    decision === "rejected" ? "#fca5a5" :
    "divider";

  const statusChip =
    decision === "accepted" ? { label: t("✓ Accepted"),  bg: "#dcfce7", color: "#15803d", border: "#86efac" } :
    decision === "rejected" ? { label: t("✗ Rejected"),  bg: "#fee2e2", color: "#991b1b", border: "#fca5a5" } :
    { label: t("Arriving"), bg: "#fef3c7", color: "#92400e", border: "#fde68a" };

  return (
    <Paper variant="outlined" sx={{
      borderRadius: 2, overflow: "hidden", mb: 1.5,
      borderColor: cardBorderColor,
      opacity: decision === "rejected" ? 0.55 : 1,
      transition: "opacity 0.2s, transform 0.2s",
      transform: decision === "rejected" ? "scale(0.985)" : "none",
      boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
    }}>
      {/* Vessel Header */}
      <Box sx={{ px: 2, py: 1.25, display: "flex", alignItems: "flex-start", gap: 1.25,
                 borderBottom: "1px solid", borderColor: "divider" }}>
        <Box sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: ACCENT_LIGHT, flexShrink: 0,
                   display: "flex", alignItems: "center", justifyContent: "center" }}>
          <AnchorIcon sx={{ fontSize: 18, color: ACCENT }} />
        </Box>
        <Box flex={1} minWidth={0}>
          <Typography variant="body2" fontWeight={700} color="text.primary" lineHeight={1.2}>
            {vessel.vesName}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            {vessel.vesselLength} m
            {vessel.moves     ? ` · ${vessel.moves.toLocaleString()} moves` : ""}
            {vessel.cmph      ? ` · CMPH ${vessel.cmph}` : ""}
            {vessel.portCode  ? ` · ${vessel.portCode}` : ""}
            {` · ETA ${fmtDateShort(new Date(vessel.reqStartTs))}`}
          </Typography>
        </Box>
        <Chip label={statusChip.label} size="small" sx={{
          bgcolor: statusChip.bg, color: statusChip.color,
          border: `1.5px solid ${statusChip.border}`,
          fontWeight: 600, fontSize: 10.5, height: 22,
          "& .MuiChip-label": { px: 1 },
        }} />
      </Box>

      {/* Berth rankings */}
      <Stack spacing={1} sx={{ px: 1.5, pt: 1.25, pb: 1 }}>
        {top3.map((berth, i) => (
          <BerthRow
            key={berth.id}
            berth={berth}
            rank={i + 1}
            isChosen={decision === "accepted" && suggestion.acceptedBerthId === berth.id}
          />
        ))}
        {allNoFit && (
          <Box textAlign="center" py={1.5}>
            <Typography variant="caption" fontWeight={700} color="error.main">
              {t("⚠ No available berth for this vessel")}
            </Typography>
          </Box>
        )}
      </Stack>

      <Divider />

      {/* Actions */}
      {decision === "pending" ? (
        <Box sx={{ px: 1.5, py: 1.25, display: "flex", gap: 1 }}>
          <Tooltip title={!bestBerth ? t("No available berth") : ""}>
            <span style={{ flex: 1 }}>
              <Button
                variant="contained"
                fullWidth
                disabled={!bestBerth}
                onClick={() => bestBerth && onAccept(vessel.id, bestBerth.id)}
                startIcon={<CheckIcon />}
                sx={{
                  height: 34, fontSize: 12, fontWeight: 600, borderRadius: 1.5,
                  background: `linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)`,
                  boxShadow: "0 2px 8px rgba(109,40,217,0.22)",
                  textTransform: "none",
                  "&:hover": { boxShadow: "0 4px 14px rgba(109,40,217,0.32)" },
                }}
              >
                {t("Accept — {{label}}", { label: bestBerth?.label ?? t("No berth available") })}
              </Button>
            </span>
          </Tooltip>
          <Button
            variant="outlined"
            onClick={() => onReject(vessel.id)}
            sx={{ height: 34, fontSize: 12, fontWeight: 500, borderRadius: 1.5,
                  textTransform: "none", borderColor: "divider", color: "text.secondary",
                  flexShrink: 0, "&:hover": { borderColor: "text.secondary", bgcolor: "grey.50" } }}
          >
            {t("Reject")}
          </Button>
        </Box>
      ) : (
        <Box sx={{ px: 1.5, py: 1.25, display: "flex", alignItems: "center", gap: 0.75 }}>
          {decision === "accepted" ? (
            <>
              <CheckIcon sx={{ fontSize: 15, color: "success.main" }} />
              <Typography variant="caption" fontWeight={600} color="success.main">
                {t("Assigned to {{id}}", { id: suggestion.acceptedBerthId })}
              </Typography>
            </>
          ) : (
            <>
              <CloseRoundedIcon sx={{ fontSize: 15, color: "error.main" }} />
              <Typography variant="caption" fontWeight={600} color="error.main">
                {t("Suggestion rejected by planner")}
              </Typography>
            </>
          )}
        </Box>
      )}
    </Paper>
  );
};

// ─── Main Modal ───────────────────────────────────────────────────────────────
export interface BerthSuggestionModalProps {
  open: boolean;
  onClose: () => void;
  groups: BerthTimelineGroup[];
  tasks: BerthTimelineItem[];
  weather?: WeatherVal;
  onAccept?: (vesselId: string, berthId: string) => void;
  onReject?: (vesselId: string) => void;
}

const BerthSuggestionModal: React.FC<BerthSuggestionModalProps> = ({
  open, onClose, groups, tasks, weather: externalWeather, onAccept, onReject,
}) => {
  const { t } = useTranslation("common");
  const [weather, setWeather] = useState<WeatherVal>(externalWeather ?? "clear");
  const [suggestions, setSuggestions] = useState<VesselSuggestion[]>([]);

  useEffect(() => { if (externalWeather) setWeather(externalWeather); }, [externalWeather]);

  useEffect(() => {
    if (!open) return;
    const penalty = WEATHER_OPTIONS.find((w) => w.val === weather)!.penalty;
    const arriving = tasks.filter((t) => t.status === "Arriving");
    setSuggestions(arriving.map((vessel) => {
      const ranked = scoreAllBerths(groups, tasks, vessel, penalty);
      return { vessel, ranked, bestBerth: ranked.find((b) => b.fits) ?? null, decision: "pending" };
    }));
  }, [open, tasks, groups, weather]);

  const handleAccept = useCallback((vesId: string, berthId: string) => {
    setSuggestions((p) => p.map((s) =>
      s.vessel.id === vesId ? { ...s, decision: "accepted", acceptedBerthId: berthId } : s,
    ));
    onAccept?.(vesId, berthId);
  }, [onAccept]);

  const handleReject = useCallback((vesId: string) => {
    setSuggestions((p) => p.map((s) =>
      s.vessel.id === vesId ? { ...s, decision: "rejected" } : s,
    ));
    onReject?.(vesId);
  }, [onReject]);

  const stats = useMemo(() => ({
    total:    suggestions.length,
    accepted: suggestions.filter((s) => s.decision === "accepted").length,
    rejected: suggestions.filter((s) => s.decision === "rejected").length,
    pending:  suggestions.filter((s) => s.decision === "pending").length,
  }), [suggestions]);

  const pct = stats.total > 0
    ? Math.round(((stats.accepted + stats.rejected) / stats.total) * 100)
    : 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3, overflow: "hidden", maxHeight: "90vh" } }}
    >
      {/* ── DialogTitle ── */}
      <DialogTitle
        sx={{
          background: `linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)`,
          color: "#fff", px: 2.5, py: 1.25,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography variant="subtitle1" fontWeight={600} fontSize={15} lineHeight={1.3}>
            {t("Berth Position Suggestion")}
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.78 }}>
            {stats.total === 0
              ? t("No vessels with Arriving status at the moment")
              : t("{{count}} Arriving vessel(s) · previous vessel ETD info shown per berth", { count: stats.total })}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose}
          sx={{ color: "#fff", bgcolor: "rgba(255,255,255,0.15)",
                "&:hover": { bgcolor: "rgba(255,255,255,0.28)" } }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      {/* ── Weather toolbar ── */}
      <Box sx={{ px: 2.5, py: 1, display: "flex", alignItems: "center", gap: 1,
                 flexWrap: "wrap", borderBottom: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
        <Typography variant="caption" fontWeight={600} color="text.secondary" mr={0.5}>
          {t("Weather:")}
        </Typography>
        {WEATHER_OPTIONS.map(({ val, label, Icon }) => (
          <Button
            key={val}
            size="small"
            variant={weather === val ? "contained" : "outlined"}
            startIcon={<Icon sx={{ fontSize: "14px !important" }} />}
            onClick={() => setWeather(val)}
            sx={{
              borderRadius: 5, fontSize: 11.5, fontWeight: 500, textTransform: "none",
              height: 28, px: 1.25,
              ...(weather === val
                ? { bgcolor: ACCENT_LIGHT, color: ACCENT, borderColor: ACCENT,
                    boxShadow: "none", fontWeight: 600,
                    "&:hover": { bgcolor: alpha(ACCENT, 0.12) } }
                : { borderColor: "divider", color: "text.secondary",
                    "&:hover": { borderColor: "text.secondary", bgcolor: "grey.50" } }
              ),
            }}
          >
            {t(label)}
          </Button>
        ))}
      </Box>

      {/* ── Progress ── */}
      {stats.total > 0 && (
        <Box sx={{ px: 2.5, py: 0.75, display: "flex", alignItems: "center", gap: 1.5,
                   borderBottom: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
          <Typography variant="caption" color="text.secondary" whiteSpace="nowrap">
            {t("{{x}} / {{total}} completed", { x: stats.accepted + stats.rejected, total: stats.total })}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={pct}
            sx={{ flex: 1, height: 4, borderRadius: 99,
                  bgcolor: "divider", "& .MuiLinearProgress-bar": { bgcolor: ACCENT } }}
          />
          <Typography variant="caption" color="text.secondary" whiteSpace="nowrap">
            {pct}%
          </Typography>
        </Box>
      )}

      {/* ── Body ── */}
      <DialogContent sx={{ p: 2, bgcolor: "#fafafa" }}>
        {suggestions.length === 0 ? (
          <Box display="flex" flexDirection="column" alignItems="center"
            textAlign="center" py={7} gap={1}>
            <AnchorIcon sx={{ fontSize: 40, color: "text.disabled", opacity: 0.5 }} />
            <Typography variant="body2" fontWeight={600} color="text.primary">
              {t("No Arriving vessels")}
            </Typography>
            <Typography variant="caption" color="text.secondary" maxWidth={280} lineHeight={1.6}>
              {t("Suggestions appear automatically when a vessel with status \"Arriving\" exists in the operational schedule.")}
            </Typography>
          </Box>
        ) : (
          suggestions.map((s) => (
            <VesselCard
              key={s.vessel.id}
              suggestion={s}
              onAccept={handleAccept}
              onReject={handleReject}
            />
          ))
        )}
      </DialogContent>

      {/* ── Footer ── */}
      {suggestions.length > 0 && (
        <DialogActions sx={{ px: 2.5, py: 1.25, borderTop: "1px solid", borderColor: "divider",
                             bgcolor: "background.paper", justifyContent: "space-between" }}>
          <Typography variant="caption" color="text.secondary">
            <Box component="span" fontWeight={700} color="success.main">{stats.accepted}</Box>
            {" accepted · "}
            <Box component="span" fontWeight={700} color="error.main">{stats.rejected}</Box>
            {" rejected · "}
            <Box component="span" fontWeight={700} color="text.primary">{stats.pending}</Box>
            {" pending"}
          </Typography>
          <Button
            variant="contained"
            onClick={onClose}
            sx={{
              height: 34, fontSize: 12, fontWeight: 600, borderRadius: 1.5,
              textTransform: "none",
              background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
              boxShadow: "0 2px 8px rgba(109,40,217,0.22)",
              "&:hover": { boxShadow: "0 4px 14px rgba(109,40,217,0.32)" },
            }}
          >
            {t("Done")}
          </Button>
        </DialogActions>
      )}
    </Dialog>
  );
};

export default BerthSuggestionModal;

// ─── Trigger Button ───────────────────────────────────────────────────────────
export const BerthSuggestionButton: React.FC<{
  onClick: () => void;
  arrivingCount?: number;
}> = ({ onClick, arrivingCount }) => {
  const { t } = useTranslation("common");
  return (
  <Button
    onClick={onClick}
    fullWidth
    startIcon={<DirectionsBoatIcon sx={{ fontSize: "1rem !important" }} />}
    variant="outlined"
    size="small"
    sx={{
      height: 34, fontSize: 12, fontWeight: 600,
      borderRadius: "9px", textTransform: "none",
      borderColor: ACCENT_BORDER, bgcolor: ACCENT_LIGHT, color: ACCENT_DARK,
      whiteSpace: "nowrap", width: "100%",
      "&:hover": {
        background: "linear-gradient(135deg,#7c3aed 0%,#6d28d9 100%)",
        color: "#fff", borderColor: "transparent",
        boxShadow: "0 2px 8px rgba(109,40,217,0.28)",
      },
    }}
  >
    {t("Berth Suggest")}
    {arrivingCount != null && arrivingCount > 0 && (
      <Box component="span" sx={{
        ml: 0.75, bgcolor: "#dc2626", color: "#fff",
        fontSize: "0.72rem", fontWeight: 700,
        width: 16, height: 16, borderRadius: "50%",
        display: "inline-flex", alignItems: "center", justifyContent: "center",
      }}>
        {arrivingCount}
      </Box>
    )}
  </Button>
  );
};