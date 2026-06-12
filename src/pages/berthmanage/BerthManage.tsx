import { useState, useCallback, memo, useRef, useEffect, useMemo, useTransition } from "react";
import {
  Box,
  Paper,
  Typography,
  useTheme,
  ButtonBase,
} from "@mui/material";
import InfoOutlineIcon from '@mui/icons-material/InfoOutlined';
import SignpostIcon from '@mui/icons-material/Signpost';
import WindowIcon from '@mui/icons-material/Window';
import PrintIcon from '@mui/icons-material/Print';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import OpenWithIcon from '@mui/icons-material/OpenWith';
import NorthIcon from '@mui/icons-material/North';
import SouthIcon from '@mui/icons-material/South';
import WestIcon from '@mui/icons-material/West';
import EastIcon from '@mui/icons-material/East';
import TableManageBerthPage from "@/app/page/tablemanageberth/page";
import GraphManageBerthPage from "@/app/page/graphmanageberth/page";
import GraphProfManageBerthPage from "@/app/page/graphprofmanage/page";
import GraphCraneManageBerthPage from "@/app/page/graphcranemanage/page";
import GraphLoadManageBerthPage from "@/app/page/graphloadmanage/page";
import PrintBerthPage from "@/app/page/printberth/page";
import AddHovicPopUpPage from "@/app/page/addhovicpopup/page";
import Loading from "@/component/loading";
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import AddHovicVisitPopUp from "../addhovicpopup/AddHovicPopUp";
import FilterTaskPopUp, { TaskDisplayConfig, DEFAULT_TASK_DISPLAY_CONFIG } from "../filtertask/FilterTask";
import datadummy from "../../../datadummy.json";
import type { TimelineItem } from "@/pages/printberth/PrintBerth";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";

const ZOOM_ITEMS_KEYS = [
  { iconKey: 'Info',        Icon: InfoOutlineIcon },
  { iconKey: 'Crane',       Icon: SignpostIcon    },
  { iconKey: 'Muat Keluar', Icon: WindowIcon      },
] as const;

const POSITION_ITEMS = [
  { value: 'Top',    icon: NorthIcon },
  { value: 'Right',  icon: EastIcon  },
  { value: 'Bottom', icon: SouthIcon },
  { value: 'Left',   icon: WestIcon  },
] as const;

const POSITION_ID: Record<string, string> = {
  Top: 'Atas', Right: 'Kanan', Bottom: 'Bawah', Left: 'Kiri',
};

const TERMINALS = ['Terminal 1', 'Terminal 2', 'Terminal 3'] as const;
const PERIODS   = ['Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025'] as const;

const GraphManageBerthPageMemo     = memo(GraphManageBerthPage);
const GraphProfManageBerthPageMemo = memo(GraphProfManageBerthPage);
const TableManageBerthMemo         = memo(TableManageBerthPage);
const GraphCraneManagePageMemo     = memo(GraphCraneManageBerthPage);
const GraphLoadManagePageMemo      = memo(GraphLoadManageBerthPage);

const H           = 36;
const RADIUS      = "9px";
const BTN_RADIUS  = "7px";
const FONT_SIZE   = 13;
const SEG_BG      = '#ebebed';
const TRANS       = 'background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease, opacity 0.14s ease, transform 0.1s ease';
const PURPLE      = '#7c3aed';
const PURPLE_DARK = '#6d28d9';
const FONT_W      = 500;

interface SegmentedGroupProps<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (val: T) => void;
  formatLabel?: (val: T) => string;
  minBtnWidth?: number;
}

