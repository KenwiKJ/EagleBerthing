import React, { useState, useCallback, memo } from "react";
import { useTranslation } from "react-i18next";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  Typography,
  FormGroup,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import LockIcon from "@mui/icons-material/Lock";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TaskDisplayConfig {
  vesName: boolean;
  status: boolean;
  arrivalTime: boolean;
  departureTime: boolean;
  serviceCode: boolean;
  serviceName: boolean;
  portCode: boolean;
  moves: boolean;
  movesPlanned: boolean;
  draft: boolean;
  bmph: boolean;
  direction: boolean;
  voyageIn: boolean;
  voyageOut: boolean;
  depth: boolean;
  bmphPlanned: boolean;
  cmph: boolean;
  craneLift: boolean;
}

export const DEFAULT_TASK_DISPLAY_CONFIG: TaskDisplayConfig = {
  vesName: true,
  status: true,
  arrivalTime: true,
  departureTime: true,
  serviceCode: true,
  serviceName: false,
  portCode: false,
  moves: false,
  movesPlanned: false,
  draft: false,
  bmph: false,
  direction: false,
  voyageIn: false,
  voyageOut: false,
  depth: false,
  bmphPlanned: false,
  cmph: false,
  craneLift: false,
};

interface FilterTaskPopUpProps {
  open: boolean;
  onClose: () => void;
  config: TaskDisplayConfig;
  onApply: (config: TaskDisplayConfig) => void;
}

// ─── Design tokens ────────────────────────────────────────────────────────────

const FONT_SIZE = 12;
const FONT_W = 500;
const H = 36;
const RADIUS = "9px";
const TRANS =
  "background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease";
const TODAY_COLOR = "#6C3FC5";

const labelSx = {
  fontSize: 11,
  color: "text.secondary",
  fontWeight: 500,
  mb: 0.8,
  display: "block",
};

// ─── Field definitions ────────────────────────────────────────────────────────

interface FieldDef {
  key: keyof TaskDisplayConfig;
  label: string;
  hint?: string;
  fixed?: boolean;
}

const FIELD_DEFS: FieldDef[] = [
  { key: "vesName",        label: "Vessel name",              fixed: true },
  { key: "status",         label: "Status badge" },
  { key: "arrivalTime",    label: "Arrival time (ETB)" },
  { key: "departureTime",  label: "Departure time (ETD)" },
  { key: "serviceCode",    label: "Service code" },
  { key: "serviceName",    label: "Service name" },
  { key: "portCode",       label: "Port code" },
  { key: "direction",      label: "Direction (E/W/N/S)" },
  { key: "voyageIn",       label: "Voyage In" },
  { key: "voyageOut",      label: "Voyage Out" },
  { key: "moves",          label: "Moves (actual)" },
  { key: "movesPlanned",   label: "Moves (planned)" },
  { key: "draft",          label: "Draft arrival / departure" },
  { key: "depth",          label: "Depth (m)" },
  { key: "bmph",           label: "BMPH (actual)" },
  { key: "bmphPlanned",    label: "BMPH (planned)" },
  { key: "cmph",           label: "CMPH" },
  { key: "craneLift",      label: "Crane lift" },
];

// ─── Tiny preview card ────────────────────────────────────────────────────────

const ROW_H = 36;

