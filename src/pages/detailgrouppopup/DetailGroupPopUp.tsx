import { useState, useEffect, memo, useCallback, useMemo, useRef } from "react";
import {
  Box, Button, TextField, Typography, InputAdornment,
  Select, MenuItem, FormControl,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import StraightenIcon from "@mui/icons-material/Straighten";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import GridOnIcon from "@mui/icons-material/GridOn";
import BuildIcon from "@mui/icons-material/Build";
import CommentIcon from "@mui/icons-material/Comment";
import SendIcon from "@mui/icons-material/Send";
import BuildIcon2 from "@mui/icons-material/PrecisionManufacturing";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import AnchorIcon from "@mui/icons-material/Anchor";
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import EventIcon from "@mui/icons-material/Event";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { useTranslation } from "react-i18next";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface TimelineItemForPopup {
  id: string;
  vesName: string;
  kdTo: string;
  reqStartTs: string;
  reqEndTs: string;
  status: string;
  portCode: string;
  vesselLength: number;
  startMeter: number;
  gangNumbers: number[];
  barPosition: "top" | "bottom";
  company?: string;
  companyCode?: string;
  serviceCode?: string;
  serviceName?: string;
  direction?: string;
  voyageIn?: string;
  voyageOut?: string;
  arrivalDraft?: number;
  departureDraft?: number;
  moves?: number;
  movesPlanned?: number;
  depth?: number;
  bmph?: number;
  bmphPlanned?: number;
  cmph?: number;
  craneLift?: number;
}

interface DetailGraphPopupProps {
  open: boolean;
  onClose: () => void;
  task?: TimelineItemForPopup | null;
  vesselName?: string;
  initialTab?: string;
}

// ════════════════════════════════════════════════════════════
//  RUMUS PELABUHAN (Port Calculation Engine) — FIXED
//
//  Logika yang benar:
//  1. CMPH target adalah nilai STANDAR per crane (input user)
//  2. Total BMPH = cmphTarget × jumlah crane aktif
//  3. Durasi Ops = totalMoves / totalBmph  ← berubah sesuai moves & crane
//  4. ETS  = ETB + 75 menit
//  5. ETC  = ETS + Durasi Ops             ← BERUBAH sesuai moves & crane
//  6. ETD  = ETC + 45 menit               ← ikut bergeser
//  7. POf  = ETD + 37 menit               ← ikut bergeser
// ════════════════════════════════════════════════════════════

export interface PortKPI {
  totalMoves: number;
  /** BMPH aktual = cmphTarget × activeCranes */
  bmph: number;
  /** CMPH target per crane */
  cmph: number;
  /** CI = activeCranes (karena semua crane dianggap aktif penuh) */
  ci: number;
  /** ETS: ETB + 75 menit */
  etsMs: number;
  /** ETC: ETS + opsDurMs */
  etcMs: number;
  /** ETD: ETC + 45 menit */
  etdMs: number;
  /** P Off: ETD + 37 menit */
  pOffMs: number;
  /** Proforma Delta ETB (menit) */
  proformaDeltaEtbMin: number;
  /** Proforma Delta ETD (menit) */
  proformaDeltaEtdMin: number;
  /** Durasi operasi murni (ms) = totalMoves / bmph */
  opsDurMs: number;
  /** Terminal Stay = ETD − ETB */
  stayMs: number;
  activeCranes: number;
  cmphTarget: number;
}

export function calcPortKPI(
  discharges: number,
  loads: number,
  restows: number,
  reqStartTs: string,
  reqEndTs: string,
  gangNumbers: number[],
  cmphTarget: number = 25          // CMPH target per crane, default 25
): PortKPI {
  const totalMoves   = discharges + loads + restows;
  const etbMs        = new Date(reqStartTs).getTime();
  const etdBaseMs    = new Date(reqEndTs).getTime();
  const activeCranes = Math.max(1, gangNumbers?.length ?? 4);

  // ── BMPH total = CMPH per crane × jumlah crane ─────────────────────────────
  // Contoh: 25 moves/jam/crane × 4 crane = 100 moves/jam total
  const bmph = cmphTarget * activeCranes;

  // ── Durasi operasi murni ────────────────────────────────────────────────────
  // Durasi (jam) = totalMoves / bmph  →  konversi ke ms
  // Jika moves = 0 maka durasi = 0
  const opsDurMs = bmph > 0 && totalMoves > 0
    ? (totalMoves / bmph) * 3_600_000
    : 0;

  // ── CI = rata-rata crane aktif ──────────────────────────────────────────────
  // Karena kita anggap semua crane bekerja penuh, CI ≈ activeCranes
  // (bisa dikembangkan lebih lanjut jika ada data idle crane)
  const ci = activeCranes;

  // ── Rantai waktu ────────────────────────────────────────────────────────────
  const etsMs  = etbMs    + 75 * 60_000;   // gang setup, buka hatch, first lift
  const etcMs  = etsMs    + opsDurMs;      // selesai operasi crane
  const etdMs  = etcMs    + 45 * 60_000;   // tutup hatch, lepas lashing, customs
  const pOffMs = etdMs    + 37 * 60_000;   // pilot off + tug release

  // ── Terminal Stay ───────────────────────────────────────────────────────────
  const stayMs = etdMs - etbMs;

  // ── Proforma Delta ──────────────────────────────────────────────────────────
  // Proforma referensi = jadwal awal dikurangi 20j27m (konstanta bisnis)
  const proformaEtbRefMs = etbMs     - (20 * 3_600_000 + 27 * 60_000);
  const proformaEtdRefMs = etdBaseMs - (20 * 3_600_000 + 27 * 60_000);

  const proformaDeltaEtbMin = (etbMs  - proformaEtbRefMs) / 60_000;
  const proformaDeltaEtdMin = (etdMs  - proformaEtdRefMs) / 60_000;

  return {
    totalMoves, bmph, cmph: cmphTarget, ci,
    etsMs, etcMs, etdMs, pOffMs,
    proformaDeltaEtbMin, proformaDeltaEtdMin,
    opsDurMs, stayMs,
    activeCranes, cmphTarget,
  };
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

const fmtTimeMs = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

const fmtDeltaMin = (totalMin: number) => {
  const sign = totalMin >= 0 ? "+" : "-";
  const abs  = Math.abs(Math.round(totalMin));
  const h    = Math.floor(abs / 60);
  const m    = abs % 60;
  return `${sign}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const fmtMsDuration = (ms: number) => {
  const totalMin = Math.round(ms / 60_000);
  return `${Math.floor(totalMin / 60)}:${String(totalMin % 60).padStart(2, "0")}`;
};

// ─── Shared sx ───────────────────────────────────────────────────────────────

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    height: 32, fontSize: 13, bgcolor: "white", borderRadius: "4px",
    "& fieldset": { borderColor: "#d0d4d9" },
    "&:hover fieldset": { borderColor: "#999" },
    "&.Mui-focused fieldset": { borderColor: "#7c6faa", borderWidth: "1px" },
  },
  "& .MuiInputBase-input": { py: 0, px: "8px", fontSize: 13, height: 32, boxSizing: "border-box" },
};

const compactFieldSx = {
  "& .MuiOutlinedInput-root": {
    height: 28, fontSize: 12, bgcolor: "white", borderRadius: "4px",
    "& fieldset": { borderColor: "#d0d4d9" },
    "&:hover fieldset": { borderColor: "#999" },
    "&.Mui-focused fieldset": { borderColor: "#7c6faa", borderWidth: "1px" },
  },
  "& .MuiInputBase-input": { py: 0, px: "6px", fontSize: 12, height: 28, boxSizing: "border-box" },
};

const makeMenuProps = (container: HTMLElement | null) => ({
  disableScrollLock: true,
  ...(container ? { container } : {}),
  sx: { zIndex: 10000 },
  PaperProps: { style: { maxHeight: 220 } },
});

const CARGO_CATS    = ["Full", "Empty", "Reefer", "Hazardous", "OOG", "Breakbulk", "Drybulk"];
const CARGO_DEFAULTS: Record<string, [string, string, string]> = {
  Full:      ["300", "15",  "10"],
  Empty:     ["500", "20",  "20"],
  Reefer:    ["200", "10",  "1"],
  Hazardous: ["80",  "45",  "12"],
  OOG:       ["70",  "7",   "28"],
  Breakbulk: ["2",   "6",   "0"],
  Drybulk:   ["150", "8",   "5"],
};
const CARGO_ICONS  = ["◼", "▣", "❄", "◇", "⊞", "⊡", "◭"];
const CARGO_COLORS = ["#2e6b3e","#3d5a6e","#1e7eb8","#666666","#5a5a5a","#7a5a3a","#8b4513"];

const CRANE_COLOR_LIST = [
  "#4CAF50","#2196F3","#9C27B0",
  "#E91E63","#26C6DA","#FF9800",
  "#F44336","#00BCD4","#8BC34A",
  "#FF5722","#607D8B","#3F51B5",
];

const TABS = [
  { id: "berth",    label: "Berth Position",     icon: <StraightenIcon    sx={{ fontSize: 13 }} /> },
  { id: "arrival",  label: "Arrival & Departure", icon: <CompareArrowsIcon sx={{ fontSize: 13 }} /> },
  { id: "moves",    label: "Moves",               icon: <GridOnIcon        sx={{ fontSize: 13 }} /> },
  { id: "cranes",   label: "Cranes",              icon: <BuildIcon         sx={{ fontSize: 13 }} /> },
  { id: "comments", label: "Comments",            icon: <CommentIcon       sx={{ fontSize: 13 }} /> },
];

// ─── Shared inputs ────────────────────────────────────────────────────────────

const DateInput = memo(({ value, onChange, width = 120 }: {
  value: string; onChange: (v: string) => void; width?: number;
}) => (
  <TextField value={value} onChange={e => onChange(e.target.value)} size="small"
    sx={{ ...fieldSx, width }}
    InputProps={{
      endAdornment: (
        <InputAdornment position="end" sx={{ ml: 0, mr: "-2px" }}>
          <CalendarTodayIcon sx={{ fontSize: 14, color: "#666" }} />
        </InputAdornment>
      ),
    }}
  />
));

const TimeInput = memo(({ value, onChange, width = 76 }: {
  value: string; onChange: (v: string) => void; width?: number;
}) => (
  <TextField value={value} onChange={e => onChange(e.target.value)} size="small"
    sx={{ ...fieldSx, width }}
    InputProps={{
      endAdornment: (
        <InputAdornment position="end" sx={{ ml: 0, mr: "-2px" }}>
          <AccessTimeIcon sx={{ fontSize: 14, color: "#666" }} />
        </InputAdornment>
      ),
    }}
  />
));

// ════════════════════════════════════════════════════════════
//  VESSEL TIMELINE — Radio button dihapus, ETC/ETD responsif
// ════════════════════════════════════════════════════════════

interface VesselTimelineProps {
  task: TimelineItemForPopup;
  portKPI: PortKPI;
}

const VesselTimeline = memo(({ task, portKPI }: VesselTimelineProps) => {
  const { t } = useTranslation("common");
  const {
    totalMoves, bmph, cmph, ci,
    etsMs, etcMs, etdMs, pOffMs,
    proformaDeltaEtbMin, proformaDeltaEtdMin,
    opsDurMs, stayMs,
  } = portKPI;

  const etbLabel       = fmtTimeMs(new Date(task.reqStartTs).getTime());
  const proformaEtbLabel = fmtDeltaMin(proformaDeltaEtbMin);
  const proformaEtdLabel = fmtDeltaMin(proformaDeltaEtdMin);

  const dates = useMemo(() => {
    const days = ["Su","Mo","Tu","We","Th","Fr","Sa"];
    const result: string[] = [];
    const cur = new Date(task.reqStartTs);
    cur.setHours(0, 0, 0, 0);
    const endDay = new Date(etdMs);
    endDay.setHours(0, 0, 0, 0);
    while (cur <= endDay) {
      result.push(`${days[cur.getDay()]}, ${cur.getDate()}`);
      cur.setDate(cur.getDate() + 1);
    }
    return result;
  }, [task.reqStartTs, etdMs]);

  const midMonth = useMemo(() => {
    const d = new Date(task.reqStartTs);
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  }, [task.reqStartTs]);

  const VRule = () => (
    <Box sx={{ width: "1px", bgcolor: "#d5cbb8", flexShrink: 0, alignSelf: "stretch", my: "5px", mx: "3px" }} />
  );

  const MidCell = memo(({ label, value, valueColor = "#1a1a1a", size = 14, bold = true }: {
    label: string; value: string; valueColor?: string; size?: number; bold?: boolean;
  }) => (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", px: "4px", flexShrink: 0, height: 30 }}>
      <Typography sx={{ fontSize: 9, color: "#888", lineHeight: 1.2, whiteSpace: "nowrap" }}>{label}</Typography>
      <Typography sx={{ fontSize: size, lineHeight: 1.2, whiteSpace: "nowrap", fontWeight: bold ? 700 : 400, color: valueColor }}>
        {value}
      </Typography>
    </Box>
  ));

  const C_DARK     = "#2c2c3a";
  const C_MED      = "#4a3f6b";
  const C_MED2     = "#5a4f7a";
  const C_WARM     = "#fffbf0";
  const C_PROFORMA = "#ff4444";

  // 7 kolom: ETA | ETB | Proforma-L | MID | ETD | Proforma-R | P Off
  const gridCols = "80px 72px 80px 1fr 84px 80px 72px";
  const C_ETA=1, C_ETB=2, C_PROFL=3, C_MID=4, C_ETD=5, C_PROFR=6, C_POFF=7;

  return (
    <Box sx={{ mb: "4px", borderRadius: "6px", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.18)", border: "1px solid #0f1e28" }}>
      <Box sx={{ display: "grid", gridTemplateColumns: gridCols }}>

        {/* ROW 1 — Terminal Stay */}
        <Box sx={{ gridColumn: C_ETA, bgcolor: C_DARK, height: 18 }} />
        <Box sx={{ gridColumn: `${C_ETB} / ${C_POFF}`, bgcolor: C_MED, height: 18, display: "flex", alignItems: "center", justifyContent: "center", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <Typography sx={{ fontSize: 10, color: "rgba(255,255,255,0.65)", whiteSpace: "nowrap", letterSpacing: "0.3px" }}>
            {t("Terminal Stay")}&nbsp;
            <Box component="span" sx={{ fontWeight: 800, color: "white", fontSize: 11 }}>
              {fmtMsDuration(stayMs)}
            </Box>
          </Typography>
        </Box>
        <Box sx={{ gridColumn: C_POFF, bgcolor: C_DARK, height: 18 }} />

        {/* ROW 2 — Operations */}
        <Box sx={{ gridColumn: C_ETA,   bgcolor: C_DARK, height: 16 }} />
        <Box sx={{ gridColumn: C_ETB,   bgcolor: C_MED,  height: 16 }} />
        <Box sx={{ gridColumn: C_PROFL, bgcolor: C_MED,  height: 16 }} />
        <Box sx={{ gridColumn: C_MID,   bgcolor: C_WARM, height: 16, display: "flex", alignItems: "center", justifyContent: "center", borderLeft: "1px solid #e0d8c8", borderRight: "1px solid #e0d8c8" }}>
          <Typography sx={{ fontSize: 10, color: "#7a6e58", whiteSpace: "nowrap", letterSpacing: "0.2px" }}>
            {t("Operations")}&nbsp;
            <Box component="span" sx={{ fontWeight: 800, color: "#3a3020", fontSize: 11 }}>
              {fmtMsDuration(opsDurMs)}
            </Box>
          </Typography>
        </Box>
        <Box sx={{ gridColumn: C_ETD,   bgcolor: C_MED,  height: 16 }} />
        <Box sx={{ gridColumn: C_PROFR, bgcolor: C_MED,  height: 16 }} />
        <Box sx={{ gridColumn: C_POFF,  bgcolor: C_DARK, height: 16 }} />

        {/* ROW 3 — Main timeline cells */}
        {/* ETA */}
        <Box sx={{ gridColumn: C_ETA, bgcolor: C_DARK, borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", borderRight: "1px solid #0f1e28", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", px: "10px", minHeight: 46 }}>
          <Typography sx={{ fontSize: 9, color: "rgba(255,255,255,0.85)", lineHeight: 1.2, letterSpacing: "0.8px", textTransform: "uppercase" }}>ETA</Typography>
          <Typography sx={{ fontSize: 17, fontWeight: 800, color: "white", lineHeight: 1.3, letterSpacing: "-0.5px" }}>05:15</Typography>
        </Box>

        {/* ETB */}
        <Box sx={{ gridColumn: C_ETB, bgcolor: C_MED, borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", borderRight: `1px solid ${C_MED2}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", px: "10px", minHeight: 46 }}>
          <Typography sx={{ fontSize: 9, color: "rgba(255,255,255,0.85)", lineHeight: 1.2, letterSpacing: "0.8px", textTransform: "uppercase" }}>ETB</Typography>
          <Typography sx={{ fontSize: 17, fontWeight: 800, color: "white", lineHeight: 1.3, letterSpacing: "-0.5px" }}>{etbLabel}</Typography>
        </Box>

        {/* Proforma ETB */}
        <Box sx={{ gridColumn: C_PROFL, bgcolor: C_MED, borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", borderRight: `1px solid ${C_MED2}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", px: "8px", minHeight: 46 }}>
          <Typography sx={{ fontSize: 8, color: "rgba(255,255,255,0.75)", fontStyle: "italic", lineHeight: 1.2, letterSpacing: "0.3px" }}>{t("Proforma")}</Typography>
          <Typography sx={{ fontSize: 13, fontWeight: 800, color: C_PROFORMA, lineHeight: 1.3 }}>{proformaEtbLabel}</Typography>
        </Box>

        {/* MID: ETS | Moves | CMPH | CI | BMPH | ETC — tanpa radio button */}
        <Box sx={{ gridColumn: C_MID, bgcolor: C_WARM, borderTop: "1px solid #ddd6c4", borderBottom: "1px solid #ddd6c4", borderLeft: "1px solid #e0d8c8", borderRight: "1px solid #e0d8c8", display: "flex", alignItems: "center", justifyContent: "space-between", px: "6px", minHeight: 46 }}>
          <MidCell label="ETS" value={fmtTimeMs(etsMs)} />
          <VRule />
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <MidCell label={t("Moves")} value={String(totalMoves)} />
            <MidCell label={t("Proforma")} value={String(task.movesPlanned ?? 1220)} valueColor="#8a7a60" size={13} bold={false} />
          </Box>
          <VRule />
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <MidCell label={t("CMPH/crane")} value={cmph.toFixed(1)} />
            <MidCell label="CI" value={ci.toFixed(0)} valueColor="#5c4f82" size={13} />
          </Box>
          <VRule />
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <MidCell label="BMPH" value={bmph.toFixed(1)} />
            <MidCell label={t("Proforma")} value={String(task.bmphPlanned ?? 47.8)} valueColor="#8a7a60" size={13} bold={false} />
          </Box>
          <VRule />
          <MidCell label="ETC" value={fmtTimeMs(etcMs)} />
        </Box>

        {/* ETD */}
        <Box sx={{ gridColumn: C_ETD, bgcolor: C_MED, borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", borderLeft: `1px solid ${C_MED2}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 46 }}>
          <Typography sx={{ fontSize: 9, color: "rgba(255,255,255,0.85)", lineHeight: 1.2, letterSpacing: "0.8px", textTransform: "uppercase" }}>ETD</Typography>
          <Typography sx={{ fontSize: 17, fontWeight: 800, color: "white", lineHeight: 1.3, letterSpacing: "-0.5px" }}>{fmtTimeMs(etdMs)}</Typography>
        </Box>

        {/* Proforma ETD */}
        <Box sx={{ gridColumn: C_PROFR, bgcolor: C_MED, borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", borderLeft: `1px solid ${C_MED2}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 46 }}>
          <Typography sx={{ fontSize: 8, color: "rgba(255,255,255,0.75)", fontStyle: "italic", lineHeight: 1.2, letterSpacing: "0.3px" }}>{t("Proforma")}</Typography>
          <Typography sx={{ fontSize: 13, fontWeight: 800, color: C_PROFORMA, lineHeight: 1.3 }}>{proformaEtdLabel}</Typography>
        </Box>

        {/* P Off */}
        <Box sx={{ gridColumn: C_POFF, bgcolor: C_DARK, borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", borderLeft: "1px solid #0f1e28", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 46 }}>
          <Typography sx={{ fontSize: 9, color: "rgba(255,255,255,0.85)", lineHeight: 1.2, letterSpacing: "0.8px", textTransform: "uppercase" }}>P Off</Typography>
          <Typography sx={{ fontSize: 17, fontWeight: 800, color: "white", lineHeight: 1.3, letterSpacing: "-0.5px" }}>{fmtTimeMs(pOffMs)}</Typography>
        </Box>

        {/* ROW 4 — Dates */}
        {[C_ETA, C_ETB, C_PROFL].map(col => (
          <Box key={col} sx={{ gridColumn: col, bgcolor: "#ecedf0", height: 18, borderTop: "1px solid #c4b0d8" }} />
        ))}
        <Box sx={{ gridColumn: C_MID, bgcolor: "#ecedf0", height: 18, borderTop: "1px solid #c4b0d8", display: "flex", alignItems: "center" }}>
          {dates.map((d, i) => (
            <Box key={i} sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", borderLeft: i === 0 ? "none" : "1px solid #cdd4da", height: "100%" }}>
              <Typography sx={{ fontSize: 10, fontWeight: 600, color: "#5c4f82" }}>{d}</Typography>
            </Box>
          ))}
        </Box>
        {[C_ETD, C_PROFR, C_POFF].map(col => (
          <Box key={col} sx={{ gridColumn: col, bgcolor: "#ecedf0", height: 18, borderTop: "1px solid #c4b0d8" }} />
        ))}

        {/* ROW 5 — Month */}
        {[C_ETA, C_ETB, C_PROFL].map(col => (
          <Box key={col} sx={{ gridColumn: col, bgcolor: "#e4e4ea", height: 15, borderTop: "1px solid #baaad4" }} />
        ))}
        <Box sx={{ gridColumn: C_MID, bgcolor: "#e4e4ea", height: 15, borderTop: "1px solid #baaad4", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#3a3650", letterSpacing: "0.5px", textTransform: "uppercase" }}>{midMonth}</Typography>
        </Box>
        {[C_ETD, C_PROFR, C_POFF].map(col => (
          <Box key={col} sx={{ gridColumn: col, bgcolor: "#e4e4ea", height: 15, borderTop: "1px solid #baaad4" }} />
        ))}
      </Box>
    </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  KPI PILLS
// ════════════════════════════════════════════════════════════

const KpiPills = memo(({ portKPI }: { portKPI: PortKPI }) => {
  const { t } = useTranslation("common");
  const { bmph, cmph, ci, opsDurMs, etsMs, etcMs, activeCranes } = portKPI;

  const pills = [
    {
      label: "BMPH",
      value: bmph.toFixed(1),
      sub: `${activeCranes} crane × ${cmph.toFixed(1)}`,
      color: bmph >= 40 ? "#1a7a4a" : bmph >= 25 ? "#e07b20" : "#c62828",
      bg:    bmph >= 40 ? "#e8f5ee" : bmph >= 25 ? "#fff8ee" : "#fdf0e8",
    },
    {
      label: t("CMPH / crane"),
      value: cmph.toFixed(1),
      sub: t("target per crane"),
      color: cmph >= 20 ? "#1a7a4a" : cmph >= 15 ? "#e07b20" : "#c62828",
      bg:    cmph >= 20 ? "#e8f5ee" : cmph >= 15 ? "#fff8ee" : "#fdf0e8",
    },
    {
      label: t("Crane Intensity"),
      value: ci.toFixed(0),
      sub: t("cranes active"),
      color: "#5c4f82",
      bg:    "#f0eefb",
    },
    {
      label: t("Ops Duration"),
      value: fmtMsDuration(opsDurMs),
      sub: `${fmtTimeMs(etsMs)} → ${fmtTimeMs(etcMs)}`,
      color: "#3d5a6e",
      bg:    "#eaf3fb",
    },
  ];

  return (
    <Box sx={{ display: "flex", gap: "8px", mb: "8px" }}>
      {pills.map(p => (
        <Box key={p.label} sx={{ flex: 1, bgcolor: p.bg, border: `1px solid ${p.color}33`, borderRadius: "6px", px: "10px", py: "7px", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Typography sx={{ fontSize: 10, color: "#6b7a8a", mb: "2px" }}>{p.label}</Typography>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: p.color, lineHeight: 1.1 }}>{p.value}</Typography>
          <Typography sx={{ fontSize: 9, color: "#8a96a4", mt: "2px", whiteSpace: "nowrap" }}>{p.sub}</Typography>
        </Box>
      ))}
    </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  CMPH TARGET INPUT — input user untuk target per crane
// ════════════════════════════════════════════════════════════

const CmphTargetInput = memo(({ value, onChange }: { value: number; onChange: (v: number) => void }) => {
  const { t } = useTranslation("common");
  return (
  <Box sx={{ display: "flex", alignItems: "center", gap: "8px", mb: "8px", px: "12px", py: "7px", bgcolor: "#eef2fb", border: "1px solid #c8d4ee", borderRadius: "6px" }}>
    <BuildIcon2 sx={{ fontSize: 14, color: "#3d5a8e" }} />
    <Typography sx={{ fontSize: 11, fontWeight: 600, color: "#3d5a8e" }}>{t("Target CMPH per Crane")}</Typography>
    <TextField
      size="small"
      type="number"
      value={value}
      onChange={e => {
        const v = parseFloat(e.target.value);
        if (!isNaN(v) && v > 0) onChange(v);
      }}
      inputProps={{ min: 1, max: 60, step: 0.5 }}
      sx={{ ...fieldSx, width: 80 }}
    />
    <Typography sx={{ fontSize: 11, color: "#6b7a8a" }}>{t("moves/jam/crane")}</Typography>
    <Box sx={{ ml: "auto", px: "8px", py: "2px", borderRadius: "4px", bgcolor: "#d8e6fb", border: "1px solid #b0caf0" }}>
      <Typography sx={{ fontSize: 10, color: "#2d4a80", fontWeight: 600 }}>
        {t("Industri: 20–30 moves/jam/crane")}
      </Typography>
    </Box>
  </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  MOVES TAB
// ════════════════════════════════════════════════════════════

const MovesTab = memo(({ task }: { task: TimelineItemForPopup }) => {
  const { t } = useTranslation("common");
  const [cmphTarget, setCmphTarget] = useState(25);

  const [grid, setGrid] = useState<Record<string, [string, string, string]>>(() =>
    Object.fromEntries(CARGO_CATS.map(c => [c, [...CARGO_DEFAULTS[c]] as [string, string, string]]))
  );

  const setCell = useCallback((cat: string, row: number, val: string) =>
    setGrid(prev => {
      const next = { ...prev, [cat]: [...prev[cat]] as [string, string, string] };
      next[cat][row] = val;
      return next;
    }), []);

  const { discharges, loads, restows } = useMemo(() => ({
    discharges: CARGO_CATS.reduce((s, c) => s + (parseInt(grid[c][0]) || 0), 0),
    loads:      CARGO_CATS.reduce((s, c) => s + (parseInt(grid[c][1]) || 0), 0),
    restows:    CARGO_CATS.reduce((s, c) => s + (parseInt(grid[c][2]) || 0), 0),
  }), [grid]);

  const colTotals = useMemo(() =>
    CARGO_CATS.map(c => grid[c].reduce((s, v) => s + (parseInt(v) || 0), 0)), [grid]);

  // KPI dihitung ulang setiap moves, crane, atau cmphTarget berubah
  const portKPI = useMemo(() =>
    calcPortKPI(discharges, loads, restows, task.reqStartTs, task.reqEndTs, task.gangNumbers, cmphTarget),
    [discharges, loads, restows, task.reqStartTs, task.reqEndTs, task.gangNumbers, cmphTarget]
  );

  const { totalMoves } = portKPI;

  const pieData = useMemo(() => [
    { name: "Discharges", value: discharges, color: "#4a3f6b" },
    { name: "Loads",      value: loads,      color: "#1a7a4a" },
    { name: "Restows",    value: restows,     color: "#e07b20" },
  ], [discharges, loads, restows]);

  const GRID_COLS = "100px repeat(7, minmax(0, 1fr))";

  return (
    <Box>
      {/* CMPH Target Input */}
      <CmphTargetInput value={cmphTarget} onChange={setCmphTarget} />

      {/* Timeline — ETC/ETD berubah sesuai moves & cmphTarget */}
      <VesselTimeline task={task} portKPI={portKPI} />

      {/* KPI Pills */}
      <KpiPills portKPI={portKPI} />

      {/* Moves Visual Summary */}
      <Box sx={{ display: "flex", gap: "12px", mb: "8px", p: "10px 14px", bgcolor: "white", border: "1px solid #d0d6dd", borderRadius: 1, alignItems: "center" }}>
        <Box sx={{ width: 110, height: 110, flexShrink: 0, position: "relative" }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={30} outerRadius={50} paddingAngle={2}>
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(value, name) => [Number(value).toLocaleString(), String(name)]} contentStyle={{ fontSize: 11, borderRadius: 4 }} />
            </PieChart>
          </ResponsiveContainer>
          <Box sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
            <Typography sx={{ fontSize: 9, color: "#888" }}>{t("Total")}</Typography>
            <Typography sx={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a", lineHeight: 1 }}>{totalMoves.toLocaleString()}</Typography>
          </Box>
        </Box>

        <Box sx={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
          {pieData.map(({ name, value, color }) => {
            const pct = totalMoves > 0 ? Math.round((value / totalMoves) * 100) : 0;
            return (
              <Box key={name}>
                <Box sx={{ display: "flex", alignItems: "center", gap: "6px", mb: "3px" }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "2px", bgcolor: color, flexShrink: 0 }} />
                  <Typography sx={{ fontSize: 12, color: "#555", flex: 1 }}>{t(name)}</Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#1a1a1a" }}>{value.toLocaleString()}</Typography>
                  <Typography sx={{ fontSize: 11, color: "#8a96a4", minWidth: 32, textAlign: "right" }}>{pct}%</Typography>
                </Box>
                <Box sx={{ height: 5, bgcolor: "#eaeef2", borderRadius: "3px", overflow: "hidden", ml: "16px" }}>
                  <Box sx={{ width: `${pct}%`, height: "100%", bgcolor: color, borderRadius: "3px", transition: "width 0.3s ease" }} />
                </Box>
              </Box>
            );
          })}
        </Box>

        <Box sx={{ width: "1px", alignSelf: "stretch", bgcolor: "#d0d6dd", mx: "4px" }} />

        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", flexShrink: 0 }}>
          <Typography sx={{ fontSize: 11, color: "#555" }}>{t("Total Moves")}</Typography>
          <Box sx={{ height: 36, border: "1px solid #d0d4d9", borderRadius: "4px", bgcolor: "white", display: "flex", alignItems: "center", overflow: "hidden", minWidth: 110 }}>
            <Box sx={{ width: 32, height: "100%", bgcolor: "#3d5a6e", display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #ccc", flexShrink: 0 }}>
              <Typography sx={{ fontSize: 14, color: "white", lineHeight: 1 }}>⊟</Typography>
            </Box>
            <Typography sx={{ fontSize: 16, fontWeight: 700, px: "12px", color: "#1a1a1a", lineHeight: 1 }}>{totalMoves.toLocaleString()}</Typography>
          </Box>
        </Box>
      </Box>

      {/* Cargo Grid */}
      <Box sx={{ border: "1px solid #d0d6dd", borderRadius: 1, overflow: "hidden", bgcolor: "white", overflowX: "auto" }}>
        <Box sx={{ display: "grid", gridTemplateColumns: GRID_COLS, bgcolor: "#f0f3f6", borderBottom: "2px solid #c8cad0" }}>
          <Box sx={{ py: "6px", px: "10px", borderRight: "1px solid #d0d6dd" }}>
            <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#555", textTransform: "uppercase", letterSpacing: "0.4px" }}>{t("Type")}</Typography>
          </Box>
          {CARGO_CATS.map((cat, ci) => (
            <Box key={cat} sx={{ py: "6px", px: "4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", borderLeft: "1px solid #d0d6dd" }}>
              <Typography sx={{ fontSize: 12, color: CARGO_COLORS[ci], fontWeight: 800, lineHeight: 1 }}>{CARGO_ICONS[ci]}</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#333", whiteSpace: "nowrap" }}>{t(cat)}</Typography>
            </Box>
          ))}
        </Box>

        {(["Discharges", "Loads", "Restows"] as const).map((rowLabel, rowIdx) => (
          <Box key={rowLabel} sx={{ display: "grid", gridTemplateColumns: GRID_COLS, borderBottom: "1px solid #e8eaed", bgcolor: rowIdx % 2 === 1 ? "#fafbfc" : "white", "&:hover": { bgcolor: "#f5f8fa" } }}>
            <Box sx={{ display: "flex", alignItems: "center", px: "10px", py: "6px", borderRight: "1px solid #e0e4e8" }}>
              {rowLabel === "Restows" ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <Typography sx={{ fontSize: 11, color: "#333", fontWeight: 600 }}>{t(rowLabel)}</Typography>
                  <InfoOutlinedIcon sx={{ fontSize: 11, color: "#999" }} />
                </Box>
              ) : (
                <Typography sx={{ fontSize: 11, color: "#333", fontWeight: 600 }}>{t(rowLabel)}</Typography>
              )}
            </Box>
            {CARGO_CATS.map(cat => (
              <Box key={cat} sx={{ display: "flex", alignItems: "center", justifyContent: "center", py: "5px", px: "5px", borderLeft: "1px solid #e0e4e8" }}>
                <TextField size="small" value={grid[cat][rowIdx]} onChange={e => setCell(cat, rowIdx, e.target.value)} sx={{ ...compactFieldSx, width: "100%" }} />
              </Box>
            ))}
          </Box>
        ))}

        <Box sx={{ display: "grid", gridTemplateColumns: GRID_COLS, bgcolor: "#f0f3f6", borderTop: "2px solid #c8cdd4" }}>
          <Box sx={{ display: "flex", alignItems: "center", px: "10px", py: "6px", borderRight: "1px solid #d0d6dd" }}>
            <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#222", textTransform: "uppercase", letterSpacing: "0.3px" }}>{t("Totals")}</Typography>
          </Box>
          {CARGO_CATS.map((cat, ci) => (
            <Box key={cat} sx={{ display: "flex", alignItems: "center", justifyContent: "center", py: "6px", px: "5px", borderLeft: "1px solid #d0d6dd" }}>
              <Box sx={{ height: 28, width: "100%", border: "1px solid #c8cdd4", borderRadius: 1, bgcolor: "white", display: "flex", alignItems: "center", overflow: "hidden" }}>
                <Box sx={{ width: 26, height: "100%", bgcolor: CARGO_COLORS[ci], display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #c8cdd4", flexShrink: 0 }}>
                  <Typography sx={{ fontSize: 10, color: "white", fontWeight: 700, lineHeight: 1 }}>{CARGO_ICONS[ci]}</Typography>
                </Box>
                <Typography sx={{ fontSize: 12, fontWeight: 700, px: "6px", color: "#1a1a1a", lineHeight: 1, whiteSpace: "nowrap" }}>{colTotals[ci]}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  CRANES TAB
// ════════════════════════════════════════════════════════════

const BAR_H = 280;
const BAR_W = 44;

interface CraneChip    { id: string; color: string; checked: boolean; }
interface CraneRowData { craneId: string; startDate: string; startTime: string; endDate: string; endTime: string; }

const CranesTab = memo(({ task, menuContainer }: { task: TimelineItemForPopup; menuContainer: HTMLElement | null }) => {
  const { t } = useTranslation("common");
  const fmt  = useCallback((d: Date) => `${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`, []);
  const fmtT = useCallback((d: Date) => `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`, []);

  const sd = useMemo(() => fmt(new Date(task.reqStartTs)), [task.reqStartTs, fmt]);
  const ed = useMemo(() => fmt(new Date(task.reqEndTs)),   [task.reqEndTs, fmt]);

  const TOTAL_CRANE = 7;

  const [cranes, setCranes] = useState<CraneChip[]>(() =>
    Array.from({ length: TOTAL_CRANE }, (_, i) => ({
      id: `QC${101 + i}`, color: CRANE_COLOR_LIST[i % CRANE_COLOR_LIST.length], checked: true,
    }))
  );

  const [rows, setRows] = useState<CraneRowData[]>(() =>
    Array.from({ length: TOTAL_CRANE }, (_, i) => ({
      craneId: `QC${101 + i}`,
      startDate: sd, startTime: fmtT(new Date(task.reqStartTs)),
      endDate:   ed, endTime:   fmtT(new Date(task.reqEndTs)),
    }))
  );

  const toggleCrane = useCallback((id: string) => {
    setCranes(prev => {
      const isChecked = prev.find(c => c.id === id)?.checked ?? false;
      setRows(prevRows => {
        if (isChecked) return prevRows.filter(r => r.craneId !== id);
        if (prevRows.some(r => r.craneId === id)) return prevRows;
        return [...prevRows, { craneId: id, startDate: sd, startTime: fmtT(new Date(task.reqStartTs)), endDate: ed, endTime: fmtT(new Date(task.reqEndTs)) }];
      });
      return prev.map(c => c.id === id ? { ...c, checked: !c.checked } : c);
    });
  }, [sd, ed, fmtT, task.reqStartTs, task.reqEndTs]);

  const updateRow  = useCallback((idx: number, field: keyof CraneRowData, value: string) =>
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r)), []);
  const addRow     = useCallback((afterIdx: number) =>
    setRows(prev => { const n = [...prev]; n.splice(afterIdx + 1, 0, { ...prev[afterIdx] }); return n; }), []);
  const removeRow  = useCallback((idx: number) => setRows(prev => prev.filter((_, i) => i !== idx)), []);

  const craneBars = useMemo(() =>
    cranes.filter(c => c.checked).map(crane => ({ crane, segs: rows.filter(r => r.craneId === crane.id) })),
    [cranes, rows]);

  const rowGroups = useMemo(() => {
    const order: string[] = [];
    rows.forEach(r => { if (!order.includes(r.craneId)) order.push(r.craneId); });
    return order.map(craneId => ({
      craneId, color: cranes.find(c => c.id === craneId)?.color ?? "#ccc",
      groupRows: rows.map((r, i) => ({ ...r, globalIdx: i })).filter(r => r.craneId === craneId),
    }));
  }, [cranes, rows]);

  const checkedCount = cranes.filter(c => c.checked).length;
  const menuProps    = useMemo(() => makeMenuProps(menuContainer), [menuContainer]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Box sx={{ px: "12px", py: "7px", bgcolor: "#5c4f82", borderRadius: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
        <BuildIcon2 sx={{ fontSize: 14, color: "rgba(255,255,255,0.7)" }} />
        <Typography sx={{ fontSize: 11, fontWeight: 700, color: "white", letterSpacing: "0.5px", textTransform: "uppercase" }}>{t("Crane Assignment")}</Typography>
        <Box sx={{ ml: "auto", px: "8px", py: "2px", borderRadius: "20px", bgcolor: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)" }}>
          <Typography sx={{ fontSize: 10, fontWeight: 700, color: "white" }}>{checkedCount} active</Typography>
        </Box>
      </Box>

      <Box sx={{ display: "flex", gap: "8px", alignItems: "stretch" }}>
        {/* Left panel */}
        <Box sx={{ width: 500, flexShrink: 0, border: "1px solid #dddae6", borderRadius: "6px", bgcolor: "white", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <Box sx={{ px: "12px", py: "8px", bgcolor: "#f4f4f7", borderBottom: "1px solid #dddae6", display: "flex", alignItems: "center", gap: "6px" }}>
            <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#5c4f82", textTransform: "uppercase", letterSpacing: "0.6px" }}>{t("Available Cranes")}</Typography>
          </Box>
          <Box sx={{ display: "flex", gap: "8px", px: "12px", py: "10px", borderBottom: "1px solid #e2e0ea", flexWrap: "wrap" }}>
            {cranes.map(crane => (
              <Box key={crane.id} onClick={() => toggleCrane(crane.id)} sx={{ display: "flex", alignItems: "center", gap: "6px", px: "10px", py: "5px", borderRadius: "20px", cursor: "pointer", userSelect: "none", bgcolor: crane.checked ? `${crane.color}18` : "#f4f6f8", border: `1.5px solid ${crane.checked ? crane.color : "#d0d6dd"}`, "&:hover": { opacity: 0.85 } }}>
                <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: crane.checked ? crane.color : "#c0c8d0", flexShrink: 0 }} />
                <Typography sx={{ fontSize: 11, fontWeight: 700, color: crane.checked ? crane.color : "#8a96a4" }}>{crane.id}</Typography>
                {crane.checked && (
                  <Box sx={{ width: 14, height: 14, borderRadius: "50%", bgcolor: crane.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Box component="span" sx={{ fontSize: 8, color: "white", fontWeight: 900, lineHeight: 1 }}>✓</Box>
                  </Box>
                )}
              </Box>
            ))}
          </Box>
          <Box sx={{ display: "flex", gap: "6px", px: "12px", py: "5px", bgcolor: "#f8f8fb", borderBottom: "1px solid #e2e0ea" }}>
            <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#6b7a8a", width: 200, pl: "7px" }}>{t("Starts")}</Typography>
            <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#6b7a8a" }}>{t("Ends")}</Typography>
          </Box>
          <Box sx={{ overflowY: "auto", flex: 1, px: "12px", py: "6px", "&::-webkit-scrollbar": { width: "4px" }, "&::-webkit-scrollbar-thumb": { bgcolor: "#c8c4d8", borderRadius: "2px" } }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              {rowGroups.map(({ craneId, color, groupRows }) => {
                const isMulti = groupRows.length > 1;
                return (
                  <Box key={craneId} sx={{ display: "flex", alignItems: "stretch", gap: "4px" }}>
                    <Box sx={{ width: 3, flexShrink: 0, bgcolor: color, borderRadius: "2px" }} />
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 0 }}>
                      {groupRows.map(row => (
                        <Box key={row.globalIdx} sx={{ display: "flex", gap: "4px", py: "2px" }}>
                          <DateInput value={row.startDate} onChange={v => updateRow(row.globalIdx, "startDate", v)} width={112} />
                          <TimeInput value={row.startTime} onChange={v => updateRow(row.globalIdx, "startTime", v)} width={70} />
                        </Box>
                      ))}
                    </Box>
                    <Box sx={{ width: 3, flexShrink: 0, bgcolor: color, borderRadius: "2px" }} />
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 0 }}>
                      {groupRows.map(row => (
                        <Box key={row.globalIdx} sx={{ display: "flex", alignItems: "center", gap: "4px", py: "2px" }}>
                          <DateInput value={row.endDate} onChange={v => updateRow(row.globalIdx, "endDate", v)} width={112} />
                          <TimeInput value={row.endTime} onChange={v => updateRow(row.globalIdx, "endTime", v)} width={70} />
                          <Box onClick={() => addRow(row.globalIdx)} sx={{ fontSize: 18, lineHeight: 1, color: "#444", cursor: "pointer", userSelect: "none", px: "2px", display: "flex", alignItems: "center", "&:hover": { color: "#5c4f82" } }}>+</Box>
                          {isMulti && <Box onClick={() => removeRow(row.globalIdx)} sx={{ fontSize: 20, lineHeight: 1, color: "#444", cursor: "pointer", userSelect: "none", px: "2px", display: "flex", alignItems: "center", "&:hover": { color: "#c62828" } }}>−</Box>}
                        </Box>
                      ))}
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>

        {/* Right panel — crane bars */}
        <Box sx={{ flex: 1, border: "1px solid #dddae6", borderRadius: "6px", bgcolor: "white", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <Box sx={{ px: "12px", py: "7px", bgcolor: "#f4f4f7", borderBottom: "1px solid #dddae6", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Typography sx={{ fontSize: 10, color: "#8a96a4", fontWeight: 600 }}>02-3m</Typography>
            <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#5c4f82" }}>ETB: Fr 25, Sep 20 12:50</Typography>
            <Typography sx={{ fontSize: 10, color: "#8a96a4", fontWeight: 600 }}>13-4.5m</Typography>
          </Box>
          <Box sx={{ flex: 1, display: "flex", alignItems: "stretch", gap: "6px", p: "10px" }}>
            {craneBars.map(({ crane, segs }) => {
              const segCount    = segs.length;
              const topLabel    = segs[0]?.startTime ?? "";
              const bottomLabel = segs[segCount - 1]?.endTime ?? "";
              return (
                <Box key={crane.id} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                  <Typography sx={{ fontSize: 9, fontWeight: 800, color: crane.color, letterSpacing: "0.5px" }}>{crane.id}</Typography>
                  <Box sx={{ width: BAR_W, flex: 1, bgcolor: `${crane.color}22`, border: `1.5px solid ${crane.color}88`, borderRadius: "4px", position: "relative", overflow: "hidden", minHeight: BAR_H }}>
                    <Box sx={{ position: "absolute", inset: 0, bgcolor: crane.color, borderRadius: "3px" }} />
                    <Typography sx={{ position: "absolute", top: 6, left: 0, right: 0, fontSize: 10, fontWeight: 700, color: "white", textAlign: "center", zIndex: 1 }}>{topLabel}</Typography>
                    {segs.slice(0, -1).map((seg, i) => {
                      const topPct = ((i + 1) / segCount) * 100;
                      return (
                        <Box key={i}>
                          <Typography sx={{ position: "absolute", top: `calc(${topPct}% - 16px)`, left: 0, right: 0, fontSize: 9, fontWeight: 700, color: "white", textAlign: "center", zIndex: 1 }}>{seg.endTime}</Typography>
                          <Box sx={{ position: "absolute", top: `${topPct}%`, left: 0, right: 0, height: "2px", bgcolor: "rgba(255,255,255,0.6)", zIndex: 1 }} />
                          <Typography sx={{ position: "absolute", top: `calc(${topPct}% + 3px)`, left: 0, right: 0, fontSize: 9, fontWeight: 700, color: "white", textAlign: "center", zIndex: 1 }}>{segs[i + 1]?.startTime ?? ""}</Typography>
                        </Box>
                      );
                    })}
                    <Typography sx={{ position: "absolute", bottom: 6, left: 0, right: 0, fontSize: 10, fontWeight: 700, color: "white", textAlign: "center", zIndex: 1 }}>{bottomLabel}</Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
          <Box sx={{ px: "12px", py: "7px", bgcolor: "#f4f4f7", borderTop: "1px solid #dddae6", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Typography sx={{ fontSize: 10, fontWeight: 700, color: "#5c4f82" }}>ETD: Sa 26, Sep 20 00:50</Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  BERTH POSITION TAB
// ════════════════════════════════════════════════════════════

const selectFieldSx = {
  height: 32, fontSize: 13, bgcolor: "white", borderRadius: "4px",
  "& fieldset": { borderColor: "#d0d4d9" },
  "&:hover fieldset": { borderColor: "#999" },
  "&.Mui-focused fieldset": { borderColor: "#7c6faa", borderWidth: "1px" },
  "& .MuiSelect-select": { py: 0, px: "8px", fontSize: 13, height: 32, display: "flex", alignItems: "center" },
};

const BERTH_SECTIONS  = ["Berth East #1","Berth East #2","Berth East #3","Berth West #1","Berth West #2","Berth West #3","Berth North #1","Berth South #1"];
const BOLLARD_OPTIONS = ["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","16","17","18","19","20"];

const BerthField = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <Box sx={{ display: "flex", flexDirection: "column", gap: "4px" }}>
    <Typography sx={{ fontSize: 11, color: "#6b7a8a", fontWeight: 500, whiteSpace: "nowrap" }}>{label}</Typography>
    {children}
  </Box>
);

const BerthPositionTab = memo(({ task, menuContainer }: { task: TimelineItemForPopup; menuContainer: HTMLElement | null }) => {
  const { t } = useTranslation("common");
  const [cmphTarget, setCmphTarget] = useState(25);

  const portKPI = useMemo(() =>
    calcPortKPI(task.moves ?? 907, 0, 38, task.reqStartTs, task.reqEndTs, task.gangNumbers, cmphTarget),
    [task, cmphTarget]);

  const [position,     setPosition]     = useState("by Bollard");
  const [sectionAft,   setSectionAft]   = useState("Berth East #1");
  const [bollardAft,   setBollardAft]   = useState("17");
  const [offsetAft,    setOffsetAft]    = useState("8.3");
  const [vesselDir,    setVesselDir]    = useState("Starboard");
  const [sectionFore,  setSectionFore]  = useState("Berth East #1");
  const [bollardFore,  setBollardFore]  = useState("06");
  const [offsetFore,   setOffsetFore]   = useState("-14.4");
  const [arrDraft,     setArrDraft]     = useState(String(task.arrivalDraft   ?? "0.00"));
  const [depDraft,     setDepDraft]     = useState(String(task.departureDraft ?? "0.00"));

  const isUnallocated = position === "Unallocated";
  const isByBollard   = position === "by Bollard";
  const dirColor      = vesselDir === "Starboard" ? "#1a7a4a" : "#b84a1a";
  const dirBg         = vesselDir === "Starboard" ? "#e8f5ee" : "#fdf0e8";
  const menuProps     = useMemo(() => makeMenuProps(menuContainer), [menuContainer]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <CmphTargetInput value={cmphTarget} onChange={setCmphTarget} />
      <VesselTimeline task={task} portKPI={portKPI} />

      <Box sx={{ display: "flex", alignItems: "center", gap: "16px", px: "12px", py: "7px", bgcolor: "#5c4f82", borderRadius: "6px" }}>
        <Typography sx={{ fontSize: 11, color: "rgba(255,255,255,0.6)", fontWeight: 600, letterSpacing: "0.5px", textTransform: "uppercase", flexShrink: 0 }}>{t("Position Mode")}</Typography>
        <FormControl sx={{ minWidth: 148 }}>
          <Select value={position} onChange={e => setPosition(e.target.value)} size="small" MenuProps={menuProps} sx={{ height: 30, bgcolor: "rgba(255,255,255,0.12)", borderRadius: "4px", color: "white", fontSize: 13, fontWeight: 600, "& fieldset": { borderColor: "rgba(255,255,255,0.25)" }, "&:hover fieldset": { borderColor: "rgba(255,255,255,0.5)" }, "& .MuiSelect-icon": { color: "rgba(255,255,255,0.7)" }, "& .MuiSelect-select": { py: 0, px: "10px", height: 30, display: "flex", alignItems: "center" } }}>
            <MenuItem value="by Bollard">by Bollard</MenuItem>
            <MenuItem value="by Berth-slot">by Berth-slot</MenuItem>
            <MenuItem value="Unallocated">Unallocated</MenuItem>
          </Select>
        </FormControl>
        <Box sx={{ ml: "auto", px: "10px", py: "3px", borderRadius: "20px", bgcolor: isUnallocated ? "rgba(200,60,60,0.25)" : "rgba(80,200,120,0.2)", border: `1px solid ${isUnallocated ? "rgba(200,60,60,0.4)" : "rgba(80,200,120,0.35)"}` }}>
          <Typography sx={{ fontSize: 10, fontWeight: 700, color: isUnallocated ? "#ff8080" : "#80e8a8", letterSpacing: "0.4px" }}>{isUnallocated ? "UNALLOCATED" : "ALLOCATED"}</Typography>
        </Box>
      </Box>

      {!isUnallocated && (
        <Box sx={{ border: "1px solid #dddae6", borderRadius: "6px", bgcolor: "white", overflow: "hidden" }}>
          {/* AFT */}
          <Box sx={{ display: "flex", gap: 0, borderBottom: "1px solid #e2e0ea" }}>
            <Box sx={{ width: 64, flexShrink: 0, bgcolor: "#f4f4f7", display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #dddae6" }}>
              <Typography sx={{ fontSize: 10, fontWeight: 800, color: "#5c4f82", textTransform: "uppercase", letterSpacing: "1.5px", writingMode: "vertical-rl", transform: "rotate(180deg)" }}>AFT</Typography>
            </Box>
            <Box sx={{ flex: 1, display: "flex", gap: "16px", alignItems: "center", px: "12px", py: "8px", flexWrap: "wrap" }}>
              <BerthField label={t("Section")}>
                <FormControl sx={{ width: 170 }}>
                  <Select value={sectionAft} onChange={e => setSectionAft(e.target.value)} size="small" sx={selectFieldSx} MenuProps={menuProps}>
                    {BERTH_SECTIONS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </Select>
                </FormControl>
              </BerthField>
              {isByBollard && (
                <BerthField label={t("Bollard")}>
                  <FormControl sx={{ width: 78 }}>
                    <Select value={bollardAft} onChange={e => setBollardAft(e.target.value)} size="small" sx={selectFieldSx} MenuProps={menuProps}>
                      {BOLLARD_OPTIONS.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                    </Select>
                  </FormControl>
                </BerthField>
              )}
              <BerthField label={t("Offset (m)")}>
                <TextField size="small" value={offsetAft} onChange={e => setOffsetAft(e.target.value)} sx={{ ...fieldSx, width: 80 }} />
              </BerthField>
              <Box sx={{ width: "1px", alignSelf: "stretch", bgcolor: "#eaeef2", mx: "4px" }} />
              <BerthField label={t("Vessel Direction")}>
                <Box sx={{ display: "flex", gap: "6px", alignItems: "center" }}>
                  <FormControl sx={{ width: 128 }}>
                    <Select value={vesselDir} onChange={e => setVesselDir(e.target.value)} size="small" sx={selectFieldSx} MenuProps={menuProps}>
                      <MenuItem value="Starboard">Starboard</MenuItem>
                      <MenuItem value="Port">Port</MenuItem>
                    </Select>
                  </FormControl>
                  <Box sx={{ px: "8px", height: 32, display: "flex", alignItems: "center", borderRadius: "4px", bgcolor: dirBg, border: `1px solid ${dirColor}22`, flexShrink: 0 }}>
                    <Typography sx={{ fontSize: 10, fontWeight: 700, color: dirColor, letterSpacing: "0.3px" }}>{vesselDir === "Starboard" ? "SB ▶" : "◀ PT"}</Typography>
                  </Box>
                </Box>
              </BerthField>
            </Box>
          </Box>

          {/* FORE */}
          <Box sx={{ display: "flex", gap: 0, borderBottom: "1px solid #e2e0ea" }}>
            <Box sx={{ width: 64, flexShrink: 0, bgcolor: "#f4f4f7", display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #dddae6" }}>
              <Typography sx={{ fontSize: 10, fontWeight: 800, color: "#5c4f82", textTransform: "uppercase", letterSpacing: "1.5px", writingMode: "vertical-rl", transform: "rotate(180deg)" }}>FORE</Typography>
            </Box>
            <Box sx={{ flex: 1, display: "flex", gap: "16px", alignItems: "center", px: "12px", py: "8px", flexWrap: "wrap" }}>
              <BerthField label={t("Section")}>
                <FormControl sx={{ width: 170 }}>
                  <Select value={sectionFore} onChange={e => setSectionFore(e.target.value)} size="small" sx={selectFieldSx} MenuProps={menuProps}>
                    {BERTH_SECTIONS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </Select>
                </FormControl>
              </BerthField>
              {isByBollard && (
                <BerthField label={t("Bollard")}>
                  <FormControl sx={{ width: 78 }}>
                    <Select value={bollardFore} onChange={e => setBollardFore(e.target.value)} size="small" sx={selectFieldSx} MenuProps={menuProps}>
                      {BOLLARD_OPTIONS.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                    </Select>
                  </FormControl>
                </BerthField>
              )}
              <BerthField label={t("Offset (m)")}>
                <TextField size="small" value={offsetFore} onChange={e => setOffsetFore(e.target.value)} sx={{ ...fieldSx, width: 80 }} />
              </BerthField>
            </Box>
          </Box>

          {/* DRAFT */}
          <Box sx={{ display: "flex", gap: 0 }}>
            <Box sx={{ width: 64, flexShrink: 0, bgcolor: "#f4f4f7", display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #dddae6" }}>
              <Typography sx={{ fontSize: 10, fontWeight: 800, color: "#5c4f82", textTransform: "uppercase", letterSpacing: "1.5px", writingMode: "vertical-rl", transform: "rotate(180deg)" }}>DRAFT</Typography>
            </Box>
            <Box sx={{ flex: 1, display: "flex", gap: "16px", alignItems: "center", px: "12px", py: "8px" }}>
              <BerthField label={t("Arrival (m)")}>
                <TextField size="small" value={arrDraft} onChange={e => setArrDraft(e.target.value)} sx={{ ...fieldSx, width: 90 }} />
              </BerthField>
              <Box sx={{ display: "flex", alignItems: "center", mt: "19px", color: "#b0b8c4" }}>
                <ArrowForwardIcon sx={{ fontSize: 18 }} />
              </Box>
              <BerthField label={t("Departure (m)")}>
                <TextField size="small" value={depDraft} onChange={e => setDepDraft(e.target.value)} sx={{ ...fieldSx, width: 90 }} />
              </BerthField>
              {(() => {
                const delta = (parseFloat(depDraft) - parseFloat(arrDraft)).toFixed(2);
                const isPos = parseFloat(delta) >= 0;
                return (
                  <Box sx={{ ml: "4px", px: "10px", height: 32, display: "flex", alignItems: "center", borderRadius: "4px", bgcolor: isPos ? "#e8f5ee" : "#fdf0e8", border: `1px solid ${isPos ? "#a8dfc0" : "#f0c0a0"}`, alignSelf: "flex-end" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: "3px" }}>
                      {isPos ? <TrendingUpIcon sx={{ fontSize: 15, color: "#1a7a4a" }} /> : <TrendingDownIcon sx={{ fontSize: 15, color: "#b84a1a" }} />}
                      <Typography sx={{ fontSize: 12, fontWeight: 700, color: isPos ? "#1a7a4a" : "#b84a1a" }}>{Math.abs(parseFloat(delta)).toFixed(2)} m</Typography>
                    </Box>
                  </Box>
                );
              })()}
            </Box>
          </Box>
        </Box>
      )}

      {isUnallocated && (
        <Box sx={{ border: "1px dashed #d0d6dd", borderRadius: "6px", bgcolor: "#f8f8fb", py: "32px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
          <AnchorIcon sx={{ fontSize: 36, color: "#d0d6dd" }} />
          <Typography sx={{ fontSize: 13, color: "#aab4be", fontWeight: 500 }}>{t("No berth allocated")}</Typography>
          <Typography sx={{ fontSize: 11, color: "#c0c8d0" }}>{t("Select a position mode above to assign a berth")}</Typography>
        </Box>
      )}
    </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  ARRIVAL & DEPARTURE TAB
// ════════════════════════════════════════════════════════════

const ArrivalDepartureTab = memo(({ task }: { task: TimelineItemForPopup }) => {
  const { t } = useTranslation("common");
  const fmt  = (d: Date) => `${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`;
  const fmtT = (d: Date) => `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
  const sd = fmt(new Date(task.reqStartTs)); const st = fmtT(new Date(task.reqStartTs));
  const ed = fmt(new Date(task.reqEndTs));   const et = fmtT(new Date(task.reqEndTs));

  const [v, setV]           = useState({ etbDate: sd, etbTime: st, etdDate: ed, etdTime: et, atbDate: sd, atbTime: st, atdDate: ed, atdTime: et });
  const set                 = useCallback((k: keyof typeof v) => (val: string) => setV(p => ({ ...p, [k]: val })), []);
  const [cmphTarget, setCmphTarget] = useState(25);

  const portKPI = useMemo(() =>
    calcPortKPI(task.moves ?? 907, 0, 38, task.reqStartTs, task.reqEndTs, task.gangNumbers, cmphTarget),
    [task, cmphTarget]);

  const hasActual = v.atbDate !== sd || v.atbTime !== st || v.atdDate !== ed || v.atdTime !== et;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <CmphTargetInput value={cmphTarget} onChange={setCmphTarget} />
      <VesselTimeline task={task} portKPI={portKPI} />

      {/* Estimated Times */}
      <Box sx={{ border: "1px solid #dddae6", borderRadius: "6px", overflow: "hidden", bgcolor: "white" }}>
        <Box sx={{ px: "12px", py: "6px", bgcolor: "#5c4f82", display: "flex", alignItems: "center", gap: "8px" }}>
          <DirectionsBoatIcon sx={{ fontSize: 14, color: "rgba(255,255,255,0.7)" }} />
          <Typography sx={{ fontSize: 11, fontWeight: 700, color: "white", letterSpacing: "0.5px", textTransform: "uppercase" }}>{t("Estimated Times")}</Typography>
          <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: "4px" }}>
            <RadioButtonUncheckedIcon sx={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }} />
            <Typography sx={{ fontSize: 10, color: "rgba(255,255,255,0.5)", fontStyle: "italic" }}>{t("not confirmed")}</Typography>
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: 0 }}>
          {/* ETB */}
          <Box sx={{ flex: 1, display: "flex", alignItems: "stretch", borderRight: "1px solid #eaeef2" }}>
            <Box sx={{ width: 52, flexShrink: 0, bgcolor: "#f6f5fa", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "4px", borderRight: "2px solid #5c4f82", py: "8px" }}>
              <DirectionsBoatIcon sx={{ fontSize: 16, color: "#5c4f82" }} />
              <Typography sx={{ fontSize: 8, fontWeight: 800, color: "#5c4f82", letterSpacing: "0.5px" }}>ETB</Typography>
            </Box>
            <Box sx={{ flex: 1, px: "12px", py: "7px", display: "flex", flexDirection: "column", gap: "3px", justifyContent: "center" }}>
              <Typography sx={{ fontSize: 10, color: "#8a96a4", fontWeight: 500 }}>{t("Estimated Time of Berthing")}</Typography>
              <Box sx={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><EventIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><DateInput value={v.etbDate} onChange={set("etbDate")} width={128} /></Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><AccessTimeIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><TimeInput value={v.etbTime} onChange={set("etbTime")} width={80} /></Box>
              </Box>
            </Box>
          </Box>
          {/* ETD */}
          <Box sx={{ flex: 1, display: "flex", alignItems: "stretch" }}>
            <Box sx={{ width: 52, flexShrink: 0, bgcolor: "#fff8ee", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "4px", borderRight: "2px solid #e07b20", py: "8px" }}>
              <DirectionsBoatIcon sx={{ fontSize: 16, color: "#e07b20", transform: "scaleX(-1)" }} />
              <Typography sx={{ fontSize: 8, fontWeight: 800, color: "#e07b20", letterSpacing: "0.5px" }}>ETD</Typography>
            </Box>
            <Box sx={{ flex: 1, px: "12px", py: "7px", display: "flex", flexDirection: "column", gap: "3px", justifyContent: "center" }}>
              <Typography sx={{ fontSize: 10, color: "#8a96a4", fontWeight: 500 }}>{t("Estimated Time of Departure")}</Typography>
              <Box sx={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><EventIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><DateInput value={v.etdDate} onChange={set("etdDate")} width={128} /></Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><AccessTimeIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><TimeInput value={v.etdTime} onChange={set("etdTime")} width={80} /></Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Actual Times */}
      <Box sx={{ border: `1px solid ${hasActual ? "#a8dfc0" : "#dde3ea"}`, borderRadius: "6px", overflow: "hidden", bgcolor: "white" }}>
        <Box sx={{ px: "12px", py: "6px", bgcolor: hasActual ? "#1a7a4a" : "#6b7a8a", display: "flex", alignItems: "center", gap: "8px" }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 14, color: "rgba(255,255,255,0.8)" }} />
          <Typography sx={{ fontSize: 11, fontWeight: 700, color: "white", letterSpacing: "0.5px", textTransform: "uppercase" }}>{t("Actual Times")}</Typography>
          <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: "4px" }}>
            {hasActual
              ? <><CheckCircleOutlineIcon sx={{ fontSize: 12, color: "rgba(255,255,255,0.7)" }} /><Typography sx={{ fontSize: 10, color: "rgba(255,255,255,0.8)", fontStyle: "italic" }}>{t("recorded")}</Typography></>
              : <><RadioButtonUncheckedIcon sx={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }} /><Typography sx={{ fontSize: 10, color: "rgba(255,255,255,0.5)", fontStyle: "italic" }}>{t("not recorded yet")}</Typography></>}
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: 0 }}>
          {/* ATB */}
          <Box sx={{ flex: 1, display: "flex", alignItems: "stretch", borderRight: "1px solid #eaeef2" }}>
            <Box sx={{ width: 52, flexShrink: 0, bgcolor: hasActual ? "#e8f5ee" : "#f4f6f8", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "4px", borderRight: `2px solid ${hasActual ? "#1a7a4a" : "#c0cad4"}`, py: "8px" }}>
              <DirectionsBoatIcon sx={{ fontSize: 16, color: hasActual ? "#1a7a4a" : "#a0aab4" }} />
              <Typography sx={{ fontSize: 8, fontWeight: 800, color: hasActual ? "#1a7a4a" : "#a0aab4", letterSpacing: "0.5px" }}>ATB</Typography>
            </Box>
            <Box sx={{ flex: 1, px: "12px", py: "7px", display: "flex", flexDirection: "column", gap: "3px", justifyContent: "center" }}>
              <Typography sx={{ fontSize: 10, color: "#8a96a4", fontWeight: 500 }}>{t("Actual Time of Berthing")}</Typography>
              <Box sx={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><EventIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><DateInput value={v.atbDate} onChange={set("atbDate")} width={128} /></Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><AccessTimeIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><TimeInput value={v.atbTime} onChange={set("atbTime")} width={80} /></Box>
              </Box>
            </Box>
          </Box>
          {/* ATD */}
          <Box sx={{ flex: 1, display: "flex", alignItems: "stretch" }}>
            <Box sx={{ width: 52, flexShrink: 0, bgcolor: hasActual ? "#fff8ee" : "#f4f6f8", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "4px", borderRight: `2px solid ${hasActual ? "#e07b20" : "#c0cad4"}`, py: "8px" }}>
              <DirectionsBoatIcon sx={{ fontSize: 16, color: hasActual ? "#e07b20" : "#a0aab4", transform: "scaleX(-1)" }} />
              <Typography sx={{ fontSize: 8, fontWeight: 800, color: hasActual ? "#e07b20" : "#a0aab4", letterSpacing: "0.5px" }}>ATD</Typography>
            </Box>
            <Box sx={{ flex: 1, px: "12px", py: "7px", display: "flex", flexDirection: "column", gap: "3px", justifyContent: "center" }}>
              <Typography sx={{ fontSize: 10, color: "#8a96a4", fontWeight: 500 }}>{t("Actual Time of Departure")}</Typography>
              <Box sx={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><EventIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><DateInput value={v.atdDate} onChange={set("atdDate")} width={128} /></Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}><AccessTimeIcon sx={{ fontSize: 13, color: "#a0aab4" }} /><TimeInput value={v.atdTime} onChange={set("atdTime")} width={80} /></Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  COMMENTS TAB
// ════════════════════════════════════════════════════════════

const CommentsTab = memo(() => {
  const { t } = useTranslation("common");
  const [text, setText] = useState("");
  const [comments, setComments] = useState([
    { id: 1, author: "Harbour Master", time: "09:14", date: "Today", text: "Vessel requested early berthing window. Approved pending pilot availability.", type: "info" },
    { id: 2, author: "Operations",     time: "10:32", date: "Today", text: "Crane QC103 scheduled maintenance until 15:00. Adjusted crane plan accordingly.", type: "warning" },
  ]);

  const handleSend = useCallback(() => {
    if (!text.trim()) return;
    setComments(prev => [...prev, { id: Date.now(), author: "You", time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), date: "Today", text: text.trim(), type: "normal" }]);
    setText("");
  }, [text]);

  const handleDelete = useCallback((id: number) => setComments(prev => prev.filter(c => c.id !== id)), []);

  const typeColor: Record<string, { bg: string; border: string; dot: string }> = {
    info:    { bg: "#eef6ff", border: "#bee3ff", dot: "#5c4f82" },
    warning: { bg: "#fff8ee", border: "#fde8b0", dot: "#e07b20" },
    normal:  { bg: "#f8fafb", border: "#e2e8f0", dot: "#6b7a8a" },
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Box sx={{ px: "12px", py: "7px", bgcolor: "#5c4f82", borderRadius: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
        <CommentIcon sx={{ fontSize: 14, color: "rgba(255,255,255,0.7)" }} />
        <Typography sx={{ fontSize: 11, fontWeight: 700, color: "white", letterSpacing: "0.5px", textTransform: "uppercase" }}>{t("Notes & Remarks")}</Typography>
        <Box sx={{ ml: "auto", px: "8px", py: "2px", borderRadius: "20px", bgcolor: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)" }}>
          <Typography sx={{ fontSize: 10, fontWeight: 700, color: "white" }}>{comments.length} note{comments.length !== 1 ? "s" : ""}</Typography>
        </Box>
      </Box>

      <Box sx={{ border: "1px solid #dddae6", borderRadius: "6px", overflow: "hidden", bgcolor: "white", maxHeight: 260, overflowY: "auto", "&::-webkit-scrollbar": { width: "4px" }, "&::-webkit-scrollbar-thumb": { bgcolor: "#c8c4d8", borderRadius: "2px" } }}>
        {comments.length === 0 ? (
          <Box sx={{ py: "36px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
            <CommentIcon sx={{ fontSize: 32, color: "#d0d8e0" }} />
            <Typography sx={{ fontSize: 12, color: "#a0aab4" }}>{t("No comments yet")}</Typography>
          </Box>
        ) : (
          comments.map((c, i) => {
            const style = typeColor[c.type] ?? typeColor.normal;
            return (
              <Box key={c.id} sx={{ display: "flex", alignItems: "stretch", gap: 0, borderBottom: i < comments.length - 1 ? "1px solid #eaeef2" : "none", bgcolor: style.bg, "&:hover": { "& .del-btn": { opacity: 1 } } }}>
                <Box sx={{ width: 4, flexShrink: 0, bgcolor: style.dot }} />
                <Box sx={{ flex: 1, px: "12px", py: "10px" }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: "6px", mb: "4px" }}>
                    <PersonOutlineIcon sx={{ fontSize: 13, color: "#6b7a8a" }} />
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#2a3a4a" }}>{c.author}</Typography>
                    <Typography sx={{ fontSize: 10, color: "#a0aab4" }}>·</Typography>
                    <Typography sx={{ fontSize: 10, color: "#a0aab4" }}>{c.date}, {c.time}</Typography>
                    <Box className="del-btn" onClick={() => handleDelete(c.id)} sx={{ ml: "auto", opacity: 0, cursor: "pointer", display: "flex", alignItems: "center", color: "#c0c8d0", "&:hover": { color: "#c62828" } }}>
                      <DeleteOutlineIcon sx={{ fontSize: 15 }} />
                    </Box>
                  </Box>
                  <Typography sx={{ fontSize: 12, color: "#3a4a5a", lineHeight: 1.6 }}>{c.text}</Typography>
                </Box>
              </Box>
            );
          })
        )}
      </Box>

      <Box sx={{ border: "1px solid #dddae6", borderRadius: "6px", overflow: "hidden", bgcolor: "white", "&:focus-within": { borderColor: "#7c6faa", boxShadow: "0 0 0 2px #7c6faa20" } }}>
        <TextField multiline rows={3} fullWidth value={text} onChange={e => setText(e.target.value)} placeholder={t("Add a note or remark...")} onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSend(); }} sx={{ "& .MuiOutlinedInput-root": { fontSize: 13, bgcolor: "white", borderRadius: 0, "& fieldset": { border: "none" } }, "& .MuiInputBase-input": { px: "12px", py: "10px", fontSize: 13 } }} />
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: "12px", py: "6px", borderTop: "1px solid #e2e0ea", bgcolor: "#f8f8fb" }}>
          <Typography sx={{ fontSize: 10, color: "#a0aab4" }}>{t("Ctrl+Enter to send")}</Typography>
          <Box onClick={handleSend} sx={{ display: "flex", alignItems: "center", gap: "5px", px: "12px", py: "5px", borderRadius: "4px", bgcolor: text.trim() ? "#6b5aad" : "#e8e8ec", cursor: text.trim() ? "pointer" : "default", "&:hover": text.trim() ? { bgcolor: "#43207a" } : {} }}>
            <SendIcon sx={{ fontSize: 13, color: text.trim() ? "white" : "#a0aab4" }} />
            <Typography sx={{ fontSize: 11, fontWeight: 700, color: text.trim() ? "white" : "#a0aab4" }}>{t("Send")}</Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
});

// ════════════════════════════════════════════════════════════
//  STATIC SX
// ════════════════════════════════════════════════════════════

const overlayBaseSx  = { position: "fixed" as const, inset: 0, bgcolor: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" };
const dialogSx       = { width: 960, borderRadius: 1, overflow: "hidden", bgcolor: "#f2f3f5", display: "flex", flexDirection: "column" as const, boxShadow: "0 8px 32px rgba(0,0,0,0.22)", border: "1px solid #c0bcd0" };
const titleBarSx     = { bgcolor: "#6C3FC5", color: "white", textAlign: "center" as const, fontSize: 15, fontWeight: 600, py: 1, px: 3, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", flexShrink: 0 };
const tabBarSx       = { display: "flex", bgcolor: "#edeef0", borderBottom: "2px solid #c8cad0", flexShrink: 0, px: "6px", pt: "3px", gap: "2px" };
const contentBoxSx   = { overflowY: "auto" as const, p: "10px 14px", bgcolor: "#f2f3f5", height: 440, boxSizing: "border-box" as const, "&::-webkit-scrollbar": { width: "6px" }, "&::-webkit-scrollbar-thumb": { bgcolor: "#c1c1c1", borderRadius: "3px" } };
const footerSx       = { bgcolor: "#f2f3f5", borderTop: "1px solid #d0d6dd", px: 2, pt: 1, pb: 1.5, display: "flex", justifyContent: "flex-end", gap: 1, flexShrink: 0 };
const cancelBtnSx    = { textTransform: "none" as const, fontSize: 14, fontWeight: 500, color: "#3a3650", borderColor: "#c0bcd0", px: 3, "&:hover": { borderColor: "#7c6faa", bgcolor: "#edeef0" } };
const saveBtnSx      = { textTransform: "none" as const, fontSize: 14, fontWeight: 600, bgcolor: "#6b5aad", px: 3, "&:hover": { bgcolor: "#5c4f82" } };

// ════════════════════════════════════════════════════════════
//  MAIN EXPORT
// ════════════════════════════════════════════════════════════

const DetailGraphPopup: React.FC<DetailGraphPopupProps> = ({ open, onClose, task, vesselName, initialTab }) => {
  const { t: tr } = useTranslation("common");
  const [activeTab,   setActiveTab]   = useState(initialTab ?? "cranes");
  const [hasOpened,   setHasOpened]   = useState(false);
  const dialogRef                     = useRef<HTMLDivElement>(null);
  const [menuContainer, setMenuContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      setHasOpened(true);
      setActiveTab(initialTab ?? "cranes");
      if (dialogRef.current) setMenuContainer(dialogRef.current);
    }
  }, [open, task, initialTab]);

  useEffect(() => {
    if (dialogRef.current && !menuContainer) setMenuContainer(dialogRef.current);
  });

  const t: TimelineItemForPopup = useMemo(() => task ?? {
    id: "preview", vesName: vesselName ?? "Kowloon Acheron",
    kdTo: "Berth East #1",
    reqStartTs: new Date(2020, 8, 25, 13, 35).toISOString(),
    reqEndTs:   new Date(2020, 8, 26,  0, 50).toISOString(),
    status: "Planned", portCode: "S-PORT",
    vesselLength: 180, startMeter: 4,
    gangNumbers: [3, 3, 2, 2], barPosition: "top",
    company: "Kowloon Shipping", companyCode: "KOW",
    serviceCode: "SVC7", serviceName: "SERVICE 7", direction: "E",
    voyageIn: "VIN", voyageOut: "VOUT",
    arrivalDraft: 12.5, departureDraft: 13.2,
    moves: 907, movesPlanned: 1210, depth: 250,
    bmph: 54.6, bmphPlanned: 55, cmph: 26, craneLift: 2.1,
  }, [task, vesselName]);

  const handleClose     = useCallback(() => onClose(), [onClose]);
  const handleTabChange = useCallback((id: string) => setActiveTab(id), []);

  const renderContent = useCallback(() => (
    <>
      <Box sx={{ display: activeTab === "berth"    ? "block" : "none" }}><BerthPositionTab    task={t} menuContainer={menuContainer} /></Box>
      <Box sx={{ display: activeTab === "arrival"  ? "block" : "none" }}><ArrivalDepartureTab task={t} /></Box>
      <Box sx={{ display: activeTab === "moves"    ? "block" : "none" }}><MovesTab            task={t} /></Box>
      <Box sx={{ display: activeTab === "cranes"   ? "block" : "none" }}><CranesTab           task={t} menuContainer={menuContainer} /></Box>
      <Box sx={{ display: activeTab === "comments" ? "block" : "none" }}><CommentsTab /></Box>
    </>
  ), [activeTab, t, menuContainer]);

  if (!hasOpened) return null;

  return (
    <Box onClick={handleClose} sx={{ ...overlayBaseSx, visibility: open ? "visible" : "hidden", pointerEvents: open ? "auto" : "none" }}>
      <Box ref={dialogRef} onClick={e => e.stopPropagation()} sx={dialogSx}>
        <Box sx={titleBarSx}>
          <GridOnIcon sx={{ fontSize: 14 }} />
          {tr("Edit Moves of")} {t.vesName}
        </Box>
        <Box sx={tabBarSx}>
          {TABS.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <Box key={tab.id} onClick={() => handleTabChange(tab.id)} sx={{ display: "flex", alignItems: "center", gap: "5px", px: "14px", py: "7px", cursor: "pointer", fontSize: 12, fontWeight: isActive ? 600 : 400, color: isActive ? "#1a4870" : "#555", bgcolor: isActive ? "#f0f2f5" : "transparent", borderRadius: "4px 4px 0 0", border: isActive ? "1px solid #c8cdd4" : "1px solid transparent", borderBottom: isActive ? "2px solid #4CAF50" : "2px solid transparent", mb: isActive ? "-2px" : 0, userSelect: "none", transition: "all 0.1s", "&:hover": !isActive ? { bgcolor: "#dde0e5", color: "#333" } : {} }}>
                {tab.icon}
                <span>{tr(tab.label)}</span>
              </Box>
            );
          })}
        </Box>
        <Box sx={contentBoxSx}>{renderContent()}</Box>
        <Box sx={footerSx}>
          <Button onClick={handleClose} variant="outlined" sx={cancelBtnSx}>{tr("Cancel")}</Button>
          <Button variant="contained" sx={saveBtnSx}>{tr("Save")}</Button>
        </Box>
      </Box>
    </Box>
  );
};

export default DetailGraphPopup;