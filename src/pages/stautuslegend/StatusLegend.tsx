import React, { useState } from "react";
import { Box, Typography, Popper, Paper, Fade } from "@mui/material";
import InfoIcon from '@mui/icons-material/Info';
import { useTranslation } from "react-i18next";

interface StatusInfo {
  status: string;
  color: string;
}

const STATUS_LIST: StatusInfo[] = [
  { status: "Arriving",  color: "#F59E0B" },
  { status: "Berthing",  color: "#1976D2" },
  { status: "Working",   color: "#2E7D32" },
  { status: "Staying",   color: "#7B5EA7" },
  { status: "Departing", color: "#E65100" },
];

const StatusLegend: React.FC = () => {
  const { t } = useTranslation("common");
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  const handleMouseEnter = (e: React.MouseEvent<HTMLElement>) => setAnchorEl(e.currentTarget);
  const handleMouseLeave = () => setAnchorEl(null);

  return (
    <Box
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      sx={{ display: "inline-flex", alignItems: "center", position: "relative" }}
    >
      {/* Trigger button */}
      <Box sx={{
        display: "inline-flex", alignItems: "center",
        px: 1.5, py: 0.5,
        cursor: "default", bgcolor: "white",
        "&:hover": { borderColor: "#aaa", bgcolor: "#fafafa" },
        transition: "border-color 0.15s, background-color 0.15s",
      }}>
        <Typography sx={{ fontSize: "0.75rem", color: "#555", ml: "2px" }}>
          {t("Status")}
        </Typography>
        <InfoIcon sx={{ fontSize: "1.2rem", color: "#999", ml: 1 }} />
      </Box>

      {/* Tooltip dropdown */}
      <Popper open={open} anchorEl={anchorEl} placement="bottom-start" transition sx={{ zIndex: 9999 }}>
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={150}>
            <Paper elevation={3} sx={{ mt: "6px", minWidth: 180, borderRadius: "10px", overflow: "hidden", border: "1px solid #e0e0e0" }}>
              <Box sx={{ px: 2, py: 1, borderBottom: "1px solid #f0f0f0" }}>
                <Typography sx={{ fontSize: "0.65rem", fontWeight: 600, color: "#999", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  {t("Status Kapal")}
                </Typography>
              </Box>
              {STATUS_LIST.map((s) => (
                <Box key={s.status} sx={{
                  display: "flex", alignItems: "center", gap: 1.5,
                  px: 2, py: 0.875,
                  "&:hover": { bgcolor: "#f9f9f9" },
                  transition: "background-color 0.1s",
                }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: s.color, flexShrink: 0 }} />
                  <Typography sx={{ fontSize: "0.8rem", fontWeight: 600, color: s.color }}>
                    {t(s.status)}
                  </Typography>
                </Box>
              ))}
            </Paper>
          </Fade>
        )}
      </Popper>
    </Box>
  );
};

export default StatusLegend;