const PreviewTask = memo(
  ({
    cfg,
    gangRows,
    vesName,
    companyCode,
    statusColor,
  }: {
    cfg: TaskDisplayConfig;
    gangRows: number[];
    vesName: string;
    companyCode: string;
    statusColor: string;
  }) => {
    const heightPx = gangRows.length * ROW_H;
    const showArrival = cfg.arrivalTime && gangRows.length >= 2;
    const showDeparture = cfg.departureTime && gangRows.length >= 3;
    const showPortCode = cfg.portCode && gangRows.length >= 3;
    const showExtra = cfg.moves && gangRows.length >= 4;

    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "row",
          height: `${heightPx}px`,
          width: "170px",
          borderRadius: "4px",
          overflow: "hidden",
          border: "1px solid #cccccc",
          bgcolor: "white",
          boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          position: "relative",
          flexShrink: 0,
        }}
      >
        {/* Gang strip */}
        <Box
          sx={{
            width: "16px",
            minWidth: "16px",
            bgcolor: statusColor,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-around",
            py: "3px",
            flexShrink: 0,
          }}
        >
          {gangRows.map((g, i) => (
            <Typography
              key={i}
              sx={{ fontSize: "0.6rem", fontWeight: 700, color: "white", lineHeight: 1 }}
            >
              {g}
            </Typography>
          ))}
        </Box>

        {/* Company logo (initials fallback) */}
        <Box
          sx={{
            position: "absolute",
            top: "3px",
            right: "3px",
            width: "22px",
            height: "22px",
            borderRadius: "3px",
            overflow: "hidden",
            border: "1px solid rgba(0,0,0,0.1)",
            bgcolor: `${statusColor}22`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2,
          }}
        >
          <Typography sx={{ fontSize: "0.45rem", fontWeight: 700, color: statusColor, lineHeight: 1 }}>
            {companyCode}
          </Typography>
        </Box>

        {/* Content */}
        <Box
          sx={{
            flex: 1,
            px: "4px",
            py: "3px",
            display: "flex",
            flexDirection: "column",
            gap: "2px",
            overflow: "hidden",
            bgcolor: "white",
          }}
        >
          {cfg.vesName && (
            <Typography
              sx={{
                fontSize: "0.65rem",
                fontWeight: 600,
                color: "#111",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                lineHeight: 1.2,
                pr: "26px",
              }}
            >
              {vesName}
            </Typography>
          )}

          {/* Status & service code badges */}
          {(cfg.status || cfg.serviceCode) && (
            <Box sx={{ display: "flex", gap: "3px", flexWrap: "wrap" }}>
              {cfg.status && (
                <Box
                  sx={{
                    fontSize: "0.5rem",
                    px: "4px",
                    py: "1px",
                    borderRadius: "3px",
                    bgcolor: "#BBDEFB",
                    color: "#1565C0",
                    fontWeight: 600,
                    lineHeight: 1.4,
                    whiteSpace: "nowrap",
                  }}
                >
                  Planned
                </Box>
              )}
              {cfg.serviceCode && (
                <Box
                  sx={{
                    fontSize: "0.5rem",
                    px: "4px",
                    py: "1px",
                    borderRadius: "3px",
                    bgcolor: "#EDE7F6",
                    color: "#4527A0",
                    fontWeight: 600,
                    lineHeight: 1.4,
                    whiteSpace: "nowrap",
                  }}
                >
                  SVC7
                </Box>
              )}
              {cfg.serviceName && (
                <Box
                  sx={{
                    fontSize: "0.5rem",
                    px: "4px",
                    py: "1px",
                    borderRadius: "3px",
                    bgcolor: "#E8F5E9",
                    color: "#2E7D32",
                    fontWeight: 600,
                    lineHeight: 1.4,
                    whiteSpace: "nowrap",
                  }}
                >
                  SERVICE 7
                </Box>
              )}
            </Box>
          )}

          {showArrival && (
            <Box sx={{ display: "flex", alignItems: "center", gap: "2px" }}>
              <Typography sx={{ fontSize: "0.55rem", lineHeight: 1 }}>⚓</Typography>
              <Typography sx={{ fontSize: "0.55rem", color: "#333", lineHeight: 1 }}>
                Mo 07 08:00
              </Typography>
            </Box>
          )}
          {showDeparture && (
            <Box sx={{ display: "flex", alignItems: "center", gap: "2px" }}>
              <Typography sx={{ fontSize: "0.55rem", lineHeight: 1 }}>⚓</Typography>
              <Typography sx={{ fontSize: "0.55rem", color: "#333", lineHeight: 1 }}>
                Mo 07 20:00
              </Typography>
            </Box>
          )}
          {showPortCode && (
            <Typography sx={{ fontSize: "0.5rem", color: "#888", lineHeight: 1 }}>
              S-VOUT666
            </Typography>
          )}
          {showExtra && (
            <Typography sx={{ fontSize: "0.5rem", color: "#555", lineHeight: 1 }}>
              Moves: 907 / 1210
            </Typography>
          )}
          {cfg.draft && gangRows.length >= 4 && (
            <Typography sx={{ fontSize: "0.5rem", color: "#555", lineHeight: 1 }}>
              Draft 12.5 / 13.2
            </Typography>
          )}
          {cfg.bmph && gangRows.length >= 4 && (
            <Typography sx={{ fontSize: "0.5rem", color: "#555", lineHeight: 1 }}>
              BMPH 54.6
            </Typography>
          )}
        </Box>
      </Box>
    );
  }
);
PreviewTask.displayName = "PreviewTask";

// ─── Main ─────────────────────────────────────────────────────────────────────