function SegmentedGroup<T extends string>({
  options,
  value,
  onChange,
  formatLabel,
  minBtnWidth = 90,
}: SegmentedGroupProps<T>) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: SEG_BG, borderRadius: RADIUS, p: '3px', gap: '2px' }}>
      {options.map((opt) => {
        const isActive = value === opt;
        const label = formatLabel ? formatLabel(opt) : opt.charAt(0).toUpperCase() + opt.slice(1);
        return (
          <ButtonBase key={opt} onClick={() => onChange(opt)} disableRipple
            sx={{
              height: H - 6, minWidth: minBtnWidth, px: 2, borderRadius: BTN_RADIUS,
              fontSize: FONT_SIZE, fontWeight: FONT_W, fontFamily: 'inherit',
              whiteSpace: 'nowrap', letterSpacing: '0.01em', transition: TRANS,
              color: isActive ? '#111827' : '#6b7280',
              bgcolor: isActive ? '#fff' : 'transparent',
              boxShadow: isActive ? '0 1px 4px rgba(0,0,0,0.13), 0 0 0 1px rgba(0,0,0,0.05)' : 'none',
              '&:hover': { color: isActive ? '#111827' : '#374151', bgcolor: isActive ? '#fff' : 'rgba(255,255,255,0.6)' },
            }}
          >
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

interface IconSegItem { Icon: React.ElementType; label: string; }

const IconSegmentedGroup = memo(({
  items, activeIdx, onToggle, disabled = false,
}: {
  items: readonly IconSegItem[];
  activeIdx: number | null;
  onToggle: (idx: number) => void;
  disabled?: boolean;
}) => (
  <Box sx={{
    display: 'flex', alignItems: 'center', bgcolor: SEG_BG, borderRadius: RADIUS,
    p: '3px', gap: '2px', opacity: disabled ? 0.45 : 1,
    pointerEvents: disabled ? 'none' : 'auto', transition: 'opacity 0.2s ease',
  }}>
    {items.map(({ Icon, label }, idx) => {
      const isActive = !disabled && activeIdx === idx;
      return (
        <ButtonBase key={idx} onClick={() => !disabled && onToggle(idx)}
          title={disabled ? `${label} (tidak tersedia di tampilan tabel)` : label}
          disableRipple disabled={disabled}
          sx={{
            width: H - 6, height: H - 6, borderRadius: BTN_RADIUS,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: TRANS,
            color: isActive ? '#fff' : '#6b7280',
            bgcolor: isActive ? PURPLE : 'transparent',
            boxShadow: isActive ? '0 2px 8px rgba(124,58,237,0.38)' : 'none',
            cursor: disabled ? 'not-allowed' : 'pointer',
            '&:hover': !disabled ? { color: isActive ? '#fff' : '#374151', bgcolor: isActive ? PURPLE : 'rgba(255,255,255,0.6)' } : {},
            '&.Mui-disabled': { color: '#6b7280', bgcolor: 'transparent' },
          }}
        >
          <Icon sx={{ fontSize: 16 }} />
        </ButtonBase>
      );
    })}
  </Box>
));
IconSegmentedGroup.displayName = 'IconSegmentedGroup';

const VDivider = () => (
  <Box sx={{ width: '1px', height: 18, bgcolor: '#d1d5db', flexShrink: 0, mx: 0.25 }} />
);

const menuPaperSx = {
  position: 'absolute' as const,
  top: 'calc(100% + 6px)',
  border: '1.5px solid #e5e7eb',
  borderRadius: '12px',
  boxShadow: '0 8px 28px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)',
  zIndex: 9999,
  overflow: 'hidden',
  py: '4px',
  bgcolor: '#fff',
};

const menuItemSx = (isSelected: boolean) => ({
  width: '100%', px: 2, py: '9px', fontSize: FONT_SIZE, fontWeight: FONT_W,
  fontFamily: 'inherit', color: '#374151', justifyContent: 'flex-start', gap: 1.5,
  bgcolor: isSelected ? '#f3f4f6' : 'transparent',
  transition: 'background 0.12s', '&:hover': { bgcolor: '#f3f4f6' },
});

const dropdownBtnSx = (open: boolean) => ({
  height: H, px: 1.75, border: `2px solid ${open ? '#9ca3af' : '#e0e0e0'}`,
  borderRadius: RADIUS, fontSize: FONT_SIZE, fontWeight: FONT_W, fontFamily: 'inherit',
  color: '#374151', bgcolor: '#fff', display: 'flex', alignItems: 'center', gap: 1,
  whiteSpace: 'nowrap', transition: TRANS,
  boxShadow: open ? '0 0 0 3px rgba(124,58,237,0.08)' : 'none',
  '&:hover': { borderColor: '#9ca3af', boxShadow: '0 0 0 3px rgba(124,58,237,0.08)' },
});

function useDropdown() {
  const [open, setOpen] = useState(false);
  const btnRef  = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return { open, setOpen, btnRef, menuRef };
}

const Chevron = ({ open }: { open: boolean }) => (
  <KeyboardArrowDownIcon sx={{
    fontSize: 18, color: '#9ca3af', transition: 'transform 0.2s',
    transform: open ? 'rotate(180deg)' : 'none', ml: 'auto', flexShrink: 0,
  }} />
);

const TerminalSelector = memo(({
  selectedTerminal, onSelectTerminal,
}: { selectedTerminal: string; onSelectTerminal: (t: string) => void; }) => {
  const { open, setOpen, btnRef, menuRef } = useDropdown();
  return (
    <Box sx={{ position: 'relative' }}>
      <ButtonBase ref={btnRef} onClick={() => setOpen(v => !v)} disableRipple
        sx={{ ...dropdownBtnSx(open), minWidth: 140 }}>
        <Box sx={{ flex: 1, textAlign: 'left' }}>{selectedTerminal}</Box>
        <Chevron open={open} />
      </ButtonBase>
      {open && (
        <Paper ref={menuRef} sx={{ ...menuPaperSx, left: 0, minWidth: 140 }}>
          {TERMINALS.map((t) => (
            <ButtonBase key={t} disableRipple onClick={() => { onSelectTerminal(t); setOpen(false); }}
              sx={menuItemSx(selectedTerminal === t)}>{t}</ButtonBase>
          ))}
        </Paper>
      )}
    </Box>
  );
});
TerminalSelector.displayName = 'TerminalSelector';

const PositionSelector = memo(({
  selectedPosition, onSelectPosition,
}: {
  selectedPosition: typeof POSITION_ITEMS[number];
  onSelectPosition: (p: typeof POSITION_ITEMS[number]) => void;
}) => {
  const { t } = useTranslation("common");
  const { open, setOpen, btnRef, menuRef } = useDropdown();
  return (
    <Box sx={{ position: 'relative' }}>
      <ButtonBase ref={btnRef} onClick={() => setOpen(v => !v)} disableRipple
        sx={{ ...dropdownBtnSx(open), minWidth: 128 }}>
        <OpenWithIcon sx={{ fontSize: 15, color: '#9ca3af', flexShrink: 0 }} />
        <Box sx={{ flex: 1, textAlign: 'left' }}>{t(POSITION_ID[selectedPosition.value])}</Box>
        <Chevron open={open} />
      </ButtonBase>
      {open && (
        <Paper ref={menuRef} sx={{ ...menuPaperSx, right: 0, minWidth: 136 }}>
          {POSITION_ITEMS.map((pos) => {
            const PosIcon = pos.icon;
            return (
              <ButtonBase key={pos.value} disableRipple
                onClick={() => { onSelectPosition(pos); setOpen(false); }}
                sx={menuItemSx(selectedPosition.value === pos.value)}>
                <PosIcon sx={{ fontSize: 16, color: '#9ca3af' }} />
                {t(POSITION_ID[pos.value])}
              </ButtonBase>
            );
          })}
        </Paper>
      )}
    </Box>
  );
});
PositionSelector.displayName = 'PositionSelector';

const PeriodSelector = memo(({
  value, onChange,
}: { value: string; onChange: (v: string) => void; }) => {
  const { t } = useTranslation("common");
  const { open, setOpen, btnRef, menuRef } = useDropdown();
  return (
    <Box sx={{ position: 'relative' }}>
      <ButtonBase ref={btnRef} onClick={() => setOpen(v => !v)} disableRipple
        sx={{ ...dropdownBtnSx(open), minWidth: 190 }}>
        <Box sx={{ flex: 1, textAlign: 'left', color: value ? '#374151' : '#9ca3af' }}>
          {value || t('Tambah Kunjungan Non-reguler')}
        </Box>
        <Chevron open={open} />
      </ButtonBase>
      {open && (
        <Paper ref={menuRef} sx={{ ...menuPaperSx, left: 0, minWidth: 190 }}>
          {PERIODS.map((p) => (
            <ButtonBase key={p} disableRipple onClick={() => { onChange(p); setOpen(false); }}
              sx={menuItemSx(value === p)}>{p}</ButtonBase>
          ))}
        </Paper>
      )}
    </Box>
  );
});
PeriodSelector.displayName = 'PeriodSelector';

const outlineBtnSx = {
  height: H, px: 2, border: '2px solid #e0e0e0', borderRadius: RADIUS,
  fontSize: FONT_SIZE, fontWeight: FONT_W, fontFamily: 'inherit',
  color: '#374151', bgcolor: '#fff', whiteSpace: 'nowrap', transition: TRANS,
  '&:hover': { borderColor: '#9ca3af', bgcolor: '#f9fafb', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' },
} as const;

const iconOutlineSx = {
  width: H, height: H, border: '2px solid #e0e0e0', borderRadius: RADIUS,
  bgcolor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
  color: '#4b5563', flexShrink: 0, transition: TRANS,
  '&:hover': { borderColor: '#9ca3af', bgcolor: '#f9fafb', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' },
} as const;

interface BerthManageProps {
  onEnterAdmin?: () => void;
}

const BerthManage: React.FC<BerthManageProps> = ({ onEnterAdmin }) => {
  const { t } = useTranslation("common");
  const theme = useTheme();
  const [viewMode,         setViewMode]        = useState<'actuals' | 'proformas'>('actuals');
  const [displayMode,      setDisplayMode]      = useState<'graph' | 'table'>('table');
  const [selectedPeriod,   setSelectedPeriod]  = useState<string>('');
  const [activeZoom,       setActiveZoom]       = useState<number | null>(0);
  const [selectedTerminal, setSelectedTerminal] = useState<string>('Terminal 1');
  const [selectedPosition, setSelectedPosition] = useState<typeof POSITION_ITEMS[number]>(POSITION_ITEMS[2]);
  const [isPending,        startTransition]     = useTransition();
  const [printModalOpen,   setPrintModalOpen]   = useState(false);
  const [filterModalOpen,  setFilterModalOpen]  = useState(false);
  const [addHocOpen,       setAddHocOpen]       = useState(false);
  const [displayConfig, setDisplayConfig] = useState<TaskDisplayConfig>(DEFAULT_TASK_DISPLAY_CONFIG);

  const [liveTasks] = useState<TimelineItem[]>(datadummy as unknown as TimelineItem[]);

  const zoomItems = useMemo(() => ZOOM_ITEMS_KEYS.map(({ iconKey, Icon }) => ({
    Icon,
    label: t(iconKey),
  })), [t]);

  const handleFilterApply = useCallback((cfg: TaskDisplayConfig) => { setDisplayConfig(cfg); }, []);
  const handleViewMode    = useCallback((m: 'actuals' | 'proformas') => setViewMode(m), []);
  const handleDisplayMode = useCallback((m: 'graph' | 'table') => setDisplayMode(m), []);
  const handleZoomToggle  = useCallback((idx: number) => setActiveZoom(prev => prev === idx ? null : idx), []);
  const handleTerminal    = useCallback((t: string) => setSelectedTerminal(t), []);
  const handlePosition    = useCallback((p: typeof POSITION_ITEMS[number]) => { startTransition(() => setSelectedPosition(p)); }, []);
  const handleOpenAddHoc  = useCallback(() => setAddHocOpen(true), []);
  const handleCloseAddHoc = useCallback(() => setAddHocOpen(false), []);
  const handleOpenPrint   = useCallback(() => setPrintModalOpen(true), []);
  const handleClosePrint  = useCallback(() => setPrintModalOpen(false), []);
  const handleOpenFilter  = useCallback(() => setFilterModalOpen(true), []);
  const handleCloseFilter = useCallback(() => setFilterModalOpen(false), []);

  const renderContent = useMemo(() => {
    if (displayMode === 'table') return <TableManageBerthMemo viewMode={viewMode} />;
    if (viewMode === 'actuals' && activeZoom === 1) {
      const pos = selectedPosition.value as 'Top' | 'Right' | 'Bottom' | 'Left';
      return <GraphCraneManagePageMemo viewMode={viewMode} position={pos} />;
    }
    if (viewMode === 'actuals' && activeZoom === 2) {
      const pos = selectedPosition.value as 'Top' | 'Right' | 'Bottom' | 'Left';
      return <GraphLoadManagePageMemo viewMode={viewMode} position={pos} />;
    }
    const pos = selectedPosition.value as 'Top' | 'Right' | 'Bottom' | 'Left';
    if (viewMode === 'actuals') {
      return <GraphManageBerthPageMemo viewMode={viewMode} position={pos} displayConfig={displayConfig} />;
    } else {
      return <GraphProfManageBerthPageMemo viewMode={viewMode} position={pos} />;
    }
  }, [displayMode, viewMode, selectedPosition.value, activeZoom, displayConfig]);

  return (
    <Box sx={{ width: '100%', bgcolor: '#fafafa', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ bgcolor: 'white', borderBottom: '2px solid #e0e0e0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 1.5, gap: 2 }}>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <TerminalSelector selectedTerminal={selectedTerminal} onSelectTerminal={handleTerminal} />
            <VDivider />
            <SegmentedGroup
              options={['actuals', 'proformas'] as const}
              value={viewMode}
              onChange={handleViewMode}
              formatLabel={(v) => t(v === 'actuals' ? 'Aktual' : 'Proforma')}
              minBtnWidth={96}
            />
            <SegmentedGroup
              options={['graph', 'table'] as const}
              value={displayMode}
              onChange={handleDisplayMode}
              formatLabel={(v) => t(v === 'graph' ? 'Grafik' : 'Tabel')}
              minBtnWidth={64}
            />
            <VDivider />
            <IconSegmentedGroup
              items={zoomItems}
              activeIdx={activeZoom}
              onToggle={handleZoomToggle}
              disabled={displayMode === 'table'}
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ButtonBase disableRipple title={t("Filter")} onClick={handleOpenFilter} sx={iconOutlineSx}>
              <FilterAltIcon sx={{ fontSize: 16 }} />
            </ButtonBase>
            {displayMode === 'graph' && (
              <>
                <PositionSelector selectedPosition={selectedPosition} onSelectPosition={handlePosition} />
                <VDivider />
              </>
            )}
            <ButtonBase disableRipple title={t("Cetak")} onClick={handleOpenPrint} sx={iconOutlineSx}>
              <PrintIcon sx={{ fontSize: 16 }} />
            </ButtonBase>
            <ButtonBase disableRipple sx={outlineBtnSx} disabled>
              {t("Arsip Dermaga")}
            </ButtonBase>
            <ButtonBase
              disableRipple
              onClick={onEnterAdmin}
              sx={{
                height: H, px: 3, borderRadius: RADIUS, fontSize: FONT_SIZE,
                fontWeight: 600, fontFamily: 'inherit', color: '#fff',
                background: `linear-gradient(135deg, ${PURPLE} 0%, ${PURPLE_DARK} 100%)`,
                boxShadow: '0 2px 8px rgba(109,40,217,0.28)', whiteSpace: 'nowrap', transition: TRANS,
                '&:hover': { opacity: 0.92, boxShadow: '0 4px 14px rgba(109,40,217,0.38)', transform: 'translateY(-1px)' },
                '&:active': { transform: 'translateY(0)', boxShadow: '0 1px 4px rgba(109,40,217,0.28)' },
              }}
            >
              {t("Admin Dermaga")}
            </ButtonBase>
          </Box>
        </Box>
      </Box>

      <Box sx={{ flex: 1, p: 3 }}>
        <Paper sx={{
          height: '100%', bgcolor: 'white', borderRadius: 3,
          boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
          border: `1px solid ${theme.palette.divider}`,
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
        }}>
          {isPending ? <Loading showLoading={true} /> : renderContent}
        </Paper>
      </Box>

      <PrintBerthPage
        open={printModalOpen}
        onClose={handleClosePrint}
        tasks={liveTasks}
        graphPosition={selectedPosition.value as "Top" | "Right" | "Bottom" | "Left"}
      />
      <AddHovicPopUpPage open={addHocOpen} onClose={handleCloseAddHoc} />
      <FilterTaskPopUp
        open={filterModalOpen}
        onClose={handleCloseFilter}
        config={displayConfig}
        onApply={handleFilterApply}
      />
    </Box>
  );
};

export default BerthManage;