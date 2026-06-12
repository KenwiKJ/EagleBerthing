"use client"

import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  ButtonBase,
  useTheme,
} from "@mui/material";
import MapIcon from "@mui/icons-material/Map";
import ViewListIcon from "@mui/icons-material/ViewList";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import MyTerminalPage from "@/app/page/myterminal/page";
import { useTranslation } from "react-i18next";

// ─── Design tokens (sama persis dengan BerthManage) ───────────────────────────
const H           = 40;
const RADIUS      = '9px';
const BTN_RADIUS  = '7px';
const SEG_BG      = '#ebebed';
const TRANS       = 'background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease, opacity 0.14s ease, transform 0.1s ease';
const PURPLE      = '#7c3aed';
const PURPLE_DARK = '#6d28d9';
const FONT_SIZE   = 13;
const FONT_W      = 500;

// ─── View options ─────────────────────────────────────────────────────────────
const VIEW_ITEMS = [
  { key: 'map', label: 'Map',          Icon: MapIcon             },
  { key: 'all', label: 'All Terminals', Icon: ViewListIcon        },
  { key: 'my',  label: 'My Terminals',  Icon: AccountBalanceIcon  },
] as const;

type ViewKey = typeof VIEW_ITEMS[number]['key'];

// ─── TerminalLibrary ──────────────────────────────────────────────────────────
const TerminalLibrary = () => {
  const { t } = useTranslation("common");
  const theme = useTheme();
  const [selectedView, setSelectedView] = useState<ViewKey>('all');

  const renderContent = () => {
    switch (selectedView) {
      case 'map':
        return (
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            {t("Peta interaktif terminal akan ditampilkan di sini.")}
          </Typography>
        );
      case 'all':
        return (
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            {t("Daftar lengkap semua terminal.")}
          </Typography>
        );
      case 'my':
        return <MyTerminalPage />;
      default:
        return null;
    }
  };

  return (
    <Box sx={{ width: '100%', bgcolor: '#fafafa', display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ── */}
      <Box sx={{
        bgcolor: 'white',
        borderBottom: '2px solid #e0e0e0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      }}>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2.5,
          py: 1.5,
          gap: 1.5,
        }}>

          {/* ── Segmented group (sama seperti SegmentedGroup di BerthManage) ── */}
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            bgcolor: SEG_BG,
            borderRadius: RADIUS,
            p: '3px',
            gap: '2px',
          }}>
            {VIEW_ITEMS.map(({ key, label, Icon }) => {
              const isActive = selectedView === key;
              return (
                <ButtonBase
                  key={key}
                  onClick={() => setSelectedView(key)}
                  disableRipple
                  sx={{
                    height: H - 6,
                    px: 2,
                    borderRadius: BTN_RADIUS,
                    fontSize: FONT_SIZE,
                    fontWeight: FONT_W,
                    fontFamily: 'inherit',
                    whiteSpace: 'nowrap',
                    letterSpacing: '0.01em',
                    transition: TRANS,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: isActive ? '#111827' : '#6b7280',
                    bgcolor: isActive ? '#fff' : 'transparent',
                    boxShadow: isActive
                      ? '0 1px 4px rgba(0,0,0,0.13), 0 0 0 1px rgba(0,0,0,0.05)'
                      : 'none',
                    '&:hover': {
                      color: isActive ? '#111827' : '#374151',
                      bgcolor: isActive ? '#fff' : 'rgba(255,255,255,0.6)',
                    },
                  }}
                >
                  <Icon sx={{ fontSize: 15 }} />
                  {t(label)}
                </ButtonBase>
              );
            })}
          </Box>

        </Box>
      </Box>

      {/* ── Content ── */}
      <Box sx={{ flex: 1, p: 3 }}>
        <Paper sx={{
          height: '100%',
          bgcolor: 'white',
          borderRadius: 3,
          boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
          border: `1px solid ${theme.palette.divider}`,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {renderContent()}
        </Paper>
      </Box>

    </Box>
  );
};

export default TerminalLibrary;