import { Box, Paper, Typography } from "@mui/material"
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import React from 'react';
import { useTranslation } from "react-i18next";
import AddShipPopUpPage, { TaskServiceData } from "@/app/page/addshipopup/page";
import Loading from "@/component/loading";
import datadummy from "../../../datadummy.json"

interface GraphManageBerthProps {
  viewMode: 'actuals' | 'proformas';
}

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
}

interface TimelineGroup {
  id: string;
  title: string;
  vesselCount: number;
  meterMarkings: number[];
}

// ─── Layout constants (same as GraphCraneManageLeft) ──────────────────────────
const ROW_HEIGHT    = 36;
const HOURS_PER_ROW = 6;
const MAX_ROWS      = 4;
const COL_WIDTH     = ROW_HEIGHT * MAX_ROWS; // 144px per hari
const OVERSCAN      = 3;
const SIDEBAR_WIDTH = 110;

const EMPTY_TASKS: TimelineItem[] = [];

// ─── Global scroll track registry ────────────────────────────────────────────
const globalScrollTrackRegistry = new Map<string, HTMLElement>();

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

// ─── Static data ──────────────────────────────────────────────────────────────
const dockMeterData: { [key: string]: number[] } = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
  "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
};

// ─── SidebarMeterRow (same as GraphCraneManageLeft) ───────────────────────────
const SidebarMeterRow = React.memo(({ group }: { group: TimelineGroup }) => {
  const { t } = useTranslation("common");
  return (
  <Box sx={{
    width: '100%', height: '100%',
    display: 'flex', flexDirection: 'row',
    justifyContent: 'space-between', position: 'relative',
    backgroundColor: '#f5f5f5',
  }}>
    <Box sx={{ display:'flex', alignItems:'center', justifyContent:'center', minWidth:'36px', height:'80%', position:'relative', ml:1 }}>
      <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.7rem', transform:'rotate(-90deg)', whiteSpace:'nowrap', position:'absolute', transformOrigin:'center center' }}>
        {t(group.title)}
      </Typography>
    </Box>
    <Box sx={{ display:'flex', flexDirection:'column', justifyContent:'flex-start', alignItems:'center', px:1, gap: 4 }}>
      {(group.meterMarkings || []).map((meter, idx) => (
        <Box key={idx} sx={{ display:'flex', alignItems:'center', gap:0.3 }}>
          <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.65rem', color:'text.secondary', whiteSpace:'nowrap' }}>{meter}</Typography>
          <Box sx={{ width:'4px', height:'4px', backgroundColor:'text.secondary', borderRadius:'50%' }} />
        </Box>
      ))}
    </Box>
  </Box>
  );
});
SidebarMeterRow.displayName = 'SidebarMeterRow';

