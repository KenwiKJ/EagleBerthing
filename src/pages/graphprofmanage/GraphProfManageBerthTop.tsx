import { Box, Paper, Typography } from "@mui/material"
import { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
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
  serviceName: string;
  serviceCode: string;
  kdTo: string;
  reqStartTs: string;
  reqEndTs: string;
  status: string;
  direction?: string;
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

// ─── Layout constants (selaras dengan GraphManageBerth) ──────────────────────
const ROW_HEIGHT       = 36;
const HOURS_PER_ROW    = 6;
const MAX_ROWS         = 4;
const ROW_HEIGHT_TOTAL = ROW_HEIGHT * MAX_ROWS;
const OVERSCAN         = 3;

const TODAY_COLOR = "#6C3FC5";
const TODAY_BG    = "#EDE7F6";

// ─── Helper ──────────────────────────────────────────────────────────────────
const isoToDateStr = (iso: string): string => {
  const d = new Date(iso);
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
};
const isoToTimeStr = (iso: string): string => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// ─── TASK BAR (tanpa buffer shadow) ──────────────────────────────────────────
interface TaskBarProps {
  task: TimelineItem;
  leftPercent: number;
  widthPercent: number;
  topPx: number;
  heightPx: number;
  getDayAbbreviation: (d: Date) => string;
  formatTime: (d: Date) => string;
  onDoubleClick: (e: React.MouseEvent, task: TimelineItem) => void;
}

const TaskBar = memo(({
  task, leftPercent, widthPercent, topPx, heightPx,
  getDayAbbreviation, formatTime, onDoubleClick,
}: TaskBarProps) => {
  const taskStart = new Date(task.reqStartTs);
  const taskEnd   = new Date(task.reqEndTs);

  return (
    <Box
      onDoubleClick={(e) => onDoubleClick(e, task)}
      title={`Double click untuk membuka detail\n${task.serviceName}\n${task.serviceCode}\n${task.vesselLength}m\nMulai: ${formatTime(taskStart)}\nSelesai: ${formatTime(taskEnd)}`}
      sx={{
        position: 'absolute',
        left: `${leftPercent}%`,
        width: `${widthPercent}%`,
        top: `${topPx}px`,
        height: `${heightPx}px`,
        zIndex: 10,
        backgroundColor: '#eee',
        border: '1px solid #CCCCCC',
        borderRadius: '2px',
        overflow: 'hidden',
        cursor: 'pointer',
        boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
        display: 'flex',
        flexDirection: task.barPosition === 'top' ? 'row' : 'row-reverse',
        '&:hover': {
          boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
          border: `1px solid ${TODAY_COLOR}`,
        },
      }}
    >
      <Box sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.2,
        minWidth: 0,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        padding: '4px 6px',
        overflow: 'hidden',
      }}>
        {/* Service Name */}
        <Typography variant="caption" sx={{
          fontWeight: 'bold', fontSize: '0.7rem', lineHeight: 1.2,
          color: '#000', whiteSpace: 'nowrap', overflow: 'hidden',
          textOverflow: 'ellipsis', width: '100%',
        }}>
          {task.serviceName}
        </Typography>

        {/* Service Code */}
        <Typography variant="caption" sx={{
          fontSize: '0.6rem', color: '#444', lineHeight: 1.2,
          whiteSpace: 'nowrap', overflow: 'hidden',
          textOverflow: 'ellipsis', width: '100%', fontStyle: 'italic',
        }}>
          {task.serviceCode}
        </Typography>

        {/* Waktu mulai */}
        {heightPx >= ROW_HEIGHT * 2 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
            <Typography variant="caption" sx={{ fontSize: '0.6rem', fontWeight: 400, color: '#000', lineHeight: 1.2 }}>
              {getDayAbbreviation(taskStart)} {taskStart.getHours().toString().padStart(2, '0')}:{taskStart.getMinutes().toString().padStart(2, '0')}
            </Typography>
          </Box>
        )}

        {/* Waktu selesai */}
        {heightPx >= ROW_HEIGHT * 3 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
            <Typography variant="caption" sx={{ fontSize: '0.6rem', fontWeight: 400, color: '#000', lineHeight: 1.2 }}>
              {getDayAbbreviation(taskEnd)} {taskEnd.getHours().toString().padStart(2, '0')}:{taskEnd.getMinutes().toString().padStart(2, '0')}
            </Typography>
          </Box>
        )}

        {/* kdTo */}
        {heightPx >= ROW_HEIGHT * 4 && (
          <Typography variant="caption" sx={{
            fontSize: '0.6rem', color: '#000', lineHeight: 1.2,
            whiteSpace: 'nowrap', overflow: 'hidden',
            textOverflow: 'ellipsis', width: '100%',
          }}>
            {task.kdTo}
          </Typography>
        )}
      </Box>
    </Box>
  );
});
TaskBar.displayName = "TaskBar";

