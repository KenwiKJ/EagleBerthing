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

interface VesselTooltipPopupProps {
  visible: boolean;
  task: TimelineItem | null;
}

// ─── Design tokens (mirroring DetailGraphPopup) ───────────────────────────
const C_ACCENT  = "#5c4f82";
const C_DARK    = "#2c2c3a";
const C_MED     = "#4a3f6b";
const C_SURFACE = "white";
const C_BORDER  = "#dddae6";
const C_LABEL   = "#6b7a8a";
const C_MUTED   = "#a0aab4";

const VDivider = () => (
  <Box sx={{ width: '1px', alignSelf: 'stretch', bgcolor: C_BORDER, flexShrink: 0, my: '4px' }} />
);

const StatCell = ({ label, value, valueColor, bgColor }: {
  label: string;
  value: string;
  valueColor?: string;
  bgColor?: string;
}) => (
  <Box sx={{
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    px: '10px', gap: '1px',
    bgcolor: bgColor,
    borderRadius: bgColor ? '4px' : undefined,
    py: bgColor ? '3px' : 0,
  }}>
    <Typography sx={{
      fontSize: 9, color: C_MUTED,
      textTransform: 'uppercase', letterSpacing: '0.5px',
      lineHeight: 1.2,
    }}>
      {label}
    </Typography>
    <Typography sx={{
      fontSize: 14, fontWeight: 800,
      color: valueColor ?? '#1a1a2e',
      lineHeight: 1.2, letterSpacing: '-0.3px',
    }}>
      {value}
    </Typography>
  </Box>
);

const VesselTooltipPopup: React.FC<VesselTooltipPopupProps> = ({ visible, task }) => {
  const { t } = useTranslation("common");
  if (!visible || !task) return null;

  const start = new Date(task.reqStartTs);
  const end   = new Date(task.reqEndTs);

  const fmtTime  = (d: Date) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const fmtDay   = (d: Date) => {
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    return days[d.getDay()];
  };

  const durationMs    = end.getTime() - start.getTime();
  const durationHours = durationMs / (1000 * 60 * 60);

  return (
    <Box
      onClick={(e) => e.stopPropagation()}
      sx={{
        position: 'fixed',
        left: '50%',
        bottom: '24px',
        transform: 'translateX(-50%)',
        backgroundColor: C_SURFACE,
        border: `1px solid ${C_BORDER}`,
        borderRadius: '6px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.22)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'stretch',
        pointerEvents: 'auto',
        overflow: 'hidden',
        minWidth: 560,
      }}
    >
      {/* LEFT: Dark accent strip with vessel name */}
      <Box sx={{
        bgcolor: C_DARK,
        display: 'flex', alignItems: 'center', gap: '10px',
        px: '12px', py: '8px', flexShrink: 0,
        borderRight: `2px solid ${C_ACCENT}`,
      }}>
        <Box sx={{
          width: 30, height: 30, borderRadius: '6px',
          bgcolor: `${C_ACCENT}44`,
          border: `1.5px solid ${C_ACCENT}88`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 15,
        }}>🚢</Box>
        <Box>
          <Typography sx={{
            fontSize: 13, fontWeight: 800, color: 'white',
            letterSpacing: '-0.3px', lineHeight: 1.2, whiteSpace: 'nowrap',
          }}>
            {task.vesName}
          </Typography>
          <Typography sx={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.4px' }}>
            {task.portCode}
          </Typography>
        </Box>
      </Box>

      {/* ETA block */}
      <Box sx={{
        display: 'flex', alignItems: 'center',
        bgcolor: '#e8f5ee', px: '12px', borderRight: `1px solid ${C_BORDER}`,
      }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography sx={{ fontSize: 8, fontWeight: 800, color: '#1a7a4a', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
            ETA
          </Typography>
          <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#1a7a4a', letterSpacing: '-0.5px', lineHeight: 1.2 }}>
            {fmtTime(start)}
          </Typography>
          <Typography sx={{ fontSize: 9, color: '#5a9a7a' }}>
            {fmtDay(start)}, {start.getDate()}
          </Typography>
        </Box>
      </Box>

      {/* Center stats */}
      <Box sx={{ display: 'flex', alignItems: 'center', px: '4px', flex: 1, bgcolor: '#fffbf0' }}>
        <StatCell label={t("Duration")} value={`${Math.floor(durationHours)}h`} valueColor={C_ACCENT} />
        <VDivider />
        <StatCell label="D" value={String(task.depth ?? 0)} />
        <StatCell label="L" value={String(task.vesselLength)} />
        <VDivider />
        <StatCell
          label={t("Berth")}
          value={task.kdTo}
          valueColor={C_ACCENT}
        />
        <VDivider />
        <StatCell label={t("Moves")} value={String(task.moves ?? 0)} />
        <StatCell label="BMPH"  value={task.bmph?.toFixed(1) ?? '-'} />
      </Box>

      {/* ETD block */}
      <Box sx={{
        display: 'flex', alignItems: 'center',
        bgcolor: '#fff3e0', px: '12px', borderLeft: `1px solid ${C_BORDER}`,
      }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography sx={{ fontSize: 8, fontWeight: 800, color: '#e07b20', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
            ETD
          </Typography>
          <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#e07b20', letterSpacing: '-0.5px', lineHeight: 1.2 }}>
            {fmtTime(end)}
          </Typography>
          <Typography sx={{ fontSize: 9, color: '#d09040' }}>
            {fmtDay(end)}, {end.getDate()}
          </Typography>
        </Box>
      </Box>

    </Box>
  );
};

export default VesselTooltipPopup;