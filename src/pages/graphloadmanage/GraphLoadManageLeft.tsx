import { Box, Paper, Typography } from "@mui/material"
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import React from 'react';
import { useTranslation } from "react-i18next";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import AnchorIcon from "@mui/icons-material/Anchor";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import SpeedIcon from "@mui/icons-material/Speed";
import LayersIcon from "@mui/icons-material/Layers";
import DetailGraphPopupPage from "@/app/page/detailgrouppopup/page";
import Loading from "@/component/loading";
import datadummy from "../../../datadummy.json"

// ─── Types ────────────────────────────────────────────────────────────────────
interface GraphLoadManageLeftProps { viewMode: 'actuals' | 'proformas'; }

interface TimelineItem {
  id: string; vesName: string; kdTo: string; reqStartTs: string; reqEndTs: string;
  status: string; portCode: string; vesselLength: number; startMeter: number;
  gangNumbers: number[]; barPosition: 'top' | 'bottom'; company?: string;
  companyCode?: string; serviceCode?: string; serviceName?: string; direction?: string;
  voyageIn?: string; voyageOut?: string; arrivalDraft?: number; departureDraft?: number;
  moves?: number; movesPlanned?: number; depth?: number; bmph?: number; bmphPlanned?: number;
  cmph?: number; craneLift?: number;
}

interface TimelineGroup { id: string; title: string; vesselCount: number; meterMarkings: number[]; }

// ─── Layout constants ─────────────────────────────────────────────────────────
const ROW_HEIGHT    = 36;
const HOURS_PER_ROW = 6;
const MAX_ROWS      = 4;
const COL_WIDTH     = ROW_HEIGHT * MAX_ROWS;
const OVERSCAN      = 3;
const SIDEBAR_WIDTH = 110;

const EMPTY_TASKS: TimelineItem[] = [];

// ─── Global scroll track registry ────────────────────────────────────────────
const globalScrollTrackRegistry = new Map<string, HTMLElement>();

// ─── Static data ──────────────────────────────────────────────────────────────
const dockMeterData: { [key: string]: number[] } = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
  "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
};

// ─── InfoChip ─────────────────────────────────────────────────────────────────
interface ChipTheme { grad: string; iconColor: string; borderColor: string; labelColor: string; icon: React.ReactNode; }
interface InfoItem  { themeIdx: number; d: number; l: number; }