// ─── DayRow ───────────────────────────────────────────────────────────────────
interface DayRowProps {
  date: Date;
  dayIndex: number;
  totalDays: number;
  groups: TimelineGroup[];
  selectedGroup: string | null;
  tasks: TimelineItem[];
  getDayAbbreviation: (d: Date) => string;
  formatTime: (d: Date) => string;
  formatDayDate: (d: Date) => string;
  isToday: (d: Date) => boolean;
  getGangAValue: (i: number) => string;
  onTaskDoubleClick: (e: React.MouseEvent, task: TimelineItem) => void;
}

const DayRow = memo(({
  date, dayIndex, totalDays, groups, selectedGroup, tasks,
  getDayAbbreviation, formatTime, formatDayDate, isToday,
  getGangAValue, onTaskDoubleClick,
}: DayRowProps) => {
  const isTodayDate = isToday(date);
  const dayLabel    = formatDayDate(date);

  const visibleGroups = useMemo(
    () => groups.filter(g => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup]
  );

  const borderBottomStyle = dayIndex < totalDays - 1 ? '2px solid #777777' : '1px solid #f0f0f0';
  const afterBorderStyle  = dayIndex < totalDays - 1
    ? { content: '""', position: 'absolute', bottom: '-2px', left: 0, right: 0, height: '2px', backgroundColor: '#777777', zIndex: 2 }
    : {};

  return (
    <Box sx={{
      display: 'flex',
      height: `${ROW_HEIGHT_TOTAL}px`,
      minHeight: `${ROW_HEIGHT_TOTAL}px`,
      boxSizing: 'border-box',
      borderBottom: borderBottomStyle,
      backgroundColor: isTodayDate ? TODAY_BG : 'transparent',
      position: 'relative',
      '&::before': isTodayDate ? {
        content: '""', position: 'absolute', left: 0, top: 0, bottom: 0,
        width: '4px', backgroundColor: TODAY_COLOR, zIndex: 1,
      } : {},
    }}>

      {/* ── Kolom tanggal (kiri) ── */}
      <Box sx={{
        width: '30px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        p: 0.5,
        backgroundColor: dayIndex % 2 === 0 ? '#fafafa' : 'white',
        writingMode: 'vertical-rl', textOrientation: 'mixed',
        transform: 'rotate(180deg)',
        height: `${ROW_HEIGHT_TOTAL}px`,
        position: 'relative', boxSizing: 'border-box',
        // ✅ Ganti borderBottom dengan ::after agar sejajar
        '&::after': afterBorderStyle,
      }}>
        {isTodayDate && (
          <Box sx={{
            position: 'absolute', top: '4px', right: '4px',
            width: '8px', height: '8px',
            backgroundColor: TODAY_COLOR, borderRadius: '50%',
          }} />
        )}
        <Typography variant="caption" sx={{
          fontWeight: 'bold', fontSize: '0.75rem', lineHeight: 1.1,
          color: isTodayDate ? TODAY_COLOR : 'inherit',
        }}>
          {dayLabel}
        </Typography>
      </Box>

      {/* ── Kolom gang label ── */}
      <Box sx={{
        width: '80px', flexShrink: 0,
        borderRight: '2px solid #aaaaaa',
        position: 'relative', boxSizing: 'border-box',
        // ✅ Garis bawah via ::after agar menembus border-right
        '&::after': afterBorderStyle,
      }}>
        <Box sx={{ position: 'relative', height: `${ROW_HEIGHT_TOTAL}px`, boxSizing: 'border-box' }}>
          {/* Gang A — 3 segmen */}
          <Box sx={{ position: 'absolute', left: 0, width: '50%', height: '100%' }}>
            {Array.from({ length: 3 }, (_, i) => (
              <Box key={i} sx={{
                height: `${ROW_HEIGHT_TOTAL / 3}px`,
                boxSizing: 'border-box',
                backgroundColor: '#e0e0e0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Typography variant="caption" sx={{ fontWeight: 'bold', fontSize: '0.7rem' }}>
                  {getGangAValue(i)}
                </Typography>
              </Box>
            ))}
          </Box>
          {/* Gang B — MAX_ROWS segmen */}
          <Box sx={{ position: 'absolute', right: 0, width: '50%', height: '100%' }}>
            {Array.from({ length: MAX_ROWS }, (_, i) => (
              <Box key={i} sx={{
                height: `${ROW_HEIGHT}px`,
                boxSizing: 'border-box',
                borderBottom: i < MAX_ROWS - 1 ? '2px dashed #ddd' : 'none',
                backgroundColor: i % 2 === 0 ? '#fafafa' : 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Typography variant="caption" sx={{ fontWeight: 'bold', color: '#ccc', fontSize: '0.6rem' }}>
                  0
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* ── Area berth ── */}
      <Box sx={{ flex: 1, display: 'flex', borderRight: '2px solid #aaaaaa', overflow: 'hidden', position: 'relative' }}>
        {visibleGroups.map((group) => {
          const dayTasks        = tasks.filter(t => t.kdTo === group.id);
          const meterMarkings   = group.meterMarkings;
          const minMeter        = meterMarkings[0];
          const maxMeter        = meterMarkings[meterMarkings.length - 1];
          const totalMeterRange = maxMeter - minMeter;

          const layoutTasks = dayTasks.map(task => {
            const taskStart   = new Date(task.reqStartTs);
            const startHour   = taskStart.getHours() + taskStart.getMinutes() / 60;
            const startRow    = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
            const topPx       = startRow * ROW_HEIGHT;
            const maxRows     = MAX_ROWS - startRow;
            const clampedGang = Math.min(task.gangNumbers.length, maxRows);
            const heightPx    = clampedGang * ROW_HEIGHT;

            // ✅ Langsung dari meter tanpa buffer
            const leftPercent  = ((task.startMeter - minMeter) / totalMeterRange) * 100;
            const widthPercent = (task.vesselLength / totalMeterRange) * 100;

            return {
              task: { ...task, gangNumbers: task.gangNumbers.slice(0, clampedGang) },
              leftPercent, widthPercent, topPx, heightPx,
            };
          });

          return (
            <Box key={group.id} sx={{
              flex: 1, position: 'relative',
              borderRight: '1px solid #ddd',
              '&:last-child': { borderRight: 'none' },
              height: `${ROW_HEIGHT_TOTAL}px`,
              boxSizing: 'border-box',
              overflow: 'visible',
              // ✅ Garis bawah via ::after untuk kolom berth
              '&::after': afterBorderStyle,
            }}>
              {Array.from({ length: MAX_ROWS }, (_, i) => (
                <Box key={i} sx={{
                  height: `${ROW_HEIGHT}px`, boxSizing: 'border-box',
                  borderBottom: i < MAX_ROWS - 1 ? '2px dashed #ddd' : 'none',
                  backgroundColor: i % 2 === 0 ? '#fafafa' : 'white',
                }} />
              ))}
              {layoutTasks.map(({ task, leftPercent, widthPercent, topPx, heightPx }) => (
                <TaskBar
                  key={task.id}
                  task={task}
                  leftPercent={leftPercent}
                  widthPercent={widthPercent}
                  topPx={topPx}
                  heightPx={heightPx}
                  getDayAbbreviation={getDayAbbreviation}
                  formatTime={formatTime}
                  onDoubleClick={onTaskDoubleClick}
                />
              ))}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
},
(prev, next) =>
  prev.tasks         === next.tasks &&
  prev.groups        === next.groups &&
  prev.selectedGroup === next.selectedGroup &&
  prev.date.getTime() === next.date.getTime()
);
DayRow.displayName = "DayRow";

// ─── HeaderBerthBox ───────────────────────────────────────────────────────────
const HeaderBerthBox = memo(({ group }: { group: TimelineGroup }) => {
  const { t } = useTranslation("common");
  return (
  <Box sx={{
    flex: 1, borderRight: '1px solid #ddd', p: 0.5,
    display: 'flex', flexDirection: 'column',
    justifyContent: 'space-between', alignItems: 'center',
    '&:last-child': { borderRight: 'none' },
    position: 'relative',
  }}>
    <Typography variant="caption" sx={{ fontWeight: 'bold', fontSize: '0.7rem', mb: 0.5 }}>
      {t(group.title)}
    </Typography>

    <Box sx={{ position: 'relative', width: '100%', flex: 1, overflow: 'hidden' }}>
      {(group.meterMarkings || []).map((meter, idx) => {
        const minMeter   = group.meterMarkings[0];
        const maxMeter   = group.meterMarkings[group.meterMarkings.length - 1];
        const totalRange = maxMeter - minMeter;
        const leftPct    = ((meter - minMeter) / totalRange) * 100;
        const isFirst    = idx === 0;
        const isLast     = idx === group.meterMarkings.length - 1;
        const transform  = isFirst
          ? 'translateY(-50%)'
          : isLast
          ? 'translate(-100%, -50%)'
          : 'translate(-50%, -50%)';
        return (
          <Box key={idx} sx={{
            position: 'absolute', left: `${leftPct}%`, top: '50%',
            transform,
            display: 'flex', flexDirection: 'column',
            alignItems: isFirst ? 'flex-start' : isLast ? 'flex-end' : 'center',
            gap: 0.3,
          }}>
            <Typography variant="caption" sx={{
              fontWeight: 'bold', fontSize: '0.65rem',
              color: 'text.secondary', whiteSpace: 'nowrap',
            }}>
              {meter}
            </Typography>
            <Box sx={{ width: '4px', height: '4px', backgroundColor: 'text.secondary', borderRadius: '50%' }} />
          </Box>
        );
      })}
    </Box>
  </Box>
  );
});
HeaderBerthBox.displayName = "HeaderBerthBox";

// ─── STABLE EMPTY ARRAY ──────────────────────────────────────────────────────
const EMPTY_TASKS: TimelineItem[] = [];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
const GraphProfManageBerthTop: React.FC<GraphManageBerthProps> = ({ viewMode }) => {
  const { t } = useTranslation("common");
  const [tasks, setTasks]           = useState<TimelineItem[]>([]);
  const [groups, setGroups]         = useState<TimelineGroup[]>([]);
  const [selectedGroup]             = useState<string | null>(null);
  const [isLoading, setIsLoading]   = useState(true);
  const [dateRange, setDateRange]   = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState(-1);
  const [scrollTop, setScrollTop]   = useState(0);

  const [isPopUpOpen, setIsPopUpOpen]           = useState(false);
  const [selectedTaskData, setSelectedTaskData] = useState<TaskServiceData | null>(null);

  const timelineRef = useRef<HTMLDivElement>(null);

  const dockMeterData: { [key: string]: number[] } = {
    'Berth East #1':  [4, 35, 67, 99, 136, 168, 200, 237, 305],
    'Berth West #2':  [5, 40, 75, 110, 150, 185, 220, 260],
    'Berth North #3': [3, 30, 65, 100, 140, 175, 210, 250],
    'Berth South #4': [6, 45, 80, 120, 160, 195, 230, 270],
  };

  // ─── Virtual scroll ───────────────────────────────────────────────────────
  const visibleStart = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT_TOTAL) - OVERSCAN);
  const visibleEnd   = Math.min(
    dateRange.length,
    Math.ceil((scrollTop + window.innerHeight) / ROW_HEIGHT_TOTAL) + OVERSCAN
  );

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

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

  const generateDateRange = useCallback(() => {
    const year  = new Date().getFullYear();
    const dates: Date[] = [];
    const start = new Date(year - 1, 0, 1);
    const end   = new Date(year + 1, 11, 31);
    const today = new Date();
    let idx = -1;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const curr = new Date(d);
      dates.push(curr);
      if (curr.toDateString() === today.toDateString()) idx = dates.length - 1;
    }
    setDateRange(dates);
    setTodayIndex(idx);
  }, []);

  useEffect(() => {
    if (!isLoading && todayIndex !== -1 && timelineRef.current) {
      setTimeout(() => {
        const containerHeight = timelineRef.current!.clientHeight;
        timelineRef.current?.scrollTo({
          top: (todayIndex + 1) * ROW_HEIGHT_TOTAL - containerHeight + ROW_HEIGHT_TOTAL / 2,
          behavior: "smooth",
        });
      }, 100);
    }
  }, [isLoading, todayIndex]);

  // ─── Mock data ────────────────────────────────────────────────────────────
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

  // ─── Formatting helpers ───────────────────────────────────────────────────
  const formatDayDate = useCallback((date: Date): string => {
    const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }, []);

  const isToday            = useCallback((d: Date) => d.toDateString() === new Date().toDateString(), []);
  const getDayAbbreviation = useCallback((d: Date) => ['Su','Mo','Tu','We','Th','Fr','Sa'][d.getDay()], []);
  const getGangAValue      = useCallback((i: number) => (['06','12','18'][i] || ''), []);
  const formatTime         = useCallback((d: Date) =>
    d.toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }), []);

  // ─── Double click → popup ─────────────────────────────────────────────────
  const handleTaskDoubleClick = useCallback((e: React.MouseEvent, task: TimelineItem) => {
    e.stopPropagation();
    const serviceData: TaskServiceData = {
      serviceCode: task.serviceCode,
      serviceName: task.serviceName,
      direction:   task.direction ?? 'S',
      vesselType:  'Ship',
      etbDate: isoToDateStr(task.reqStartTs),
      etbTime: isoToTimeStr(task.reqStartTs),
      etdDate: isoToDateStr(task.reqEndTs),
      etdTime: isoToTimeStr(task.reqEndTs),
      section: task.kdTo,
    };
    setSelectedTaskData(serviceData);
    setIsPopUpOpen(true);
  }, []);

  const handleClosePopUp = useCallback(() => setIsPopUpOpen(false), []);

  const visibleGroups = useMemo(
    () => groups.filter(g => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup]
  );

  if (isLoading) return <Loading showLoading={true} />;

  return (
    <Box sx={{ height: '100%', display: 'flex', overflow: 'hidden', maxHeight: "calc(100vh - 160px)" }}>

      {/* ── Timeline Paper ── */}
      <Paper sx={{
        flex: 1,
        display: 'flex', flexDirection: 'column',
        minHeight: 0, overflow: 'hidden', mr: 2, 
      }}>

        {/* ── Header ── */}
        <Box sx={{
          display: 'flex',
          backgroundColor: '#f5f5f5',
          borderBottom: '2px solid #aaaaaa',
          fontWeight: 'bold',
          height: '80px',
          flexShrink: 0,
          mr: '8px',
        }}>
          {/* Header — Date spacer */}
          <Box sx={{ width: '30px', flexShrink: 0, boxSizing: 'border-box' }} />

          {/* Header — Gang header */}
          <Box sx={{
            width: '80px', flexShrink: 0,
            borderRight: '2px solid #aaaaaa',
            borderLeft: '2px solid #aaaaaa',
            display: 'flex', flexDirection: 'column',
            boxSizing: 'border-box',
          }}>            
            <Box sx={{
              borderBottom: '2px solid #aaaaaa', p: 1, flex: 1,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {t("Gangs")}
            </Box>

            <Box sx={{ display: 'flex', flex: 1 }}>
              <Box sx={{
                flex: 1, p: 0.5,
                borderRight: '2px solid #aaaaaa',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {t("Hrs")}
              </Box>
              <Box sx={{ flex: 1, p: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {t("B")}
              </Box>
            </Box>
          </Box>

          {/* Header — Berth meter labels */}
          <Box sx={{ flex: 1, display: 'flex', borderRight: '2px solid #aaaaaa' }}>
            {visibleGroups.map(group => (
              <HeaderBerthBox key={group.id} group={group} />
            ))}
          </Box>

          {/* Header — scroll spacer */}
          <Box sx={{ flexShrink: 0, boxSizing: 'border-box' }} />
        </Box>

        {/* ── Scrollable area ── */}
        <Box
          ref={timelineRef}
          onScroll={handleScroll}
          sx={{
            flex: 1, overflow: 'auto', minHeight: 0,
            maxHeight: 'calc(100vh - 240px)',
            position: 'relative',
            '&::-webkit-scrollbar': { width: '8px' },
            '&::-webkit-scrollbar-track': { background: '#f1f1f1' },
            '&::-webkit-scrollbar-thumb': { background: '#c1c1c1', borderRadius: '4px' },
            '&::-webkit-scrollbar-thumb:hover': { background: '#a8a8a8' },
          }}
        >
          {/* Spacer atas */}
          <Box sx={{ height: visibleStart * ROW_HEIGHT_TOTAL }} />

          {dateRange.slice(visibleStart, visibleEnd).map((date, i) => (
            <DayRow
              key={visibleStart + i}
              date={date}
              dayIndex={visibleStart + i}
              totalDays={dateRange.length}
              groups={groups}
              selectedGroup={selectedGroup}
              tasks={tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS}
              getDayAbbreviation={getDayAbbreviation}
              formatTime={formatTime}
              formatDayDate={formatDayDate}
              isToday={isToday}
              getGangAValue={getGangAValue}
              onTaskDoubleClick={handleTaskDoubleClick}
            />
          ))}

          {/* Spacer bawah */}
          <Box sx={{ height: (dateRange.length - visibleEnd) * ROW_HEIGHT_TOTAL }} />
        </Box>
      </Paper>

      {/* ── Instance Panel (kanan) ── */}
      <Paper sx={{
        width: '180px',
        maxHeight: 'calc(100vh - 130px)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden', flexShrink: 0, boxShadow: 3,
      }}>
        {/* Header Instance */}
        <Box sx={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backgroundColor: TODAY_COLOR,
          borderBottom: '2px solid #aaaaaa',
          p: 1.2, flexShrink: 0,
        }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', fontSize: '1rem', color: 'primary.contrastText' }}>
            {t("Instance")}
          </Typography>
        </Box>

        {/* Body Instance */}
        <Box sx={{
          flex: 1, overflowY: 'auto', overflowX: 'hidden', p: 1.5,
          backgroundColor: '#f9f9f9',
          display: 'flex', flexDirection: 'column', gap: 2,
          '&::-webkit-scrollbar': { width: '8px' },
          '&::-webkit-scrollbar-track': { background: '#f1f1f1' },
          '&::-webkit-scrollbar-thumb': { background: '#c1c1c1', borderRadius: '4px' },
          '&::-webkit-scrollbar-thumb:hover': { background: '#a8a8a8' },
          scrollbarWidth: 'thin', scrollbarColor: '#c1c1c1 #f1f1f1',
        }}>
          {(() => {
            // Group tasks per minggu
            const groupedByWeek: { [weekKey: string]: TimelineItem[] } = {};
            tasks.forEach(task => {
              const start = new Date(task.reqStartTs);
              const year = start.getFullYear();
              const month = start.getMonth();
              const date = start.getDate();
              let weekStartDate = new Date(year, month, date - (start.getDay() || 7) + 1);
              if (weekStartDate.getDate() > date) weekStartDate.setDate(1);
              const weekEndDate = new Date(weekStartDate);
              weekEndDate.setDate(weekStartDate.getDate() + 6);
              const weekKey = `${weekStartDate.getDate().toString().padStart(2,'0')}-${weekEndDate.getDate().toString().padStart(2,'0')} ${start.toLocaleString('id-ID', { month: 'short' })}`;
              if (!groupedByWeek[weekKey]) groupedByWeek[weekKey] = [];
              groupedByWeek[weekKey].push(task);
            });

            const sortedWeeks = Object.keys(groupedByWeek).sort((a, b) => {
              const dateA = new Date(2026, 1, parseInt(a.split('-')[0]));
              const dateB = new Date(2026, 1, parseInt(b.split('-')[0]));
              return dateA.getTime() - dateB.getTime();
            });

            return sortedWeeks.map(weekKey => (
              <Box key={weekKey} sx={{
                border: '1px solid', borderColor: TODAY_COLOR,
                borderRadius: 1, overflow: 'hidden',
                backgroundColor: 'white',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)', flexShrink: 0,
              }}>
                {/* Header minggu */}
                <Box sx={{
                  backgroundColor: TODAY_COLOR, color: 'primary.contrastText',
                  p: 1, textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem',
                }}>
                  {weekKey}
                </Box>

                {/* Daftar task dalam minggu */}
                <Box sx={{ p: 1, display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                  {groupedByWeek[weekKey]
                    .sort((a, b) => new Date(a.reqStartTs).getTime() - new Date(b.reqStartTs).getTime())
                    .map(task => {
                      const start    = new Date(task.reqStartTs);
                      const dayShort = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'][start.getDay()];
                      const timeStr  = start.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit', hour12: false });
                      return (
                        <Box key={task.id} sx={{
                          display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
                          py: 0.4,
                          borderBottom: '1px dashed #eee',
                          '&:last-child': { borderBottom: 'none' },
                        }}>
                          <Typography variant="caption" sx={{
                            fontWeight: 'bold', color: '#1a1a1a',
                            maxWidth: '140px', overflow: 'hidden',
                            textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8rem',
                          }}>
                            {task.serviceName}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#555', fontSize: '0.7rem', fontStyle: 'italic' }}>
                            {task.serviceCode}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#333', fontSize: '0.75rem' }}>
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

      {/* ── Popup ── */}
      <AddShipPopUpPage
        open={isPopUpOpen}
        onClose={handleClosePopUp}
        taskData={selectedTaskData}
      />
    </Box>
  );
};

export default GraphProfManageBerthTop;