// ─── Main Component ───────────────────────────────────────────────────────────
const GraphProfManageBerthLeft: React.FC<GraphManageBerthProps> = ({ viewMode }) => {
  const { t } = useTranslation("common");
  const [tasks,  setTasks]  = useState<TimelineItem[]>([]);
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [selectedGroup]     = useState<string | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);
  const [dateRange,  setDateRange]  = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState<number>(-1);

  // DOM-based scroll — zero React setState per scroll event
  const scrollLeftRef = useRef<number>(0);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });

  const scrollbarRef    = useRef<HTMLDivElement>(null);
  const timelineBodyRef = useRef<HTMLDivElement>(null);
  const scrollTrackEls  = useRef<HTMLElement[]>([]);
  const scrollRafRef    = useRef<number | null>(null);
  const stickyDateRef   = useRef<HTMLDivElement>(null);
  const stickyGangsRef  = useRef<HTMLDivElement>(null);
  const containerRef    = useRef<HTMLDivElement>(null);

  // ─── Vertical sticky scroll ───────────────────────────────────────────────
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

  // ─── registerScrollTrack ──────────────────────────────────────────────────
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

  // ─── tasksByDate ──────────────────────────────────────────────────────────
  const tasksByDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const t of tasks) {
      const key = new Date(t.reqStartTs).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return map;
  }, [tasks]);

  // ─── Pure helpers ──────────────────────────────────────────────────────────
  const formatDayDate = useCallback((date: Date) => {
    const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }, []);

  const isToday       = useCallback((d: Date) => d.toDateString() === new Date().toDateString(), []);
  const getGangAValue = useCallback((i: number) => ['06','12','18'][i] || '', []);

  const getDayAbbreviation = (date: Date): string => {
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    return days[date.getDay()];
  };

  const formatTime = (date: Date) =>
    date.toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });

  // ─── generateDateRange ────────────────────────────────────────────────────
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
    setDateRange(dates);
    setTodayIndex(todayIdx);
  }, []);

  // ─── Scroll to today ──────────────────────────────────────────────────────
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

  // ─── Init visibleRange ────────────────────────────────────────────────────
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

  // ─── handleScroll: DOM-based, zero setState per frame ────────────────────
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
    <Box ref={containerRef} sx={{ p:2, height:'100%', display:'flex', flexDirection:'row', overflow:'hidden', gap:2 }}>

      {/* ── Timeline Paper (same structure as GraphCraneManageLeft) ────────── */}
      <Paper sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, overflow:'hidden' }}>
        <Box
          ref={timelineBodyRef}
          sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, overflow:'hidden', position:'relative' }}
        >

          {/* ── Baris 1: Header Date ──────────────────────────────────────── */}
          <Box
            ref={stickyDateRef}
            sx={{
              display:'flex', flexShrink:0, height:'30px',
              position:'relative', zIndex:60, backgroundColor:'white',
            }}
          >
            <Box sx={{
              width:`${SIDEBAR_WIDTH}px`, flexShrink:0,
              borderRight:'2px solid #aaaaaa', backgroundColor:'#f5f5f5',
              fontWeight:'bold', boxSizing:'border-box',
            }} />
            <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
              <Box
                ref={el => makeTrackRef('prof-header-date')(el as HTMLElement | null)}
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
                        borderRight:'2px solid #777777',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        backgroundColor: isTodayDate ? 'transparent' : (realIdx % 2 === 0 ? '#fafafa' : 'white'),
                        position:'relative',
                      }}>
                        {isTodayDate && <Box sx={{ position:'absolute', top:'4px', left:'4px', width:'8px', height:'8px', backgroundColor:'#6C3FC5', borderRadius:'50%' }} />}
                        <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.75rem', color:isTodayDate ? '#6C3FC5' : 'inherit', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', px:1 }}>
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

          {/* ── Baris 2: Header Gangs ────────────────────────────────────── */}
          <Box
            ref={stickyGangsRef}
            sx={{
              display:'flex', flexShrink:0, height:'84px',
              boxSizing:'border-box',
              borderBottom:'2px solid #aaaaaa', borderTop:'2px solid #aaaaaa',
              position:'relative', zIndex:60, backgroundColor:'white',
            }}
          >
            <Box sx={{
              width:`${SIDEBAR_WIDTH}px`, flexShrink:0,
              display:'flex', borderRight:'2px solid #aaaaaa',
              backgroundColor:'#f5f5f5', fontWeight:'bold', boxSizing:'border-box',
            }}>
              <Box sx={{ borderRight:'2px solid #aaaaaa', p:1, flex:1, display:'flex', alignItems:'center', justifyContent:'center' }}>{t("Gangs")}</Box>
              <Box sx={{ display:'flex', flexDirection:'column', flex:1 }}>
                <Box sx={{ flex:1, p:0.5, borderBottom:'2px solid #aaaaaa', display:'flex', alignItems:'center', justifyContent:'center' }}>{t("Hrs")}</Box>
                <Box sx={{ flex:1, p:0.5, display:'flex', alignItems:'center', justifyContent:'center' }}>{t("B")}</Box>
              </Box>
            </Box>
            <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
              <Box
                ref={el => makeTrackRef('prof-header-gangs')(el as HTMLElement | null)}
                sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform' }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const idx         = visibleStart + i;
                  const isTodayDate = isToday(date);
                  const gangBCols   = calcGangBPerCol(tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS);
                  return (
                    <React.Fragment key={idx}>
                      {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                      <Box sx={{
                        minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, flexShrink:0,
                        borderRight:'2px solid #777777',
                        display:'flex', flexDirection:'column',
                        backgroundColor: isTodayDate ? '#e3f2fd' : 'transparent',
                      }}>
                        {/* Gang A row */}
                        <Box sx={{ height:'40px', display:'flex', borderBottom:'2px solid #aaaaaa' }}>
                          {Array.from({ length: 3 }, (_, si) => (
                            <Box key={si} sx={{ flex:1, backgroundColor:'#e0e0e0', display:'flex', alignItems:'center', justifyContent:'center', borderRight: si < 2 ? '1px solid #cccccc' : 'none' }}>
                              <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.7rem' }}>{getGangAValue(si)}</Typography>
                            </Box>
                          ))}
                        </Box>
                        {/* Gang B row */}
                        <Box sx={{ height:'40px', display:'flex' }}>
                          {Array.from({ length: MAX_ROWS }, (_, si) => (
                            <Box key={si} sx={{ width:`${ROW_HEIGHT}px`, height:'100%', backgroundColor: si % 2 === 0 ? '#fafafa' : 'white', display:'flex', alignItems:'center', justifyContent:'center', borderRight: si < MAX_ROWS - 1 ? '2px dashed #dddddd' : 'none' }}>
                              <Typography variant="caption" sx={{ fontWeight:'bold', color: gangBCols[si] === 0 ? '#ccc' : '#555', fontSize:'0.6rem' }}>{gangBCols[si]}</Typography>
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

          {/* ── Berth rows ───────────────────────────────────────────────── */}
          <Box sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, position:'relative' }}>
            {visibleGroups.map((group, gIdx) => (
              <Box
                key={group.id}
                sx={{
                  flex:1, display:'flex',
                  borderBottom: gIdx < visibleGroups.length - 1 ? '2px solid #777777' : '2px solid #aaaaaa',
                  minHeight:0,
                }}
              >
                {/* Sidebar kiri per group */}
                <Box sx={{
                  width:`${SIDEBAR_WIDTH}px`, flexShrink:0,
                  borderRight:'2px solid #aaaaaa',
                  position:'relative', overflow:'hidden', boxSizing:'border-box',
                }}>
                  <SidebarMeterRow group={group} />
                </Box>

                {/* Timeline area per group */}
                <Box sx={{ flex:1, overflow:'hidden', minWidth:0, position:'relative' }}>
                  <Box
                    ref={el => makeTrackRef(`prof-berth-row-${group.id}`)(el as HTMLElement | null)}
                    sx={{
                      display:'flex', width:`${totalTimelineWidth}px`,
                      height:'100%', transform:txInitial,
                      willChange:'transform', position:'relative',
                    }}
                  >
                    {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                      const realIdx     = visibleStart + i;
                      const isTodayDate = isToday(date);
                      const currentDayStr = date.toDateString();

                      // Tasks for this group & this day (original GraphProfManageBerthLeft task rendering)
                      const dayTasks = tasks.filter(task => {
                        const taskStartDate = new Date(task.reqStartTs);
                        return task.kdTo === group.id && taskStartDate.toDateString() === currentDayStr;
                      });

                      return (
                        <React.Fragment key={realIdx}>
                          {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                          <Box sx={{
                            minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`,
                            position:'relative', borderRight:'2px solid #777777',
                            backgroundColor: isTodayDate ? '#e3f2fd' : 'transparent',
                            display:'flex', flexShrink:0, overflow:'visible', height:'100%',
                          }}>
                            {/* Grid background — same as GraphCraneManageLeft */}
                            {Array.from({ length: MAX_ROWS }, (_, si) => (
                              <Box key={si} sx={{
                                width:`${ROW_HEIGHT}px`, height:'100%',
                                borderRight: si < MAX_ROWS - 1 ? '2px dashed #dddddd' : 'none',
                                backgroundColor: si % 2 === 0 ? '#fafafa' : 'white',
                              }} />
                            ))}

                            {/* Tasks — slot-based positioning (same grid as GraphCraneManageLeft) */}
                            {dayTasks.map(task => {
                              const taskStart = new Date(task.reqStartTs);
                              const taskEnd   = new Date(task.reqEndTs);

                              // HORIZONTAL: snap to 6-hour slot grid (same as GraphCraneManageLeft)
                              const startHour  = taskStart.getHours() + taskStart.getMinutes() / 60;
                              const startSlot  = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
                              const maxSlots   = MAX_ROWS - startSlot;
                              const clamped    = Math.min(task.gangNumbers.length, maxSlots);
                              const leftOffset = startSlot * ROW_HEIGHT;
                              const taskWidth  = clamped * ROW_HEIGHT;

                              // VERTICAL: based on meter markings (unchanged from original)
                              const meterMarkings = group.meterMarkings;
                              if (meterMarkings.length < 2) return null;
                              const minMeter        = meterMarkings[0];
                              const maxMeter        = meterMarkings[meterMarkings.length - 1];
                              const totalMeterRange = maxMeter - minMeter;
                              const buffer7mPercent = (7 / totalMeterRange) * 100;
                              let topPercent        = ((task.startMeter - minMeter) / totalMeterRange) * 100;
                              const heightPercent   = (task.vesselLength / totalMeterRange) * 100;
                              if (topPercent + heightPercent + buffer7mPercent > 100) {
                                topPercent = 100 - heightPercent - buffer7mPercent;
                              }
                              if (topPercent - buffer7mPercent < 0) {
                                topPercent = buffer7mPercent;
                              }
                              topPercent = Math.max(0, topPercent);
                              const adjustedHeight = Math.min(heightPercent, 100 - topPercent);
                              const durationHours  = (taskEnd.getTime() - taskStart.getTime()) / (1000 * 60 * 60);

                              return (
                                <Box
                                  key={task.id}
                                  sx={{
                                    position: 'absolute',
                                    left: `${leftOffset}px`,
                                    width: `${taskWidth}px`,
                                    top: `${topPercent}%`,
                                    height: `${adjustedHeight}%`,
                                    backgroundColor: '#eee',
                                    border: '1px solid black',
                                    borderRadius: '2px',
                                    overflow: 'hidden',
                                    cursor: 'pointer',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                                    display: 'flex',
                                    flexDirection: task.barPosition === 'top' ? 'column' : 'column-reverse',
                                    zIndex: 10,
                                    '&:hover': { borderColor: '#6C3FC5' },
                                  }}
                                  title={`${task.vesName}\n${task.vesselLength}m (${task.startMeter}m - ${task.startMeter + task.vesselLength}m)\nMulai: ${formatTime(taskStart)}\nSelesai: ${formatTime(taskEnd)}\nDurasi: ${durationHours.toFixed(1)} jam`}
                                >
                                  <Box sx={{
                                    flex: 1, display: 'flex', flexDirection: 'column', gap: 0.1,
                                    position: 'relative', minWidth: 0, justifyContent: 'flex-start',
                                    alignItems: 'flex-start', padding: '4px',
                                    width: '100%', marginTop: '4px',
                                  }}>
                                    <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.65rem', lineHeight:1.2, color:'#000000', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', width:'100%' }}>
                                      {task.vesName}
                                    </Typography>
                                    <Box sx={{ display:'flex', alignItems:'center', gap:0.3 }}>
                                      <Typography variant="caption" sx={{ fontSize:'0.6rem', fontWeight:400, color:'#333333', lineHeight:1.2 }}>
                                        {getDayAbbreviation(taskStart)} {taskStart.getHours().toString().padStart(2,'0')}:{taskStart.getMinutes().toString().padStart(2,'0')}
                                      </Typography>
                                    </Box>
                                    <Box sx={{ display:'flex', alignItems:'center', gap:0.3 }}>
                                      <Typography variant="caption" sx={{ fontSize:'0.6rem', fontWeight:400, color:'#333333', lineHeight:1.2 }}>
                                        {getDayAbbreviation(taskEnd)} {taskEnd.getHours().toString().padStart(2,'0')}:{taskEnd.getMinutes().toString().padStart(2,'0')}
                                      </Typography>
                                    </Box>
                                    <Typography variant="caption" sx={{ fontSize:'0.6rem', color:'#555555', lineHeight:1.2, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', width:'100%' }}>
                                      {task.kdTo}
                                    </Typography>
                                  </Box>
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
            ))}
          </Box>

          {/* ── Single scrollbar di bawah ─────────────────────────────────── */}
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

      {/* ── Instance Box (unchanged) ────────────────────────────────────────── */}
      <Paper
        sx={{
          width: '180px',
          height: '1780px',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden', flexShrink: 0, boxShadow: 3,
        }}
      >
        <Box sx={{
          display:'flex', alignItems:'center', justifyContent:'center',
          backgroundColor:'#6C3FC5', borderBottom:'2px solid #aaaaaa',
          p:1.2, flexShrink:0,
        }}>
          <Typography variant="h6" sx={{ fontWeight:'bold', fontSize:'1rem', color:'primary.contrastText' }}>
            {t("Instance")}
          </Typography>
        </Box>

        <Box sx={{
          flex:1, overflowY:'auto', overflowX:'hidden', p:1.5,
          backgroundColor:'#f9f9f9',
          display:'flex', flexDirection:'column', gap:2,
          '&::-webkit-scrollbar':            { width:'8px' },
          '&::-webkit-scrollbar-track':       { background:'#f1f1f1' },
          '&::-webkit-scrollbar-thumb':       { background:'#c1c1c1', borderRadius:'4px' },
          '&::-webkit-scrollbar-thumb:hover': { background:'#a8a8a8' },
          scrollbarWidth:'thin', scrollbarColor:'#c1c1c1 #f1f1f1',
        }}>
          {(() => {
            const groupedByWeek: { [weekKey: string]: TimelineItem[] } = {};
            tasks.forEach(task => {
              const start = new Date(task.reqStartTs);
              const year  = start.getFullYear();
              const month = start.getMonth();
              const date  = start.getDate();
              let weekStartDate = new Date(year, month, date - (start.getDay() || 7) + 1);
              if (weekStartDate.getDate() > date) weekStartDate.setDate(1);
              const weekEndDate = new Date(weekStartDate);
              weekEndDate.setDate(weekStartDate.getDate() + 6);
              const weekKey = `${weekStartDate.getDate().toString().padStart(2,'0')}-${weekEndDate.getDate().toString().padStart(2,'0')} ${start.toLocaleString('id-ID', { month:'short' })}`;
              if (!groupedByWeek[weekKey]) groupedByWeek[weekKey] = [];
              groupedByWeek[weekKey].push(task);
            });
            const sortedWeeks = Object.keys(groupedByWeek).sort((a, b) => {
              const dateA = new Date(2026, 1, parseInt(a.split('-')[0]));
              const dateB = new Date(2026, 1, parseInt(b.split('-')[0]));
              return dateA.getTime() - dateB.getTime();
            });
            return sortedWeeks.map(weekKey => (
              <Box key={weekKey} sx={{ border:'1px solid #6C3FC5', borderRadius:1, overflow:'hidden', backgroundColor:'white', boxShadow:'0 1px 3px rgba(108,63,197,0.15)', flexShrink:0 }}>
                <Box sx={{ backgroundColor:'#6C3FC5', color:'primary.contrastText', p:1, textAlign:'center', fontWeight:'bold', fontSize:'0.85rem' }}>
                  {weekKey}
                </Box>
                <Box sx={{ p:1, display:'flex', flexDirection:'column', gap:0.8 }}>
                  {groupedByWeek[weekKey]
                    .sort((a, b) => new Date(a.reqStartTs).getTime() - new Date(b.reqStartTs).getTime())
                    .map(task => {
                      const start   = new Date(task.reqStartTs);
                      const dayShort = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'][start.getDay()];
                      const timeStr  = start.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit', hour12:false });
                      return (
                        <Box key={task.id} sx={{ display:'flex', flexDirection:'column', alignItems:'flex-start', fontSize:'0.78rem', py:0.4, borderBottom:'1px dashed #eee', '&:last-child': { borderBottom:'none' } }}>
                          <Typography variant="caption" sx={{ fontWeight:'bold', color:'#1a1a1a', maxWidth:'140px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontSize:'0.8rem' }}>
                            {task.vesName}
                          </Typography>
                          <Typography variant="caption" sx={{ color:'#333333', fontSize:'0.75rem', fontWeight:'medium' }}>
                            {dayShort}, {timeStr}
                          </Typography>
                        </Box>
                      );
                    })}
                </Box>
              </Box>
            ));
          })()}
        </Box>
      </Paper>
    </Box>
  );
};

export default GraphProfManageBerthLeft;