const CHIP_THEMES: ChipTheme[] = [
  { grad:"linear-gradient(135deg,#1976D2 0%,#00BCD4 100%)", iconColor:"#fff", borderColor:"#1565C0", labelColor:"#0D47A1", icon:<Inventory2Icon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#2E7D32 0%,#43A047 100%)", iconColor:"#fff", borderColor:"#1B5E20", labelColor:"#1B5E20", icon:<AnchorIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#E65100 0%,#FFB300 100%)", iconColor:"#fff", borderColor:"#BF360C", labelColor:"#BF360C", icon:<ThermostatIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#6A1B9A 0%,#E91E63 100%)", iconColor:"#fff", borderColor:"#4A148C", labelColor:"#4A148C", icon:<PrecisionManufacturingIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#C62828 0%,#F06292 100%)", iconColor:"#fff", borderColor:"#B71C1C", labelColor:"#B71C1C", icon:<SpeedIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#37474F 0%,#546E7A 100%)", iconColor:"#fff", borderColor:"#263238", labelColor:"#263238", icon:<LayersIcon sx={{ fontSize:13, color:"#fff" }} /> },
];

function buildInfoItems(task: TimelineItem): InfoItem[] {
  const items: InfoItem[] = [];
  if (task.moves !== undefined && task.movesPlanned !== undefined)          items.push({ themeIdx:0, d:task.moves,        l:task.movesPlanned });
  if (task.depth !== undefined && task.bmph !== undefined)                  items.push({ themeIdx:1, d:task.depth,        l:Math.round(task.bmph) });
  if (task.arrivalDraft !== undefined && task.departureDraft !== undefined)  items.push({ themeIdx:2, d:task.arrivalDraft, l:task.departureDraft });
  if (task.craneLift !== undefined && task.cmph !== undefined)              items.push({ themeIdx:3, d:task.craneLift,    l:task.cmph });
  if (task.bmphPlanned !== undefined && task.gangNumbers.length > 0)        items.push({ themeIdx:4, d:task.bmphPlanned,  l:task.gangNumbers.reduce((a,b)=>a+b,0) });
  if (task.movesPlanned !== undefined && task.depth !== undefined)          items.push({ themeIdx:5, d:task.movesPlanned, l:task.depth });
  return items;
}

const InfoChip = ({ themeIdx, d, l }: InfoItem) => {
  const theme = CHIP_THEMES[themeIdx % CHIP_THEMES.length];
  return (
    <Box sx={{
      display:"flex", flexDirection:"row", alignItems:"center",
      border:`1px solid ${theme.borderColor}33`, borderRadius:"4px",
      overflow:"hidden", flexShrink:0, minWidth:"62px",
      boxShadow:"0 1px 3px rgba(0,0,0,0.12)",
    }}>
      <Box sx={{
        width:"22px", minWidth:"22px", height:"100%", background:theme.grad,
        display:"flex", alignItems:"center", justifyContent:"center",
        color:theme.iconColor, padding:"2px", boxSizing:"border-box", alignSelf:"stretch",
      }}>
        {theme.icon}
      </Box>
      <Box sx={{ display:"flex", flexDirection:"column", padding:"1px 3px", backgroundColor:`${theme.borderColor}0D`, flex:1 }}>
        <Typography sx={{ fontSize:"0.62rem", color:theme.labelColor, lineHeight:1.3, fontWeight:600, whiteSpace:"nowrap" }}>D:{d}</Typography>
        <Typography sx={{ fontSize:"0.62rem", color:theme.labelColor, lineHeight:1.3, fontWeight:600, whiteSpace:"nowrap" }}>L:{l}</Typography>
      </Box>
    </Box>
  );
};

// ─── LoadTask — box structure dari CraneTask, konten InfoChip dari DraggableTask
const LoadTask = React.memo(({
  task, position, buffer7mPercent, onDoubleClick,
}: {
  task: TimelineItem;
  position: { top: number; height: number; left: number; width: number };
  buffer7mPercent: number;
  onDoubleClick: (task: TimelineItem) => void;
}) => {
  const widthPx        = position.width;
  const totalTopPct    = Math.max(0, position.top - buffer7mPercent);
  const totalHeightPct = position.height + buffer7mPercent * 2;
  const bufFrac        = buffer7mPercent / totalHeightPct;
  const infoItems      = useMemo(() => buildInfoItems(task), [task]);

  return (
    <Box sx={{
      position: 'absolute',
      left: `${position.left}px`, width: `${widthPx}px`,
      top: `${totalTopPct}%`, height: `${totalHeightPct}%`,
      zIndex: 10, userSelect: 'none',
    }}>
      {/* Buffer atas */}
      <Box sx={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: `${bufFrac * 100}%`,
        backgroundColor: '#BDBDBD', borderRadius: '4px 4px 0 0',
        pointerEvents: 'none', opacity: 0.7, zIndex: 5,
      }} />
      {/* Buffer bawah */}
      <Box sx={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: `${bufFrac * 100}%`,
        backgroundColor: '#BDBDBD', borderRadius: '0 0 4px 4px',
        pointerEvents: 'none', opacity: 0.7, zIndex: 5,
      }} />

      {/* Main box — identik struktur CraneTask, isi InfoChip */}
      <Box
        onDoubleClick={() => onDoubleClick(task)}
        sx={{
          position: 'absolute',
          top: `${bufFrac * 100}%`, bottom: `${bufFrac * 100}%`, left: 0, right: 0,
          backgroundColor: '#FFFFFF',
          border: '1px solid #AAAAAA',
          borderRadius: '2px', overflow: 'hidden',
          cursor: 'pointer', zIndex: 10,
          boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
          display: 'flex', flexDirection: 'column',
          padding: '3px 5px', gap: '3px', boxSizing: 'border-box',
          '&:hover': { boxShadow: '0 3px 8px rgba(0,0,0,0.25)', bgcolor: '#f0f8ff' },
          '&:active': { bgcolor: '#e3f2fd' },
        }}
      >
        {/* Nama vessel */}
        <Typography sx={{
          fontWeight: 'bold', fontSize: '0.7rem', lineHeight: 1.2,
          color: '#000', whiteSpace: 'nowrap',
          overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: 0,
        }}>
          {task.vesName}
        </Typography>

        {/* InfoChips */}
        <Box sx={{
          display: 'flex', flexWrap: 'wrap', gap: '2px',
          overflow: 'hidden', flex: 1, alignContent: 'flex-start',
        }}>
          {infoItems.map((item, idx) => (
            <InfoChip key={idx} themeIdx={item.themeIdx} d={item.d} l={item.l} />
          ))}
        </Box>
      </Box>
    </Box>
  );
});
LoadTask.displayName = 'LoadTask';