const FilterTaskPopUp: React.FC<FilterTaskPopUpProps> = ({
  open,
  onClose,
  config,
  onApply,
}) => {
  const { t } = useTranslation("common");
  const [local, setLocal] = useState<TaskDisplayConfig>({ ...config });

  // Sync ketika dialog dibuka ulang dengan config terbaru
  React.useEffect(() => {
    if (open) setLocal({ ...config });
  }, [open, config]);

  const toggle = useCallback((key: keyof TaskDisplayConfig) => {
    setLocal((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleReset = useCallback(() => {
    setLocal({ ...DEFAULT_TASK_DISPLAY_CONFIG });
  }, []);

  const handleApply = useCallback(() => {
    onApply(local);
    onClose();
  }, [local, onApply, onClose]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: 540,
          maxWidth: "96vw",
          borderRadius: "16px",
          overflow: "hidden",
          boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        },
      }}
    >
      {/* ── Header ── */}
      <DialogTitle
        sx={{
          bgcolor: TODAY_COLOR,
          color: "white",
          textAlign: "center",
          fontSize: 15,
          fontWeight: 600,
          py: 1.5,
          px: 3,
          position: "relative",
        }}
      >
        {t("Task Information Display")}
        <IconButton
          size="small"
          onClick={onClose}
          sx={{
            color: "white",
            position: "absolute",
            right: 14,
            top: "50%",
            transform: "translateY(-50%)",
            "&:hover": { bgcolor: "rgba(255,255,255,0.15)" },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ bgcolor: "#fafafa", p: 0 }}>
        <Box sx={{ px: 3, py: 2.5, display: "flex", flexDirection: "column", gap: 2 }}>

          {/* ── Field checkboxes ── */}
          <Box>
            <Typography sx={labelSx}>{t("Pilih informasi yang ditampilkan pada task")}</Typography>
            <Box
              sx={{
                bgcolor: "white",
                border: "0.5px solid",
                borderColor: "divider",
                borderRadius: RADIUS,
                px: 1.5,
                py: 0.5,
              }}
            >
              <FormGroup>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0 12px",
                  }}
                >
                  {FIELD_DEFS.map((f) => (
                    <FormControlLabel
                        key={f.key}
                        control={
                        <Checkbox
                            size="small"
                            checked={f.fixed ? true : local[f.key]}
                            onChange={() => !f.fixed && toggle(f.key)}
                            disabled={f.fixed}
                            sx={{
                            py: 0.3,
                            px: 0.6,
                            "& .MuiSvgIcon-root": { fontSize: 17 },
                            color: "#9ca3af",
                            "&.Mui-checked": { color: TODAY_COLOR },
                            "&.Mui-disabled": { color: `${TODAY_COLOR} !important` },
                            "&.Mui-disabled .MuiSvgIcon-root": { color: `${TODAY_COLOR} !important` },
                            }}
                        />
                        }
                        label={
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                            <Typography sx={{ fontSize: FONT_SIZE, color: f.fixed ? "text.secondary" : "text.primary" }}>
                            {t(f.label)}
                            </Typography>
                            {f.fixed && (
                            <LockIcon sx={{ fontSize: 11, color: TODAY_COLOR, opacity: 0.7 }} />
                            )}
                        </Box>
                        }
                        sx={{ mx: 0, my: "2px", display: "flex", alignItems: "center" }}
                    />
                    ))}
                </Box>
              </FormGroup>
            </Box>
          </Box>
        </Box>

        {/* ── Footer ── */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1.5,
            px: 3,
            py: 1.5,
            bgcolor: "white",
            borderTop: "0.5px solid",
            borderColor: "divider",
          }}
        >
          <Button
            size="small"
            onClick={handleReset}
            sx={{
              textTransform: "none",
              fontSize: FONT_SIZE,
              fontWeight: FONT_W,
              color: "text.secondary",
              "&:hover": { color: "text.primary" },
            }}
          >
            {t("Reset ke default")}
          </Button>
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              variant="outlined"
              onClick={onClose}
              sx={{
                textTransform: "none",
                fontWeight: FONT_W,
                fontSize: FONT_SIZE,
                borderColor: "#e0e0e0",
                borderWidth: "1.5px",
                borderRadius: RADIUS,
                color: "text.primary",
                px: 2.5,
                height: H,
                transition: TRANS,
                "&:hover": { borderColor: "#9ca3af", bgcolor: "#f9fafb", borderWidth: "1.5px" },
              }}
            >
              {t("Cancel")}
            </Button>
            <Button
              variant="contained"
              onClick={handleApply}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                fontSize: FONT_SIZE,
                px: 3,
                height: H,
                borderRadius: RADIUS,
                background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
                boxShadow: "0 2px 8px rgba(109,40,217,0.28)",
                "&:hover": { opacity: 0.92, boxShadow: "0 4px 14px rgba(109,40,217,0.38)" },
              }}
            >
              {t("Apply")}
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default FilterTaskPopUp;