// GraphProforma.tsx
import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Paper,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import dayjs, { Dayjs } from "dayjs";
import weekOfYear from 'dayjs/plugin/weekOfYear';
dayjs.extend(weekOfYear);

interface TimelineItem {
  id: string;
  vesName: string;
  kdTo: string;
  reqStartTs: string;
  reqEndTs: string;
  status: string;
  portCode: string;
}

interface TimelineGroup {
  id: string;
  title: string;
  vesselCount: number;
  meterMarkings: number[];
}

const getStatusColor = (status: string): string => {
  const colors: { [key: string]: string } = {
    'Not Planned': '#757575',
    'Deployed': '#8D5524',
    'Planning': '#F57C00',
    'Planned': '#1976D2',
    'Realized': '#388E3C'
  };
  return colors[status] || '#757575';
};

const TimelineRow = React.memo(({
  date,
  dayIndex,
  groups,
  selectedGroup,
  tasks,
  formatDayDate,
  isToday,
  isSelectedDate
}: {
  date: Date;
  dayIndex: number;
  groups: TimelineGroup[];
  selectedGroup: string | null;
  tasks: TimelineItem[];
  formatDayDate: (date: Date) => string;
  isToday: (date: Date) => boolean;
  isSelectedDate: (date: Date) => boolean;
}) => {
  const dayLabel = formatDayDate(date);
  const isTodayDate = isToday(date);
  const isSelected = isSelectedDate(date);

  const getGangAValue = (hourIndex: number): string => {
    const hours = ['06', '12', '18'];
    return hours[hourIndex] || '';
  };

  const getGangBValue = (): string => '0';

  const todayTasks = useMemo(() => {
    const currentDay = date.toDateString();
    return tasks.filter(task => new Date(task.reqStartTs).toDateString() === currentDay);
  }, [tasks, date]);

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '160px',
        borderBottom: dayIndex < 729 ? '2px solid #777777' : '1px solid #f0f0f0',
        backgroundColor: isSelected ? '#fff3e0' : isTodayDate ? '#e3f2fd' : 'transparent',
        position: 'relative',
        '&::before': isTodayDate ? {
          content: '""',
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: '4px',
          backgroundColor: 'primary.main',
          zIndex: 1
        } : {},
        '&::after': isSelected ? {
          content: '""',
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: '4px',
          backgroundColor: 'warning.main',
          zIndex: 1
        } : {}
      }}
    >
      {/* Gangs */}
      <Box sx={{ width: '80px', borderRight: '2px solid #aaaaaa', position: 'relative' }}>
        <Box sx={{ position: 'relative', height: '160px' }}>
          <Box sx={{ position: 'absolute', left: 0, width: '50%', height: '100%' }}>
            {Array.from({ length: 3 }, (_, i) => (
              <Box
                key={i}
                sx={{
                  height: '53.33px',
                  backgroundColor: '#e0e0e0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 'bold', fontSize: '0.7rem' }}>
                  {getGangAValue(i)}
                </Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ position: 'absolute', right: 0, width: '50%', height: '100%' }}>
            {Array.from({ length: 5 }, (_, i) => (
              <Box
                key={i}
                sx={{
                  height: '32px',
                  borderBottom: i < 4 ? (i === 4 ? '2px solid #777777' : '2px dashed #dddddd') : 'none',
                  backgroundColor: i % 2 === 0 ? '#fafafa' : 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 'bold', color: '#333', fontSize: '0.7rem' }}>
                  {getGangBValue()}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* Timeline per Dermaga */}
      <Box sx={{ flex: 1, display: 'flex', borderRight: '2px solid #aaaaaa' }}>
        {groups
          .filter(g => !selectedGroup || g.id === selectedGroup)
          .map(group => (
            <Box
              key={group.id}
              sx={{
                flex: 1,
                position: 'relative',
                borderRight: '1px solid #dddddd',
                '&:last-child': { borderRight: 'none' }
              }}
            >
              {Array.from({ length: 5 }, (_, subIndex) => {
                const hourBlock = subIndex * 5;
                return (
                  <Box
                    key={subIndex}
                    sx={{
                      height: '32px',
                      borderBottom: subIndex < 4 ? (subIndex === 4 ? '2px solid #777777' : '2px dashed #dddddd') : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      backgroundColor: subIndex % 2 === 0 ? '#fafafa' : 'white'
                    }}
                  >
                    {todayTasks
                      .filter(t => {
                        const h = new Date(t.reqStartTs).getHours();
                        return t.kdTo === group.id && h >= hourBlock && h < hourBlock + 5;
                      })
                      .map(task => (
                        <Box
                          key={task.id}
                          sx={{
                            position: 'absolute',
                            left: '10%',
                            width: '80%',
                            height: '22px',
                            backgroundColor: getStatusColor(task.status),
                            borderRadius: '2px',
                            p: 0.3,
                            color: 'white',
                            cursor: 'pointer',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            '&:hover': {
                              opacity: 0.9,
                              transform: 'scale(1.02)',
                              transition: 'all 0.2s',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                            }
                          }}
                        >
                          <Typography variant="caption" sx={{ fontWeight: 'bold', fontSize: '0.45rem' }}>
                            {task.vesName}
                          </Typography>
                        </Box>
                      ))}

                    {/* DIHAPUS: Placeholder "-" */}
                    {/* {todayTasks.filter(...).length === 0 && (
                      <Typography variant="caption" sx={{ color: '#ccc', fontStyle: 'italic', fontSize: '0.5rem' }}>
                        -
                      </Typography>
                    )} */}
                  </Box>
                );
              })}
            </Box>
          ))}
      </Box>

      {/* Day Label */}
      <Box sx={{
        width: '30px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 0.5,
        textAlign: 'center',
        fontWeight: 'bold',
        backgroundColor: dayIndex % 2 === 0 ? '#fafafa' : 'white',
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        transform: 'rotate(180deg)',
        height: '160px',
        position: 'relative'
      }}>
        {isTodayDate && (
          <Box sx={{
            position: 'absolute',
            top: '4px',
            right: '4px',
            width: '8px',
            height: '8px',
            backgroundColor: 'primary.main',
            borderRadius: '50%'
          }} />
        )}
        {isSelected && !isTodayDate && (
          <Box sx={{
            position: 'absolute',
            top: '4px',
            right: '4px',
            width: '8px',
            height: '8px',
            backgroundColor: 'warning.main',
            borderRadius: '50%'
          }} />
        )}
        <Typography
          variant="caption"
          sx={{
            fontWeight: 'bold',
            fontSize: '0.75rem',
            lineHeight: 1.1,
            color: isSelected ? 'warning.main' : isTodayDate ? 'primary.main' : 'inherit'
          }}
        >
          {dayLabel}
        </Typography>
      </Box>
    </Box>
  );
});

interface GraphProformaProps {
  selectedDate: Dayjs;
  timeFilter: 'week' | 'month' | 'year';
}

const GraphProforma: React.FC<GraphProformaProps> = ({ selectedDate, timeFilter }) => {
  const { t } = useTranslation("common");
  const [tasks, setTasks] = useState<TimelineItem[]>([]);
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [dateRange, setDateRange] = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState(-1);
  const [selectedDateIndex, setSelectedDateIndex] = useState(-1);
  const timelineRef = useRef<HTMLDivElement>(null);

  const dockMeterData: { [key: string]: number[] } = {
    'Dermaga A': [4, 35, 67, 99, 136, 168, 200, 237],
    'Dermaga B': [5, 40, 75, 110, 150, 185, 220, 260],
    'Dermaga C': [3, 30, 65, 100, 140, 175, 210, 250],
    'Dermaga D': [6, 45, 80, 120, 160, 195, 230, 270]
  };

  const generateDateRange = useCallback((baseDate: Dayjs, filter: 'week' | 'month' | 'year') => {
    let startDate: Dayjs, endDate: Dayjs;
    if (filter === 'week') {
      startDate = baseDate.startOf('week');
      endDate = baseDate.endOf('week');
    } else if (filter === 'month') {
      startDate = baseDate.startOf('month');
      endDate = baseDate.endOf('month');
    } else {
      startDate = baseDate.startOf('year');
      endDate = baseDate.endOf('year');
    }

    const dates: Date[] = [];
    let todayIdx = -1, selectedIdx = -1;
    for (let d = startDate; d.isBefore(endDate) || d.isSame(endDate, 'day'); d = d.add(1, 'day')) {
      const date = d.toDate();
      dates.push(date);
      if (date.toDateString() === new Date().toDateString()) todayIdx = dates.length - 1;
      if (d.isSame(selectedDate, 'day')) selectedIdx = dates.length - 1;
    }
    setDateRange(dates);
    setTodayIndex(todayIdx);
    setSelectedDateIndex(selectedIdx);
  }, [selectedDate]);

  useEffect(() => {
    generateDateRange(selectedDate, timeFilter);
  }, [selectedDate, timeFilter, generateDateRange]);

  useEffect(() => {
    if (!isLoading && timelineRef.current && (selectedDateIndex !== -1 || todayIndex !== -1)) {
      setTimeout(() => {
        const rowHeight = 161.9;
        const scrollTo = selectedDateIndex !== -1 ? selectedDateIndex * rowHeight : todayIndex * rowHeight;
        timelineRef.current?.scrollTo({ top: scrollTo, behavior: 'smooth' });
      }, 100);
    }
  }, [isLoading, selectedDateIndex, todayIndex]);

  useEffect(() => {
    const mockTasks: TimelineItem[] = [
      { id: '1', vesName: 'MV Ocean Star', kdTo: 'Dermaga A', reqStartTs: selectedDate.set('hour', 8).toISOString(), reqEndTs: selectedDate.set('hour', 12).toISOString(), status: 'Planned', portCode: 'PORT001' },
      { id: '2', vesName: 'MV Sea Breeze', kdTo: 'Dermaga B', reqStartTs: selectedDate.set('hour', 10).toISOString(), reqEndTs: selectedDate.set('hour', 14).toISOString(), status: 'Deployed', portCode: 'PORT002' },
      { id: '3', vesName: 'MV Blue Wave', kdTo: 'Dermaga A', reqStartTs: selectedDate.set('hour', 14).toISOString(), reqEndTs: selectedDate.set('hour', 18).toISOString(), status: 'Not Planned', portCode: 'PORT003' },
      { id: '4', vesName: 'MV Golden Fish', kdTo: 'Dermaga C', reqStartTs: selectedDate.set('hour', 9).toISOString(), reqEndTs: selectedDate.set('hour', 13).toISOString(), status: 'Realized', portCode: 'PORT004' },
      { id: '5', vesName: 'MV Red Coral', kdTo: 'Dermaga B', reqStartTs: selectedDate.set('hour', 15).toISOString(), reqEndTs: selectedDate.set('hour', 19).toISOString(), status: 'Planning', portCode: 'PORT005' }
    ];

    const counts = mockTasks.reduce((acc, t) => { acc[t.kdTo] = (acc[t.kdTo] || 0) + 1; return acc; }, {} as Record<string, number>);
    const docks = [...new Set([...Object.keys(dockMeterData), ...mockTasks.map(t => t.kdTo)])];

    const mockGroups: TimelineGroup[] = docks.map(d => ({
      id: d,
      title: d,
      vesselCount: counts[d] || 0,
      meterMarkings: dockMeterData[d] || [0, 50, 100, 150, 200]
    }));

    setTasks(mockTasks);
    setGroups(mockGroups);
    setIsLoading(false);
  }, [selectedDate]);

  const filteredTasks = useMemo(() =>
    selectedGroup ? tasks.filter(t => t.kdTo === selectedGroup) : tasks,
    [tasks, selectedGroup]
  );

  const formatDayDate = useCallback((date: Date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }, []);

  const isToday = useCallback((date: Date) => date.toDateString() === new Date().toDateString(), []);
  const isSelectedDate = useCallback((date: Date) => selectedDate.isSame(date, 'day'), [selectedDate]);

  if (isLoading) return <Box p={3}>{t("Loading...")}</Box>;

  return (
    <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Scrollable Timeline */}
      <Box
        ref={timelineRef}
        sx={{
          flex: 1,
          overflow: 'auto',
          maxHeight: 'calc(100vh - 250px)',
          '&::-webkit-scrollbar': { width: '8px' },
          '&::-webkit-scrollbar-track': { background: '#f1f1f1' },
          '&::-webkit-scrollbar-thumb': { background: '#c1c1c1', borderRadius: '4px' },
          '&::-webkit-scrollbar-thumb:hover': { background: '#a8a8a8' }
        }}
      >
        {dateRange.map((date, i) => (
          <TimelineRow
            key={i}
            date={date}
            dayIndex={i}
            groups={groups}
            selectedGroup={selectedGroup}
            tasks={filteredTasks}
            formatDayDate={formatDayDate}
            isToday={isToday}
            isSelectedDate={isSelectedDate}
          />
        ))}
      </Box>

      {/* Fixed Header */}
      <Box sx={{
        display: 'flex',
        backgroundColor: '#f5f5f5',
        borderTop: '2px solid #aaaaaa',
        height: '80px',
        flexShrink: 0,
        mr: '8px'
      }}>
        <Box sx={{ width: '80px', borderRight: '2px solid #aaaaaa', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ display: 'flex', flex: 1 }}>
            <Box sx={{ flex: 1, borderRight: '2px solid #aaaaaa', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 0.5 }}>{t("Hrs")}</Box>
            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 0.5 }}>B</Box>
          </Box>
          <Box sx={{ borderTop: '2px solid #aaaaaa', p: 1, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t("Gangs")}</Box>
        </Box>

        <Box sx={{ flex: 1, display: 'flex', borderRight: '2px solid #aaaaaa' }}>
          {groups
            .filter(g => !selectedGroup || g.id === selectedGroup)
            .map(group => (
              <Box
                key={group.id}
                sx={{
                  flex: 1,
                  borderRight: '1px solid #dddddd',
                  p: 0.5,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  '&:last-child': { borderRight: 'none' }
                }}
              >
                <Box sx={{ display: 'flex', width: '100%', flex: 1, justifyContent: 'space-between', alignItems: 'center', px: 2 }}>
                  {(group.meterMarkings || []).map((meter, index) => (
                    <Box 
                      key={index}
                      sx={{ 
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 0.3
                      }}
                    >
                      <Box sx={{ 
                        width: '4px', 
                        height: '4px', 
                        backgroundColor: 'text.secondary',
                        borderRadius: '50%'
                      }} />
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          fontWeight: 'bold', 
                          fontSize: '0.65rem', 
                          color: 'text.secondary',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {meter}
                      </Typography>
                    </Box>
                  ))}
                </Box>
                <Typography variant="caption" sx={{ fontWeight: 'bold', fontSize: '0.7rem', mb: 0.5 }}>
                  {group.title}
                </Typography>
              </Box>
            ))}
        </Box>

        <Box sx={{ width: '30px' }} />
      </Box>
    </Paper>
  );
};

export default GraphProforma;