// ─── SidebarMeterRow ──────────────────────────────────────────────────────────
const SidebarMeterRow = React.memo(({ group }: { group: TimelineGroup }) => (
  <Box sx={{
    width: '100%', height: '100%',
    display: 'flex', flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
    backgroundColor: '#f5f5f5',
  }}>
    <Box sx={{ display:'flex', alignItems:'center', justifyContent:'center', minWidth:'36px', height:'80%', position:'relative', ml:1 }}>
      <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.7rem', transform:'rotate(-90deg)', whiteSpace:'nowrap', position:'absolute', transformOrigin:'center center' }}>
        {group.title}
      </Typography>
    </Box>
    <Box sx={{ display:'flex', flexDirection:'column', justifyContent:'flex-start', alignItems:'center', px:1, gap:4 }}>
      {(group.meterMarkings || []).map((meter, idx) => (
        <Box key={idx} sx={{ display:'flex', alignItems:'center', gap:0.3 }}>
          <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.65rem', color:'text.secondary', whiteSpace:'nowrap' }}>{meter}</Typography>
          <Box sx={{ width:'4px', height:'4px', backgroundColor:'text.secondary', borderRadius:'50%' }} />
        </Box>
      ))}
    </Box>
  </Box>
));
SidebarMeterRow.displayName = 'SidebarMeterRow';

// ─── calcGangBPerCol ──────────────────────────────────────────────────────────
function calcGangBPerCol(tasks: TimelineItem[]): number[] {
  const totals = new Array<number>(MAX_ROWS).fill(0);
  for (const task of tasks) {
    const h    = new Date(task.reqStartTs).getHours() + new Date(task.reqStartTs).getMinutes() / 60;
    const slot = Math.min(Math.floor(h / HOURS_PER_ROW), MAX_ROWS - 1);
    for (let offset = 0; offset < task.gangNumbers.length; offset++) {
      const s = slot + offset;
      if (s < MAX_ROWS) totals[s] += task.gangNumbers[offset];
    }
  }
  return totals;
}

