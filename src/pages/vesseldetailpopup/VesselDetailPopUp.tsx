import { Box, Typography } from "@mui/material";
import React from 'react';
import { useTranslation } from "react-i18next";

interface TimelineItem {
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
  barPosition: 'top' | 'bottom';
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

interface VesselDetailPopupProps {
  visible: boolean;
  x: number;
  y: number;
  task: TimelineItem | null;
  onClose: (e: React.MouseEvent) => void;
  getStatusColor: (status: string) => string;
  getDayAbbreviation: (date: Date) => string;
  onAddStop?: (task: TimelineItem) => void;
  onCancelStop?: (task: TimelineItem) => void;
  isUnallocated?: boolean;
}

// ─── Design tokens ─────────────────────────────────────────────────────────
const C_ACCENT   = "#5c4f82";
const C_ACCENT2  = "#6b5aad";
const C_BG       = "#f2f3f5";
const C_SURFACE  = "white";
const C_BORDER   = "#dddae6";
const C_BORDER2  = "#e2e0ea";
const C_LABEL    = "#6b7a8a";
const C_MUTED    = "#a0aab4";
const C_DARK_HDR = "#2c2c3a";
const C_WARM_MID = "#fffbf0";

const SectionHeader = ({ icon, title, badge }: { icon: string; title: string; badge?: string }) => (
  <Box sx={{
    px: "12px", py: "7px",
    bgcolor: C_ACCENT,
    display: "flex", alignItems: "center", gap: "8px",
  }}>
    <Typography sx={{ fontSize: 13 }}>{icon}</Typography>
    <Typography sx={{
      fontSize: 11, fontWeight: 700, color: "white",
      letterSpacing: "0.5px", textTransform: "uppercase",
    }}>
      {title}
    </Typography>
    {badge && (
      <Box sx={{
        ml: "auto", px: "8px", py: "2px", borderRadius: "20px",
        bgcolor: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)",
      }}>
        <Typography sx={{ fontSize: 10, fontWeight: 700, color: "white" }}>{badge}</Typography>
      </Box>
    )}
  </Box>
);

const DataRow = ({ label, value, valueColor }: { label: string; value: string | number; valueColor?: string }) => (
  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: "3px" }}>
    <Typography sx={{ fontSize: 11, color: C_LABEL }}>{label}</Typography>
    <Typography sx={{ fontSize: 12, fontWeight: 600, color: valueColor ?? "#2a3a4a" }}>{value}</Typography>
  </Box>
);

const Divider = () => (
  <Box sx={{ height: "1px", bgcolor: C_BORDER2, my: "4px" }} />
);

