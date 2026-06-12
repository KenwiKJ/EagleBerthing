import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Box, Typography } from "@mui/material";
import { Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";
import { TimelineItem, TimelineGroup, GraphProfManagerProps } from "./GraphProfManager";
import datadummy from "../../../datadummy.json"

// ─── Layout constants (identik GraphProfManageBerthRight) ────────────────────
const ROW_HEIGHT    = 36;
const HOURS_PER_ROW = 6;
const MAX_ROWS      = 4;
const COL_WIDTH     = ROW_HEIGHT * MAX_ROWS;
const OVERSCAN      = 3;
const SIDEBAR_WIDTH = 110;
const EMPTY_TASKS: TimelineItem[] = [];

// ─── Status colors (tidak diubah) ────────────────────────────────────────────
const STATUS_COLORS: Record<string, string> = {
  "Not Planned": "#757575",
  Deployed:      "#8D5524",
  Planning:      "#F57C00",
  Planned:       "#1976D2",
  Realized:      "#388E3C",
};
function getStatusColor(s: string) { return STATUS_COLORS[s] || "#757575"; }
function getDayAbbr(date: Date) { return ["Su","Mo","Tu","We","Th","Fr","Sa"][date.getDay()]; }

function formatDayDate(date: Date) {
  const days   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}
function isToday(date: Date) { return date.toDateString() === new Date().toDateString(); }

// ─── Global scroll track registry (dari GraphProfManageBerthRight) ────────────
const globalScrollTrackRegistry = new Map<string, HTMLElement>();

// ─── StaticTaskRight — TIDAK DIUBAH ──────────────────────────────────────────
const StaticTaskRight = React.memo(({
  task, position
}: {
  task: TimelineItem;
  position: { top: number; height: number; left: number; width: number };
}) => {
  const tStart  = new Date(task.reqStartTs);
  const tEnd    = new Date(task.reqEndTs);
  const durationHours = (tEnd.getTime() - tStart.getTime()) / (1000 * 60 * 60);

  const formatTime = (date: Date) =>
    date.toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });

  return (
    <Box
      sx={{
        position: 'absolute',
        left: `${position.left}px`,
        width: `${position.width}px`,
        top: `${position.top}%`,
        height: `${position.height}%`,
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
      title={`${task.vesName}\n${task.vesselLength}m (${task.startMeter}m - ${task.startMeter + task.vesselLength}m)\nMulai: ${formatTime(tStart)}\nSelesai: ${formatTime(tEnd)}\nDurasi: ${durationHours.toFixed(1)} jam`}
    >
      <Box sx={{
        flex: 1, display: 'flex', flexDirection: 'column', gap: 0.1,
        position: 'relative', minWidth: 0, justifyContent: 'flex-start',
        alignItems: 'flex-start', padding: '4px',
        width: '100%', marginTop: '4px',
      }}>
        <Typography variant="caption" sx={{
          fontWeight: 'bold', fontSize: '0.65rem', lineHeight: 1.2,
          color: '#000000', whiteSpace: 'nowrap', overflow: 'hidden',
          textOverflow: 'ellipsis', width: '100%',
        }}>
          {task.vesName}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
          <Typography variant="caption" sx={{ fontSize: '0.6rem', fontWeight: 400, color: '#333333', lineHeight: 1.2 }}>
            {getDayAbbr(tStart)} {tStart.getHours().toString().padStart(2, '0')}:{tStart.getMinutes().toString().padStart(2, '0')}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
          <Typography variant="caption" sx={{ fontSize: '0.6rem', fontWeight: 400, color: '#333333', lineHeight: 1.2 }}>
            {getDayAbbr(tEnd)} {tEnd.getHours().toString().padStart(2, '0')}:{tEnd.getMinutes().toString().padStart(2, '0')}
          </Typography>
        </Box>
        <Typography variant="caption" sx={{
          fontSize: '0.6rem', color: '#555555', lineHeight: 1.2,
          whiteSpace: 'nowrap', overflow: 'hidden',
          textOverflow: 'ellipsis', width: '100%',
        }}>
          {task.kdTo}
        </Typography>
      </Box>
    </Box>
  );
});
StaticTaskRight.displayName = 'StaticTaskRight';

// ─── SidebarBerthRowRight — mengikuti SidebarMeterRow GraphProfManageBerthRight
// dot di KIRI angka, nama berth rotate(+90deg), mr:1
const SidebarBerthRowRight = React.memo(({ group }: { group: TimelineGroup }) => (
  <Box sx={{
    width: '100%', height: '100%',
    display: 'flex', flexDirection: 'row',
    justifyContent: 'space-between', position: 'relative',
    backgroundColor: '#f5f5f5',
  }}>
    {/* Meter markings — dot di KIRI angka (mengikuti GraphProfManageBerthRight) */}
    <Box sx={{ display:'flex', flexDirection:'column', justifyContent:'flex-start', alignItems:'center', px:1, gap: 4 }}>
      {(group.meterMarkings || []).map((meter, idx) => (
        <Box key={idx} sx={{ display:'flex', alignItems:'center', gap:0.3 }}>
          <Box sx={{ width:'4px', height:'4px', backgroundColor:'text.secondary', borderRadius:'50%' }} />
          <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.65rem', color:'text.secondary', whiteSpace:'nowrap' }}>{meter}</Typography>
        </Box>
      ))}
    </Box>
    {/* Nama berth — rotate +90deg (kanan), mr:1 */}
    <Box sx={{ display:'flex', alignItems:'center', justifyContent:'center', minWidth:'36px', height:'80%', position:'relative', mr:1 }}>
      <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.7rem', transform:'rotate(90deg)', whiteSpace:'nowrap', position:'absolute', transformOrigin:'center center' }}>
        {group.title}
      </Typography>
    </Box>
  </Box>
));
SidebarBerthRowRight.displayName = 'SidebarBerthRowRight';

// ─── calcTaskPos (tidak diubah) ───────────────────────────────────────────────
function calcTaskPos(task: TimelineItem, group: TimelineGroup) {
  const mm = group.meterMarkings;
  if (mm.length < 2) return null;
  const minM = mm[0], maxM = mm[mm.length-1], range = maxM - minM;
  const buf7 = (7/range)*100;
  let adjTop = ((task.startMeter - minM) / range) * 100;
  const actualH = (task.vesselLength / range) * 100;
  adjTop = Math.max(buf7, Math.min(adjTop, 100 - actualH - buf7));
  const s         = new Date(task.reqStartTs);
  const startSlot = Math.min(Math.floor((s.getHours()+s.getMinutes()/60)/HOURS_PER_ROW), MAX_ROWS-1);
  const maxSlots  = MAX_ROWS - startSlot;
  const clamped   = Math.min(task.gangNumbers.length, maxSlots);
  return {
    position: { top: adjTop, height: actualH, left: startSlot * ROW_HEIGHT, width: clamped * ROW_HEIGHT },
    buf7, minM, range,
    clampedGangNumbers: task.gangNumbers.slice(0, clamped),
  };
}

// ─── GraphProfManagerRight ────────────────────────────────────────────────────
const GraphProfManagerRight: React.FC<GraphProfManagerProps> = ({
  timeFilter, rangeStart, rangeEnd, selectedDate,
}) => {
  const { t } = useTranslation("common");
  const [tasks,      setTasks]      = useState<TimelineItem[]>([]);
  const [groups,     setGroups]     = useState<TimelineGroup[]>([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [dateRange,  setDateRange]  = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState(-1);

  // ── DOM-based scroll — zero React setState per scroll event ──
  const scrollLeftRef  = useRef<number>(0);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });

  const scrollbarRef   = useRef<HTMLDivElement>(null);
  const scrollTrackEls = useRef<HTMLElement[]>([]);
  const scrollRafRef   = useRef<number | null>(null);
  const stickyDateRef  = useRef<HTMLDivElement>(null);
  const stickyGangsRef = useRef<HTMLDivElement>(null);
  const containerRef   = useRef<HTMLDivElement>(null);

  const dockMeterData: Record<string, number[]> = {
    "Berth East #1":  [4,40,76,112,148,184,220,256,305],
    "Berth West #2":  [5,37,69,101,133,165,197,229,260],
    "Berth North #3": [3,34,65,96,127,158,189,220,250],
    "Berth South #4": [6,38,70,102,134,166,198,230,270],
  };

  // ── Vertical sticky scroll (dari GraphProfManageBerthRight) ──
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

  // ── registerScrollTrack ──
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

  // ── tasksByDate map ──
  const tasksByDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const t of tasks) {
      const key = new Date(t.reqStartTs).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return map;
  }, [tasks]);

  // ── Filter date range sesuai ProformaManager props ──
  // dateRange DESCENDING → filtered juga descending (kiri=terbaru, kanan=terlama)
  const filteredDateRange = useMemo(() => {
    if (!dateRange.length) return [];
    let start: Date, end: Date;
    if (timeFilter === "week") {
      start = rangeStart.startOf("day").toDate();
      end   = rangeEnd.endOf("day").toDate();
    } else if (timeFilter === "month") {
      start = selectedDate.startOf("month").startOf("day").toDate();
      end   = selectedDate.endOf("month").endOf("day").toDate();
    } else {
      start = selectedDate.startOf("year").startOf("day").toDate();
      end   = selectedDate.endOf("year").endOf("day").toDate();
    }
    return dateRange.filter(d => d >= start && d <= end);
  }, [dateRange, timeFilter, rangeStart, rangeEnd, selectedDate]);

  const totalTimelineWidth = filteredDateRange.length * COL_WIDTH;
  const visibleStart       = visibleRange.start;
  const visibleEnd         = visibleRange.end;
  const txInitial          = `translateX(-${scrollLeftRef.current}px)`;

  // ── Init visibleRange ──
  useEffect(() => {
    if (filteredDateRange.length > 0) {
      const initEnd = Math.min(filteredDateRange.length, Math.ceil(window.innerWidth / COL_WIDTH) + OVERSCAN);
      setVisibleRange({ start: 0, end: initEnd });
    }
  }, [filteredDateRange.length]);

  // ── handleScroll DOM-based dengan RAF ──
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
        filteredDateRange.length,
        Math.ceil((scrollLeftRef.current + (scrollbarRef.current?.clientWidth ?? window.innerWidth)) / COL_WIDTH) + OVERSCAN
      );
      setVisibleRange(prev => {
        if (Math.abs(prev.start - newStart) >= 1 || Math.abs(prev.end - newEnd) >= 1) {
          return { start: newStart, end: newEnd };
        }
        return prev;
      });
    });
  }, [filteredDateRange.length]);

  // ── Generate date range — DESCENDING (terbaru di kiri/index 0) ──
  // Mengikuti GraphProfManageBerthRight: end → start
  const generateDateRange = useCallback(() => {
    const yr    = new Date().getFullYear();
    const today = new Date();
    const dates: Date[] = [];
    const s = new Date(yr-1, 0, 1);
    const e = new Date(yr+1, 11, 31);
    let todayIdx = -1;
    for (let d = new Date(e); d >= s; d.setDate(d.getDate()-1)) {
      const curr = new Date(d);
      dates.push(curr);
      if (curr.toDateString() === today.toDateString()) todayIdx = dates.length-1;
    }
    setDateRange(dates);
    setTodayIndex(todayIdx);
  }, []);

  // ── Auto-scroll ke hari ini (dari GraphProfManageBerthRight) ──
  useEffect(() => {
    if (!isLoading && filteredDateRange.length > 0 && scrollbarRef.current) {
      setTimeout(() => {
        const today = new Date().toDateString();
        const idxInFiltered = filteredDateRange.findIndex(d => d.toDateString() === today);
        const containerWidth = scrollbarRef.current!.clientWidth;
        if (idxInFiltered !== -1) {
          scrollbarRef.current?.scrollTo({
            left:     idxInFiltered * COL_WIDTH - (containerWidth / 23),
            behavior: "smooth",
          });
        } else {
          scrollbarRef.current?.scrollTo({ left: 0, behavior: "smooth" });
        }
      }, 100);
    }
  }, [isLoading, filteredDateRange]);

  // ── Load mock data ──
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

  if (isLoading) {
    return (
      <Box sx={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100%", color:"text.secondary" }}>
        <Typography>{t("Loading...")}</Typography>
      </Box>
    );
  }

  return (
    <Box ref={containerRef} sx={{ display:"flex", flex:1, minHeight:0, height:"100%", overflow:"hidden" }}>

      {/* ══════════════════════════════════════════════════════════════════════
          STRUKTUR TIMELINE — mengikuti GraphProfManageBerthRight sepenuhnya:
          [timelineBody] lalu [sidebar kanan]
          Sidebar di KANAN: borderLeft, tidak ada borderRight
          ══════════════════════════════════════════════════════════════════════ */}
      <Box sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, overflow:'hidden', position:'relative' }}>

        {/* ── Baris 1: Header Date (sticky via translateY) ── */}
        <Box
          ref={stickyDateRef}
          sx={{
            display:'flex', flexShrink:0, height:'30px',
            position:'relative', zIndex:60, backgroundColor:'white',
          }}
        >
          {/* Track area — overflow hidden, digeser oleh translateX */}
          <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
            <Box
              ref={el => makeTrackRef('mgrr-header-date')(el as HTMLElement | null)}
              sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform' }}
            >
              {filteredDateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                const realIdx     = visibleStart + i;
                const isTodayDate = isToday(date);
                return (
                  <React.Fragment key={realIdx}>
                    {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                    <Box sx={{
                      minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, flexShrink:0,
                      // Garis atas ungu untuk hari ini (dari GraphProfManageBerthRight)
                      borderTop: isTodayDate ? '4px solid #6C3FC5' : '4px solid transparent',
                      borderRight:'2px solid #777777',
                      display:'flex', alignItems:'center', justifyContent:'center',
                      backgroundColor: isTodayDate ? 'transparent' : (realIdx % 2 === 0 ? '#fafafa' : 'white'),
                      position:'relative',
                    }}>
                      {/* Dot indikator ungu untuk hari ini */}
                      {isTodayDate && (
                        <Box sx={{ position:'absolute', top:'4px', left:'4px', width:'8px', height:'8px', backgroundColor:'#6C3FC5', borderRadius:'50%' }} />
                      )}
                      <Typography variant="caption" sx={{
                        fontWeight:'bold', fontSize:'0.75rem',
                        color: isTodayDate ? '#6C3FC5' : 'inherit',
                        whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', px:1,
                      }}>
                        {formatDayDate(date)}
                      </Typography>
                    </Box>
                    {i === visibleEnd - visibleStart - 1 && (
                      <Box sx={{ minWidth:`${(filteredDateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />
                    )}
                  </React.Fragment>
                );
              })}
            </Box>
          </Box>
          {/* Pojok kanan atas sidebar — mengikuti GraphProfManageBerthRight */}
          <Box sx={{
            width:`${SIDEBAR_WIDTH}px`, flexShrink:0,
            borderLeft:'2px solid #aaaaaa', backgroundColor:'#f5f5f5',
            fontWeight:'bold', boxSizing:'border-box',
          }} />
        </Box>

        {/* ── Baris 2: Header Gangs — hanya Gang A (Hrs), tanpa Gang B ── */}
        <Box
          ref={stickyGangsRef}
          sx={{
            display:'flex', flexShrink:0, height:'44px',
            boxSizing:'border-box',
            borderBottom:'2px solid #aaaaaa', borderTop:'2px solid #aaaaaa',
            position:'relative', zIndex:60, backgroundColor:'white',
          }}
        >
          {/* Track area header gangs */}
          <Box sx={{ flex:1, overflow:'hidden', minWidth:0 }}>
            <Box
              ref={el => makeTrackRef('mgrr-header-gangs')(el as HTMLElement | null)}
              sx={{ display:'flex', width:`${totalTimelineWidth}px`, height:'100%', transform:txInitial, willChange:'transform' }}
            >
              {filteredDateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                const idx         = visibleStart + i;
                const isTodayDate = isToday(date);
                return (
                  <React.Fragment key={idx}>
                    {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                    <Box sx={{
                      minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`, flexShrink:0,
                      borderRight:'2px solid #777777',
                      display:'flex',
                      backgroundColor: isTodayDate ? '#e3f2fd' : 'transparent',
                    }}>
                      {/* Gang A row saja — label jam 06/12/18 */}
                      {Array.from({ length: 3 }, (_, si) => (
                        <Box key={si} sx={{
                          flex:1, backgroundColor:'#e0e0e0',
                          display:'flex', alignItems:'center', justifyContent:'center',
                          borderRight: si < 2 ? '1px solid #cccccc' : 'none',
                        }}>
                          <Typography variant="caption" sx={{ fontWeight:'bold', fontSize:'0.7rem' }}>
                            {['06','12','18'][si]}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                    {i === visibleEnd - visibleStart - 1 && (
                      <Box sx={{ minWidth:`${(filteredDateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />
                    )}
                  </React.Fragment>
                );
              })}
            </Box>
          </Box>
          {/* Label "Gangs" + "Hrs" di sidebar kanan — mengikuti GraphProfManageBerthRight */}
          <Box sx={{
            width:`${SIDEBAR_WIDTH}px`, flexShrink:0,
            display:'flex', borderLeft:'2px solid #aaaaaa',
            backgroundColor:'#f5f5f5', fontWeight:'bold', boxSizing:'border-box',
          }}>
            <Box sx={{ flex:1, p:0.5, display:'flex', alignItems:'center', justifyContent:'center' }}>
              {t("Hrs")}
            </Box>
          </Box>
        </Box>

        {/* ── Baris berth ── */}
        <Box sx={{ flex:1, display:'flex', flexDirection:'column', minHeight:0, position:'relative' }}>
          {groups.map((group, gIdx) => (
            <Box
              key={group.id}
              sx={{
                flex:1, display:'flex',
                borderBottom: gIdx < groups.length - 1 ? '2px solid #777777' : '2px solid #aaaaaa',
                minHeight:0,
              }}
            >
              {/* Timeline area per group */}
              <Box sx={{ flex:1, overflow:'hidden', minWidth:0, position:'relative' }}>
                <Box
                  ref={el => makeTrackRef(`mgrr-berth-row-${group.id}`)(el as HTMLElement | null)}
                  sx={{
                    display:'flex', width:`${totalTimelineWidth}px`,
                    height:'100%', transform:txInitial,
                    willChange:'transform', position:'relative',
                  }}
                >
                  {filteredDateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                    const realIdx     = visibleStart + i;
                    const isTodayDate = isToday(date);
                    const dayTasks    = (tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS)
                      .filter(t => t.kdTo === group.id);

                    return (
                      <React.Fragment key={realIdx}>
                        {i === 0 && <Box sx={{ minWidth:`${visibleStart * COL_WIDTH}px`, flexShrink:0 }} />}
                        <Box sx={{
                          minWidth:`${COL_WIDTH}px`, width:`${COL_WIDTH}px`,
                          position:'relative', borderRight:'2px solid #777777',
                          // Background biru muda untuk hari ini
                          backgroundColor: isTodayDate ? '#e3f2fd' : 'transparent',
                          display:'flex', flexShrink:0, overflow:'visible', height:'100%',
                        }}>
                          {/* Grid background */}
                          {Array.from({ length: MAX_ROWS }, (_, si) => (
                            <Box key={si} sx={{
                              width:`${ROW_HEIGHT}px`, height:'100%',
                              borderRight: si < MAX_ROWS - 1 ? '2px dashed #dddddd' : 'none',
                              backgroundColor: si % 2 === 0 ? '#fafafa' : 'white',
                            }} />
                          ))}

                          {/* Tasks — StaticTaskRight TIDAK DIUBAH */}
                          {dayTasks.map(task => {
                            const calc = calcTaskPos(task, group);
                            if (!calc) return null;
                            return (
                              <StaticTaskRight
                                key={task.id}
                                task={{ ...task, gangNumbers: calc.clampedGangNumbers }}
                                position={calc.position}
                              />
                            );
                          })}
                        </Box>
                        {i === visibleEnd - visibleStart - 1 && (
                          <Box sx={{ minWidth:`${(filteredDateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink:0 }} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </Box>
              </Box>

              {/* Sidebar KANAN per group — menggunakan SidebarBerthRowRight */}
              <Box sx={{
                width:`${SIDEBAR_WIDTH}px`, flexShrink:0,
                borderLeft:'2px solid #aaaaaa',   // ← borderLeft (bukan borderRight)
                position:'relative', overflow:'hidden', boxSizing:'border-box',
              }}>
                <SidebarBerthRowRight group={group} />
              </Box>
            </Box>
          ))}
        </Box>

        {/* ── Single scrollbar di bawah — sidebar kanan di ujung kanan ── */}
        <Box sx={{ display:'flex', flexShrink:0 }}>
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
          {/* Spacer sejajar sidebar kanan di scrollbar */}
          <Box sx={{ width:`${SIDEBAR_WIDTH}px`, flexShrink:0 }} />
        </Box>

      </Box>
    </Box>
  );
};

export default GraphProfManagerRight;