// ─── Main Component ───────────────────────────────────────────────────────────
const GraphLoadManageLeft: React.FC<GraphLoadManageLeftProps> = ({ viewMode }) => {
  const { t } = useTranslation("common");
  const [tasks,  setTasks]  = useState<TimelineItem[]>([]);
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [selectedGroup]     = useState<string | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);
  const [dateRange,  setDateRange]  = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState<number>(-1);

  // DOM-based scroll
  const scrollLeftRef  = useRef<number>(0);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });
  const scrollRafRef   = useRef<number | null>(null);
  const scrollTrackEls = useRef<HTMLElement[]>([]);

  const scrollbarRef    = useRef<HTMLDivElement>(null);
  const timelineBodyRef = useRef<HTMLDivElement>(null);
  const containerRef    = useRef<HTMLDivElement>(null);
  const stickyDateRef   = useRef<HTMLDivElement>(null);
  const stickyGangsRef  = useRef<HTMLDivElement>(null);

  const [popupOpen, setPopupOpen] = useState(false);
  const [popupTask, setPopupTask] = useState<TimelineItem | null>(null);

  // ── registerScrollTrack ──────────────────────────────────────────────────
  const registerScrollTrack = useCallback((el: HTMLElement | null, key: string) => {
    if (el) {
      globalScrollTrackRegistry.set(key, el);
    } else {
      globalScrollTrackRegistry.delete(key);
    }
    scrollTrackEls.current = Array.from(globalScrollTrackRegistry.values());
  }, []);

  const makeTrackRef = (key: string) => (el: HTMLElement | null) => {
    registerScrollTrack(el, key);
  };

  // ── Vertical sticky scroll ───────────────────────────────────────────────
  useEffect(() => {
    const findScrollParent = (el: HTMLElement | null): HTMLElement | Window => {
      if (!el) return window;
      const style = getComputedStyle(el);
      if (/(auto|scroll)/.test(style.overflow + style.overflowY)) return el;
      return findScrollParent(el.parentElement);
    };

    const container = containerRef.current;
    if (!container) return;
    const scrollParent = findScrollParent(container.parentElement);

    let containerOffsetTop = 0;
    const recalcOffset = () => {
      if (scrollParent === window) {
        let el: HTMLElement | null = container;
        let top = 0;
        while (el) { top += el.offsetTop; el = el.offsetParent as HTMLElement | null; }
        containerOffsetTop = top;
      } else {
        containerOffsetTop = container.offsetTop;
      }
    };
    recalcOffset();
    window.addEventListener('resize', recalcOffset, { passive: true });

    const onVerticalScroll = () => {
      const scrollTop = scrollParent === window
        ? window.scrollY
        : (scrollParent as HTMLElement).scrollTop;
      const dateEl  = stickyDateRef.current;
      const gangsEl = stickyGangsRef.current;
      if (!dateEl || !gangsEl) return;
      const relScroll = Math.max(0, scrollTop - containerOffsetTop);
      dateEl.style.transform  = `translateY(${relScroll}px)`;
      gangsEl.style.transform = `translateY(${relScroll}px)`;
      gangsEl.style.boxShadow = relScroll > 0 ? '0 2px 8px rgba(0,0,0,0.12)' : '';
    };

    scrollParent.addEventListener('scroll', onVerticalScroll, { passive: true });
    return () => {
      scrollParent.removeEventListener('scroll', onVerticalScroll);
      window.removeEventListener('resize', recalcOffset);
    };
  }, [isLoading]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const t of tasks) {
      const key = new Date(t.reqStartTs).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return map;
  }, [tasks]);

  const formatDayDate = useCallback((date: Date) => {
    const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }, []);

  const isToday       = useCallback((d: Date) => d.toDateString() === new Date().toDateString(), []);
  const getGangAValue = useCallback((i: number) => ['06','12','18'][i] || '', []);
  const getU4Value    = useCallback((_: number): string | null => null, []);
  const getN4Value    = useCallback((_: number): string | null => null, []);

  const handleTaskDoubleClick = useCallback((task: TimelineItem) => {
    setPopupTask(task);
    setPopupOpen(true);
  }, []);

  const handlePopupClose = useCallback(() => setPopupOpen(false), []);

  const calcTaskPos = useCallback((task: TimelineItem, group: TimelineGroup) => {
    const mm = group.meterMarkings;
    if (mm.length < 2) return null;
    const minM  = mm[0]; const maxM = mm[mm.length - 1]; const range = maxM - minM;
    const buf7  = (7 / range) * 100;
    let adjTop  = ((task.startMeter - minM) / range) * 100;
    const actualH = (task.vesselLength / range) * 100;
    if (adjTop - buf7 < 0)             adjTop = buf7;
    if (adjTop + actualH + buf7 > 100) adjTop = 100 - actualH - buf7;
    adjTop = Math.max(buf7, Math.min(adjTop, 100 - actualH - buf7));
    const startHour = new Date(task.reqStartTs).getHours() + new Date(task.reqStartTs).getMinutes() / 60;
    const startSlot = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
    const clamped   = Math.min(task.gangNumbers.length, MAX_ROWS - startSlot);
    return {
      position: { top: adjTop, height: actualH, left: startSlot * ROW_HEIGHT, width: clamped * ROW_HEIGHT },
      buf7, minM, range,
      clampedGangNumbers: task.gangNumbers.slice(0, clamped),
    };
  }, []);

  const generateDateRange = useCallback(() => {
    const yr    = new Date().getFullYear();
    const dates: Date[] = [];
    const start = new Date(yr - 1, 0, 1);
    const end   = new Date(yr + 1, 11, 31);
    const today = new Date();
    let todayIdx = -1;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const curr = new Date(d); dates.push(curr);
      if (curr.toDateString() === today.toDateString()) todayIdx = dates.length - 1;
    }
    setDateRange(dates); setTodayIndex(todayIdx);
  }, []);

  useEffect(() => {
    if (!isLoading && todayIndex !== -1 && scrollbarRef.current) {
      setTimeout(() => {
        const containerWidth = scrollbarRef.current!.clientWidth;
        scrollbarRef.current?.scrollTo({
          left: todayIndex * COL_WIDTH - containerWidth / 1.175,
          behavior: 'smooth',
        });
      }, 100);
    }
  }, [isLoading, todayIndex]);

  useEffect(() => {
    if (dateRange.length > 0) {
      const initEnd = Math.min(dateRange.length, Math.ceil(window.innerWidth / COL_WIDTH) + OVERSCAN);
      setVisibleRange({ start: 0, end: initEnd });
    }
  }, [dateRange.length]);

  useEffect(() => {
    // Langsung cast karena struktur sudah match
    const mockTasks = datadummy as TimelineItem[];

    const groupCounts = mockTasks.reduce((acc, t) => {
      acc[t.kdTo] = (acc[t.kdTo] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    const allDockNames = [
      ...new Set([...Object.keys(dockMeterData), ...mockTasks.map((t) => t.kdTo)])
    ];

    const finalGroups: TimelineGroup[] = allDockNames.map((name) => ({
      id: name,
      title: name,
      vesselCount: groupCounts[name] || 0,
      meterMarkings: dockMeterData[name] || [0, 50, 100, 150, 200],
    }));

    setTasks(mockTasks);
    setGroups(finalGroups);
    generateDateRange();
    setIsLoading(false);
  }, []);

  const visibleGroups = useMemo(
    () => groups.filter(g => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup]
  );

  // DOM-based horizontal scroll — zero setState per scroll event
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const sl = e.currentTarget.scrollLeft;
    scrollLeftRef.current = sl;

    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const tx = `translateX(-${scrollLeftRef.current}px)`;
      for (const el of scrollTrackEls.current) {
        el.style.transform = tx;
      }
      const newStart = Math.max(0, Math.floor(scrollLeftRef.current / COL_WIDTH) - OVERSCAN);
      const newEnd   = Math.min(
        dateRange.length,
        Math.ceil((scrollLeftRef.current + (scrollbarRef.current?.clientWidth ?? window.innerWidth)) / COL_WIDTH) + OVERSCAN
      );
      setVisibleRange(prev => {
        if (Math.abs(prev.start - newStart) >= 1 || Math.abs(prev.end - newEnd) >= 1) {
          return { start: newStart, end: newEnd };
        }
        return prev;
      });
    });
  }, [dateRange.length]);

  if (isLoading) return <Loading showLoading={true} />;

  const totalTimelineWidth = dateRange.length * COL_WIDTH;
  const visibleStart       = visibleRange.start;
  const visibleEnd         = visibleRange.end;
  const txInitial          = `translateX(-${scrollLeftRef.current}px)`;

  return (
    <Box ref={containerRef} sx={{ p:2, height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <Paper sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, overflow:'hidden' }}>
        <Box
          ref={timelineBodyRef}
          sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, overflow:'hidden', position:'relative' }}
        >

          {/* ── Header Date ───────────────────────────────────────────── */}
          <Box
            ref={stickyDateRef}
            sx={{ display:'flex', flexShrink:0, height:'30px', position:'relative', zIndex:60, backgroundColor:'white' }}
          >
            <Box sx={{ width:`${SIDEBAR_WIDTH}px`, flexShrink:0, borderRight:'2px solid #aaaaaa', backgroundColor:'#f5f5f5', boxSizing:'border-box' }} />
            <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
              <Box
                ref={el => makeTrackRef('header-date')(el as HTMLElement | null)}
                sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform' }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const realIdx     = visibleStart + i;
                  const isTodayDate = isToday(date);
                  return (
                    <React.Fragment key={realIdx}>
                      {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                      <Box sx={{
                        minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, flexShrink:0,
                        borderTop: isTodayDate ? '4px solid #6C3FC5' : '4px solid transparent',
                        borderRight: '2px solid #777777',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        backgroundColor: isTodayDate ? 'transparent' : (realIdx % 2 === 0 ? '#fafafa' : 'white'),
                        position: 'relative',
                      }}>
                        {isTodayDate && <Box sx={{ position:'absolute', top:'4px', left:'4px', width:'8px', height:'8px', backgroundColor:'#6C3FC5', borderRadius:'50%' }} />}
                        <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.75rem', color:isTodayDate?'#6C3FC5':'inherit', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', px:1 }}>
                          {formatDayDate(date)}
                        </Typography>
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && <Box sx={{ minWidth:`${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>
          </Box>

          {/* ── Header Gangs ──────────────────────────────────────────── */}
          <Box
            ref={stickyGangsRef}
            sx={{ display:'flex', flexShrink:0, height:'84px', boxSizing:'border-box', borderBottom:'2px solid #aaaaaa', borderTop:'2px solid #aaaaaa', position:'relative', zIndex:60, backgroundColor:'white' }}
          >
            <Box sx={{ width:`${SIDEBAR_WIDTH}px`, flexShrink:0, display:'flex', borderRight:'2px solid #aaaaaa', backgroundColor:'#f5f5f5', fontWeight:'bold', boxSizing:'border-box' }}>
              <Box sx={{ borderRight:'2px solid #aaaaaa', p:1, flex:1, display:'flex', alignItems:'center', justifyContent:'center' }}>{t("Gangs")}</Box>
              <Box sx={{ display:'flex', flexDirection:'column', flex:1 }}>
                <Box sx={{ flex:1, p:0.5, borderBottom:'2px solid #aaaaaa', display:'flex', alignItems:'center', justifyContent:'center' }}>{t("Hrs")}</Box>
                <Box sx={{ flex:1, p:0.5, display:'flex', alignItems:'center', justifyContent:'center' }}>{t("B")}</Box>
              </Box>
            </Box>
            <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
              <Box
                ref={el => makeTrackRef('header-gangs')(el as HTMLElement | null)}
                sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform' }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const idx         = visibleStart + i;
                  const isTodayDate = isToday(date);
                  const gangBCols   = calcGangBPerCol(tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS);
                  return (
                    <React.Fragment key={idx}>
                      {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                      <Box sx={{ minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, flexShrink:0, borderRight:'2px solid #777777', display:'flex', flexDirection:'column', backgroundColor:isTodayDate?'#e3f2fd':'transparent' }}>
                        <Box sx={{ height:'40px', display:'flex', borderBottom:'2px solid #aaaaaa' }}>
                          {Array.from({ length:3 }, (_, si) => (
                            <Box key={si} sx={{ flex:1, backgroundColor:'#e0e0e0', display:'flex', alignItems:'center', justifyContent:'center', borderRight:si<2?'1px solid #cccccc':'none' }}>
                              <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.7rem' }}>{getGangAValue(si)}</Typography>
                            </Box>
                          ))}
                        </Box>
                        <Box sx={{ height:'40px', display:'flex' }}>
                          {Array.from({ length:MAX_ROWS }, (_, si) => (
                            <Box key={si} sx={{ width:`${ROW_HEIGHT}px`, height:'100%', backgroundColor:si%2===0?'#fafafa':'white', display:'flex', alignItems:'center', justifyContent:'center', borderRight:si<MAX_ROWS-1?'2px dashed #dddddd':'none' }}>
                              <Typography variant="caption" sx={{ fontWeight:'bold', color:gangBCols[si]===0?'#ccc':'#555', fontSize:'0.6rem' }}>{gangBCols[si]}</Typography>
                            </Box>
                          ))}
                        </Box>
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && <Box sx={{ minWidth:`${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>
          </Box>

          {/* ── Berth rows ─────────────────────────────────────────────── */}
          <Box sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, position:'relative' }}>
            {visibleGroups.map((group, gIdx) => (
              <Box
                key={group.id}
                sx={{ flex:1, display:'flex', borderBottom:gIdx < visibleGroups.length - 1 ? '2px solid #777777' : '2px solid #aaaaaa', minHeight:0 }}
              >
                <Box sx={{ width:`${SIDEBAR_WIDTH}px`, flexShrink:0, borderRight:'2px solid #aaaaaa', position:'relative', overflow:'hidden', boxSizing:'border-box' }}>
                  <SidebarMeterRow group={group} />
                </Box>
                <Box sx={{ flex:1, overflow:'hidden', minWidth:0, position:'relative' }}>
                  <Box
                    ref={el => makeTrackRef(`berth-row-${group.id}`)(el as HTMLElement | null)}
                    sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform', position:'relative' }}
                  >
                    {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                      const realIdx     = visibleStart + i;
                      const isTodayDate = isToday(date);
                      const dayTasks    = (tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS)
                        .filter(t => t.kdTo === group.id);
                      return (
                        <React.Fragment key={realIdx}>
                          {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                          <Box sx={{ minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, position:'relative', borderRight:'2px solid #777777', backgroundColor:isTodayDate?'#e3f2fd':'transparent', display:'flex', flexShrink:0, overflow:'visible', height:'100%' }}>
                            {Array.from({ length:MAX_ROWS }, (_, si) => (
                              <Box key={si} sx={{ width:`${ROW_HEIGHT}px`, height:'100%', borderRight:si<MAX_ROWS-1?'2px dashed #dddddd':'none', backgroundColor:si%2===0?'#fafafa':'white' }} />
                            ))}
                            {dayTasks.map(task => {
                              const calc = calcTaskPos(task, group);
                              if (!calc) return null;
                              return (
                                <LoadTask
                                  key={task.id}
                                  task={{ ...task, gangNumbers: calc.clampedGangNumbers }}
                                  position={calc.position}
                                  buffer7mPercent={calc.buf7}
                                  onDoubleClick={handleTaskDoubleClick}
                                />
                              );
                            })}
                          </Box>
                          {i === visibleEnd - visibleStart - 1 && <Box sx={{ minWidth:`${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />}
                        </React.Fragment>
                      );
                    })}
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>

          {/* ── Footer UA ──────────────────────────────────────────────── */}
          <Box sx={{ display:'flex', height:'35px', flexShrink:0, borderBottom:'2px solid #aaaaaa' }}>
            <Box sx={{ width:`${SIDEBAR_WIDTH}px`, flexShrink:0, borderRight:'2px solid #aaaaaa', backgroundColor:'#f5f5f5', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'bold', boxSizing:'border-box' }}>
              <Typography sx={{ fontSize:'0.8rem', fontWeight:700 }}>{t("UA")}</Typography>
            </Box>
            <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
              <Box
                ref={el => makeTrackRef('footer-ua')(el as HTMLElement | null)}
                sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform' }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const realIdx     = visibleStart + i;
                  const isTodayDate = isToday(date);
                  return (
                    <React.Fragment key={realIdx}>
                      {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                      <Box sx={{ minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, flexShrink:0, borderRight:'2px solid #777777', display:'flex', backgroundColor:isTodayDate?'#e3f2fd':'transparent', height:'100%' }}>
                        {Array.from({ length:MAX_ROWS }, (_, si) => {
                          const val = getU4Value(si * HOURS_PER_ROW);
                          return (
                            <Box key={si} sx={{ width:`${ROW_HEIGHT}px`, borderRight:si<MAX_ROWS-1?'2px dashed #dddddd':'none', backgroundColor:si%2===0?'#fafafa':'white', display:'flex', alignItems:'center', justifyContent:'center', height:'100%' }}>
                              {val && <Typography variant="caption" sx={{ fontSize:'0.5rem', color:'#ccc' }}>{val}</Typography>}
                            </Box>
                          );
                        })}
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && <Box sx={{ minWidth:`${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>
          </Box>

          {/* ── Footer N4 ──────────────────────────────────────────────── */}
          <Box sx={{ display:'flex', height:'35px', flexShrink:0, borderBottom:'2px solid #aaaaaa' }}>
            <Box sx={{ width:`${SIDEBAR_WIDTH}px`, flexShrink:0, borderRight:'2px solid #aaaaaa', backgroundColor:'#f5f5f5', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'bold', boxSizing:'border-box' }}>
              {t("N4")}
            </Box>
            <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
              <Box
                ref={el => makeTrackRef('footer-n4')(el as HTMLElement | null)}
                sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform' }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const realIdx     = visibleStart + i;
                  const isTodayDate = isToday(date);
                  return (
                    <React.Fragment key={realIdx}>
                      {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                      <Box sx={{ minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, flexShrink:0, borderRight:'2px solid #777777', display:'flex', backgroundColor:isTodayDate?'#e3f2fd':'transparent', height:'100%' }}>
                        {Array.from({ length:MAX_ROWS }, (_, si) => {
                          const val = getN4Value(si * HOURS_PER_ROW);
                          return (
                            <Box key={si} sx={{ width:`${ROW_HEIGHT}px`, borderRight:si<MAX_ROWS-1?'2px dashed #dddddd':'none', backgroundColor:si%2===0?'#fafafa':'white', display:'flex', alignItems:'center', justifyContent:'center', height:'100%' }}>
                              {val && <Typography variant="caption" sx={{ fontSize:'0.5rem', color:'#ccc' }}>{val}</Typography>}
                            </Box>
                          );
                        })}
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && <Box sx={{ minWidth:`${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>
          </Box>

          {/* ── Single scrollbar di bawah ─────────────────────────────── */}
          <Box sx={{ display:'flex', flexShrink:0 }}>
            <Box sx={{ width:`${SIDEBAR_WIDTH}px`, flexShrink:0 }} />
            <Box
              ref={scrollbarRef}
              onScroll={handleScroll}
              sx={{
                flex:1, overflowX:'auto', overflowY:'hidden',
                '&::-webkit-scrollbar':            { height:'8px' },
                '&::-webkit-scrollbar-track':       { background:'#f1f1f1' },
                '&::-webkit-scrollbar-thumb':       { background:'#c1c1c1', borderRadius:'4px' },
                '&::-webkit-scrollbar-thumb:hover': { background:'#a8a8a8' },
              }}
            >
              <Box sx={{ width:`${totalTimelineWidth}px`, height:'1px' }} />
            </Box>
          </Box>

        </Box>
      </Paper>

      <DetailGraphPopupPage open={popupOpen} onClose={handlePopupClose} task={popupTask} initialTab="moves" />
    </Box>
  );
};

export default GraphLoadManageLeft;