const VesselDetailPopup: React.FC<VesselDetailPopupProps> = ({
  visible,
  x,
  y,
  task,
  onClose,
  getStatusColor,
  getDayAbbreviation,
  onAddStop,
  onCancelStop,
  isUnallocated = false,
}) => {
  const { t } = useTranslation("common");
  if (!visible || !task) return null;

  const taskStart = new Date(task.reqStartTs);
  const taskEnd   = new Date(task.reqEndTs);
  const durationMs    = taskEnd.getTime() - taskStart.getTime();
  const durationHours = durationMs / (1000 * 60 * 60);
  const isRightSide   = x > window.innerWidth / 2;

  const fmtDate = (d: Date) =>
    d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const fmtTime = (d: Date) =>
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  const statusColor = getStatusColor(task.status);

  const handleAddStop = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddStop?.(task);
  };

  const handleCancelStop = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCancelStop?.(task);
  };

  return (
    <Box
      onClick={(e) => e.stopPropagation()}
      sx={{
        position: 'fixed',
        left: x,
        top: y,
        transform: isRightSide ? 'translateX(-100%)' : 'none',
        backgroundColor: C_BG,
        border: `1px solid ${C_BORDER}`,
        borderRadius: '6px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.22)',
        width: '300px',
        maxHeight: '90vh',
        zIndex: 9998,
        pointerEvents: 'auto',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* ── TITLE BAR ── */}
      <Box sx={{
        bgcolor: C_DARK_HDR,
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: '12px',
        py: '8px',
        flexShrink: 0,
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Box sx={{
            width: 20, height: 20, borderRadius: '50%',
            bgcolor: C_ACCENT2,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.65rem', fontWeight: 700, color: 'white',
          }}>1</Box>
          <Typography sx={{ fontSize: 13, fontWeight: 600, color: 'white', letterSpacing: '0.2px' }}>
            {t("Vessel Stop")}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: '4px' }}>
          <Box sx={{
            width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, cursor: 'pointer', color: 'rgba(255,255,255,0.6)', borderRadius: '4px',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', color: 'white' },
          }}>⟳</Box>
          <Box onClick={onClose} sx={{
            width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, cursor: 'pointer', color: 'rgba(255,255,255,0.6)', borderRadius: '4px',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', color: 'white' },
          }}>✕</Box>
        </Box>
      </Box>

      {/* ── SCROLLABLE CONTENT ── */}
      <Box sx={{
        overflowY: 'auto',
        flex: 1,
        '&::-webkit-scrollbar': { width: '4px' },
        '&::-webkit-scrollbar-track': { background: '#f1f1f1' },
        '&::-webkit-scrollbar-thumb': { background: '#c8c4d8', borderRadius: '2px' },
      }}>

      {/* ── VESSEL NAME ── */}
      <Box sx={{
        bgcolor: C_SURFACE,
        borderBottom: `1px solid ${C_BORDER}`,
        px: '12px', py: '9px',
        display: 'flex', alignItems: 'center', gap: '8px',
      }}>
        <Box sx={{
          width: 32, height: 32,
          bgcolor: `${C_ACCENT}18`,
          border: `1.5px solid ${C_ACCENT}44`,
          borderRadius: '6px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16,
        }}>🚢</Box>
        <Box>
          <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1a1a2e', lineHeight: 1.2 }}>
            {task.vesName}
          </Typography>
          <Typography sx={{ fontSize: 10, color: C_MUTED }}>
            {task.portCode}
          </Typography>
        </Box>
        <Box sx={{
          ml: 'auto', px: '8px', py: '3px', borderRadius: '20px',
          bgcolor: `${statusColor}18`,
          border: `1px solid ${statusColor}55`,
        }}>
          <Typography sx={{ fontSize: 10, fontWeight: 700, color: statusColor, letterSpacing: '0.3px' }}>
            {task.status}
          </Typography>
        </Box>
      </Box>

      {/* ── COMPANY & SERVICE ── */}
      <Box sx={{ p: '8px 10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <Box sx={{
          border: `1px solid ${C_BORDER}`,
          borderRadius: '6px',
          bgcolor: C_SURFACE,
          overflow: 'hidden',
        }}>
          <SectionHeader icon="🏢" title={t("Company & Service")} />
          <Box sx={{ p: '10px 12px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <DataRow label={t("Company")} value={`${task.company ?? 'N/A'} (${task.companyCode ?? 'N/A'})`} />
            <Divider />
            <DataRow label={t("Service Code")} value={task.serviceCode ?? 'N/A'} />
            <DataRow label={t("Service Name")} value={task.serviceName ?? 'N/A'} />
            <DataRow label={t("Direction")}    value={task.direction   ?? 'N/A'} />
            <Divider />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Box>
                <Typography sx={{ fontSize: 10, color: C_MUTED, mb: '1px' }}>{t("Voyage In")}</Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{task.voyageIn ?? 'N/A'}</Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography sx={{ fontSize: 10, color: C_MUTED, mb: '1px' }}>{t("Voyage Out")}</Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{task.voyageOut ?? 'N/A'}</Typography>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* ── BERTH POSITION ── */}
        <Box sx={{
          border: `1px solid ${C_BORDER}`,
          borderRadius: '6px',
          bgcolor: C_SURFACE,
          overflow: 'hidden',
        }}>
          <SectionHeader icon="⚓" title={task.kdTo} />
          <Box sx={{ p: '10px 12px' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '8px' }}>
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: C_LABEL, minWidth: 28 }}>
                {task.startMeter}
              </Typography>
              <Box sx={{ flex: 1, height: 20, bgcolor: `${statusColor}22`, borderRadius: '4px', position: 'relative', overflow: 'hidden', border: `1.5px solid ${statusColor}88` }}>
                <Box sx={{
                  position: 'absolute', inset: 0, bgcolor: statusColor,
                  backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.25) 0px, rgba(255,255,255,0.25) 2px, transparent 2px, transparent 10px)',
                }} />
              </Box>
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: C_LABEL, minWidth: 28, textAlign: 'right' }}>
                {task.startMeter + task.vesselLength}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Typography sx={{ fontSize: 10, color: C_MUTED }}>{t("Arr. Draft:")}</Typography>
                <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#1a1a2e' }}>
                  {task.arrivalDraft?.toFixed(2) ?? '0.00'} m
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Typography sx={{ fontSize: 10, color: C_MUTED }}>{t("Dep. Draft:")}</Typography>
                <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#1a1a2e' }}>
                  {task.departureDraft?.toFixed(2) ?? '0.00'} m
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* ── SCHEDULE ── */}
        <Box sx={{
          border: `1px solid ${C_BORDER}`,
          borderRadius: '6px',
          bgcolor: C_SURFACE,
          overflow: 'hidden',
        }}>
          <SectionHeader icon="🕐" title={t("Schedule")} badge={`${durationHours.toFixed(1)}h`} />
          <Box sx={{ mx: '12px', mt: '10px', mb: '8px', borderRadius: '4px', overflow: 'hidden', border: `1px solid #0f1e28` }}>
            <Box sx={{
              bgcolor: '#4a3f6b', py: '4px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Typography sx={{ fontSize: 10, color: 'rgba(255,255,255,0.65)' }}>
                {t("Terminal Stay")}&nbsp;
                <Box component="span" sx={{ fontWeight: 800, color: 'white', fontSize: 11 }}>
                  {Math.floor(durationHours)}:{String(Math.round((durationHours % 1) * 60)).padStart(2, '0')}
                </Box>
              </Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', bgcolor: C_WARM_MID, borderTop: '1px solid #0f1e28' }}>
              <Box sx={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                py: '8px', borderRight: `1px solid ${C_BORDER}`,
              }}>
                <Typography sx={{ fontSize: 8, color: C_MUTED, letterSpacing: '0.8px', textTransform: 'uppercase' }}>ETA</Typography>
                <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#1a1a2e', letterSpacing: '-0.5px' }}>
                  {fmtTime(taskStart)}
                </Typography>
                <Typography sx={{ fontSize: 9, color: C_MUTED }}>{getDayAbbreviation(taskStart)}, {fmtDate(taskStart)}</Typography>
              </Box>
              <Box sx={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                py: '8px',
              }}>
                <Typography sx={{ fontSize: 8, color: C_MUTED, letterSpacing: '0.8px', textTransform: 'uppercase' }}>ETD</Typography>
                <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#1a1a2e', letterSpacing: '-0.5px' }}>
                  {fmtTime(taskEnd)}
                </Typography>
                <Typography sx={{ fontSize: 9, color: C_MUTED }}>{getDayAbbreviation(taskEnd)}, {fmtDate(taskEnd)}</Typography>
              </Box>
            </Box>
          </Box>
          <Box sx={{ mx: '12px', mb: '10px', p: '8px', borderRadius: '4px', bgcolor: '#f8f7fc', border: `1px solid ${C_BORDER}`, textAlign: 'center' }}>
            <Typography sx={{ fontSize: 9, color: C_MUTED, mb: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t("Operations")}</Typography>
            <Typography sx={{ fontSize: 16, fontWeight: 800, color: C_ACCENT }}>
              {(durationHours * 0.9).toFixed(2)}h
            </Typography>
          </Box>
        </Box>

        {/* ── VESSEL STATS ── */}
        <Box sx={{
          border: `1px solid ${C_BORDER}`,
          borderRadius: '6px',
          bgcolor: C_SURFACE,
          overflow: 'hidden',
        }}>
          <SectionHeader icon="📊" title={t("Vessel Statistics")} />
          <Box sx={{ p: '10px 12px' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
              {[
                { icon: '📦', label: t('Moves'),  value: task.moves ?? 0,          sub: task.movesPlanned ?? 0 },
                { icon: '⚖️', label: t('Depth'),  value: task.depth ?? 0,           sub: task.depth ?? 0 },
                { icon: '📏', label: t('Length'), value: task.vesselLength,          sub: task.vesselLength },
                { icon: '🔢', label: '≈',      value: task.depth ? Math.round(task.depth * 1.3) : 320, sub: '-' },
              ].map(s => (
                <Box key={s.label} sx={{
                  p: '8px', borderRadius: '4px',
                  bgcolor: '#f8f7fc', border: `1px solid ${C_BORDER}`,
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', mb: '2px' }}>
                    <Typography sx={{ fontSize: 11 }}>{s.icon}</Typography>
                    <Typography sx={{ fontSize: 10, color: C_LABEL, fontWeight: 500 }}>{s.label}</Typography>
                  </Box>
                  <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#1a1a2e', lineHeight: 1.2 }}>{s.value}</Typography>
                  <Typography sx={{ fontSize: 10, color: C_MUTED }}>{s.sub}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>

        {/* ── PERFORMANCE METRICS ── */}
        <Box sx={{
          border: `1px solid ${C_BORDER}`,
          borderRadius: '6px',
          bgcolor: C_SURFACE,
          overflow: 'hidden',
        }}>
          <SectionHeader icon="⚡" title={t("Performance Metrics")} />
          <Box sx={{ display: 'flex' }}>
            {[
              { label: 'BMPH', value: task.bmph?.toFixed(1) ?? '0.0', sub: task.bmphPlanned ?? '-' },
              { label: 'CMPH', value: task.cmph ?? '-',                sub: '-' },
              { label: 'CL',   value: task.craneLift?.toFixed(1) ?? '0.0', sub: task.craneLift?.toFixed(1) ?? '0.0' },
            ].map((s, i) => (
              <Box key={s.label} sx={{
                flex: 1, textAlign: 'center', py: '10px',
                borderLeft: i > 0 ? `1px solid ${C_BORDER}` : 'none',
                bgcolor: i === 0 ? '#f8f7fc' : C_SURFACE,
              }}>
                <Typography sx={{ fontSize: 9, color: C_MUTED, textTransform: 'uppercase', letterSpacing: '0.5px', mb: '2px' }}>{s.label}</Typography>
                <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#1a1a2e', lineHeight: 1.2 }}>{s.value}</Typography>
                <Typography sx={{ fontSize: 9, color: C_MUTED, mt: '2px' }}>{s.sub}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

      </Box>
      </Box>

      {/* ── FOOTER ACTIONS ── */}
      <Box sx={{
        bgcolor: C_BG,
        borderTop: `1px solid ${C_BORDER}`,
        px: '10px', pt: '8px', pb: '10px',
        display: 'flex', gap: '8px',
      }}>
        {/* Cancel Visit / Stop */}
        <Box
          onClick={handleCancelStop}
          sx={{
            flex: 1, py: '8px',
            border: `1px solid ${C_BORDER}`,
            borderRadius: '4px',
            textAlign: 'center',
            fontSize: '0.7rem', fontWeight: 600, color: '#3a3650',
            cursor: 'pointer', bgcolor: C_SURFACE,
            transition: 'all 0.15s',
            '&:hover': { borderColor: '#D32F2F', color: '#D32F2F', bgcolor: '#fff5f5' },
          }}
        >
          {t("Cancel Visit / Stop")}
        </Box>

        {/* Add Stop / Allocated — moves task to UA or back to berth */}
        <Box
          onClick={handleAddStop}
          sx={{
            flex: 1, py: '8px',
            bgcolor: isUnallocated ? '#388E3C' : C_ACCENT2,
            color: 'white',
            borderRadius: '4px',
            textAlign: 'center',
            fontSize: '0.7rem', fontWeight: 600,
            cursor: 'pointer',
            transition: 'background-color 0.15s',
            '&:hover': { bgcolor: isUnallocated ? '#2e7d32' : C_ACCENT },
          }}
        >
          {isUnallocated ? t('Allocated') : t('Add Stop')}
        </Box>
      </Box>
    </Box>
  );
};

export default VesselDetailPopup;