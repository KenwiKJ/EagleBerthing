"use client"

import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  useTheme,
  ButtonBase,
} from "@mui/material";
import ProformaPage from "@/app/page/proformamanager/page";
import { useTranslation } from "react-i18next";

// ─── Design tokens ────────────────────────────────────────────────────────────
const H           = 40;
const RADIUS      = '9px';
const TRANS       = 'background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease, opacity 0.14s ease, transform 0.1s ease';
const PURPLE      = '#7c3aed';
const FONT_SIZE   = 13;
const FONT_W      = 500;

// ─── Tab items ────────────────────────────────────────────────────────────────
const TAB_ITEMS = [
  'Proforma Manager',
  'Shifts',
  'Blockages',
  'Terminal Services',
  'Settings',
] as const;

type TabLabel = typeof TAB_ITEMS[number];

// ─── TabMenuGroup ─────────────────────────────────────────────────────────────
// ─── TabMenuGroup ─────────────────────────────────────────────────────────────
function TabMenuGroup({
  tabs,
  value,
  onChange,
}: {
  tabs: readonly TabLabel[];
  value: TabLabel;
  onChange: (v: TabLabel) => void;
}) {
  const { t } = useTranslation("common");
  return (
    <Box sx={{
      display: 'flex',
      alignItems: 'stretch',
      height: H + 8,
      gap: 0,
    }}>
      {tabs.map((tab) => {
        const isActive = value === tab;
        return (
          <ButtonBase
            key={tab}
            onClick={() => onChange(tab)}
            disableRipple
            sx={{
              position: 'relative',
              height: '100%',
              px: 2.25,
              fontSize: FONT_SIZE,
              fontWeight: isActive ? 600 : FONT_W,
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
              letterSpacing: '0.01em',
              color: isActive ? PURPLE : '#6b7280',
              bgcolor: 'transparent',

              // ── Active underline ──────────────────────────────────────────
              '&::after': {
                content: '""',
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '2px',
                bgcolor: isActive ? PURPLE : 'transparent',
              },

              '&:hover': {
                color: isActive ? PURPLE : '#374151',
                bgcolor: 'rgba(0,0,0,0.03)',
              },
            }}
          >
            {t(tab)}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

// ─── BerthAdmin ───────────────────────────────────────────────────────────────
interface BerthAdminProps {
  onExitAdmin?: () => void;
}

const BerthAdmin: React.FC<BerthAdminProps> = ({ onExitAdmin }) => {
  const { t } = useTranslation("common");
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<TabLabel>('Proforma Manager');

  const renderTabContent = () => {
    switch (activeTab) {
      case 'Proforma Manager':
        return <ProformaPage />;
      case 'Shifts':
        return null;
      case 'Blockages':
        return null;
      case 'Terminal Services':
        return null;
      case 'Settings':
        return null;
      default:
        return null;
    }
  };

  return (
    <Box sx={{ width: '100%', bgcolor: '#fafafa', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ── */}
      <Box sx={{
        bgcolor: 'white',
        borderBottom: '2px solid #e0e0e0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      }}>
        {/* ✅ Diubah: px: 3 → px: 2.5, py: 1.5 agar sama persis dengan BerthManage */}
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 2.5,
          py: 1.5,
          gap: 2,
        }}>

          {/* ── LEFT: Tab menu ── */}
          <TabMenuGroup
            tabs={TAB_ITEMS}
            value={activeTab}
            onChange={setActiveTab}
          />

          {/* ── RIGHT: Exit Admin ── */}
          <ButtonBase
            disableRipple
            onClick={onExitAdmin}
            sx={{
              height: H,
              px: 3,
              borderRadius: RADIUS,
              fontSize: FONT_SIZE,
              fontWeight: 600,
              fontFamily: 'inherit',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
              boxShadow: '0 2px 8px rgba(220,38,38,0.28)',
              whiteSpace: 'nowrap',
              transition: TRANS,
              '&:hover': {
                opacity: 0.92,
                boxShadow: '0 4px 14px rgba(220,38,38,0.38)',
                transform: 'translateY(-1px)',
              },
              '&:active': {
                transform: 'translateY(0)',
                boxShadow: '0 1px 4px rgba(220,38,38,0.28)',
              },
            }}
          >
            {t("Exit Admin")}
          </ButtonBase>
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
        }}>
          <Box sx={{ flex: 1, overflow: 'auto', bgcolor: '#fafafa', p: 1 }}>
            {renderTabContent()}

            {['Shifts', 'Blockages', 'Terminal Services', 'Settings'].includes(activeTab) && (
              <Typography color="text.secondary" mt={4}>
                {t("Content for this tab will be added soon...")}
              </Typography>
            )}
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default BerthAdmin;