import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Box, Typography } from "@mui/material";
import { Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";
import datadummy from "../../../datadummy.json"

// ─── Types ────────────────────────────────────────────────────────────────────
export interface TimelineItem {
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
  barPosition: "top" | "bottom";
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

export interface TimelineGroup {
  id: string;
  title: string;
  vesselCount: number;
  meterMarkings: number[];
}

// ─── Layout constants (selaras GraphProfManageBerth) ─────────────────────────
const ROW_HEIGHT       = 36;
const HOURS_PER_ROW    = 6;
const MAX_ROWS         = 4;
const ROW_HEIGHT_TOTAL = ROW_HEIGHT * MAX_ROWS;
const OVERSCAN         = 3;
const EMPTY_TASKS: TimelineItem[] = [];

// ─── Today color ──────────────────────────────────────────────────────────────
const TODAY_COLOR = "#6C3FC5";
const TODAY_BG    = "#EDE7F6";

function getDayAbbr(date: Date) {
  return ["Su","Mo","Tu","We","Th","Fr","Sa"][date.getDay()];
}

function formatDayDate(date: Date) {
  const days   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function isToday(date: Date) { return date.toDateString() === new Date().toDateString(); }

// ─── TaskBar (selaras GraphProfManageBerth, tanpa buffer/strip warna) ─────────
const TaskBar = React.memo(({
  task, leftPercent, widthPercent, topPx, heightPx,
}: {
  task: TimelineItem; leftPercent: number; widthPercent: number;
  topPx: number; heightPx: number;
}) => {
  const tStart = new Date(task.reqStartTs);
  const tEnd   = new Date(task.reqEndTs);

  return (
    <Box
      title={`${task.vesName}\n${task.portCode}\n${task.vesselLength}m`}
      sx={{
        position: "absolute",
        left: `${leftPercent}%`,
        width: `${widthPercent}%`,
        top: `${topPx}px`,
        height: `${heightPx}px`,
        zIndex: 10,
        backgroundColor: "#eee",
        border: "1px solid #CCCCCC",
        borderRadius: "2px",
        overflow: "hidden",
        cursor: "pointer",
        boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
        display: "flex",
        flexDirection: task.barPosition === "top" ? "row" : "row-reverse",
        "&:hover": {
          boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
          border: `1px solid ${TODAY_COLOR}`,
        },
      }}
    >
      <Box sx={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: 0.2,
        minWidth: 0,
        justifyContent: "flex-start",
        alignItems: "flex-start",
        padding: "4px 6px",
        overflow: "hidden",
      }}>
        {/* Vessel Name */}
        <Typography variant="caption" sx={{
          fontWeight: "bold", fontSize: "0.7rem", lineHeight: 1.2,
          color: "#000", whiteSpace: "nowrap", overflow: "hidden",
          textOverflow: "ellipsis", width: "100%",
        }}>
          {task.vesName}
        </Typography>

        {/* Port Code */}
        <Typography variant="caption" sx={{
          fontSize: "0.6rem", color: "#444", lineHeight: 1.2,
          whiteSpace: "nowrap", overflow: "hidden",
          textOverflow: "ellipsis", width: "100%", fontStyle: "italic",
        }}>
          {task.portCode}
        </Typography>

        {/* Waktu mulai */}
        {heightPx >= ROW_HEIGHT * 2 && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
            <Typography variant="caption" sx={{ fontSize: "0.6rem", fontWeight: 400, color: "#000", lineHeight: 1.2 }}>
              {getDayAbbr(tStart)} {tStart.getHours().toString().padStart(2, "0")}:{tStart.getMinutes().toString().padStart(2, "0")}
            </Typography>
          </Box>
        )}

        {/* Waktu selesai */}
        {heightPx >= ROW_HEIGHT * 3 && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
            <Typography variant="caption" sx={{ fontSize: "0.6rem", fontWeight: 400, color: "#000", lineHeight: 1.2 }}>
              {getDayAbbr(tEnd)} {tEnd.getHours().toString().padStart(2, "0")}:{tEnd.getMinutes().toString().padStart(2, "0")}
            </Typography>
          </Box>
        )}

        {/* kdTo */}
        {heightPx >= ROW_HEIGHT * 4 && (
          <Typography variant="caption" sx={{
            fontSize: "0.6rem", color: "#000", lineHeight: 1.2,
            whiteSpace: "nowrap", overflow: "hidden",
            textOverflow: "ellipsis", width: "100%",
          }}>
            {task.kdTo}
          </Typography>
        )}
      </Box>
    </Box>
  );
});
TaskBar.displayName = "TaskBar";

// ─── DayRow (selaras GraphProfManageBerth: date col + gang col + berth area) ──
const DayRow = React.memo(({
  date, dayIndex, totalDays, groups, selectedGroup, tasks,
  getGangAValue,
}: {
  date: Date; dayIndex: number; totalDays: number;
  groups: TimelineGroup[]; selectedGroup: string | null; tasks: TimelineItem[];
  getGangAValue: (i: number) => string;
}) => {
  const isTodayDate  = isToday(date);
  const dayLabel     = formatDayDate(date);
  const borderBottom = dayIndex < totalDays - 1 ? "2px solid #777777" : "1px solid #f0f0f0";
  const afterBorder  = dayIndex < totalDays - 1
    ? { content: '""', position: "absolute", bottom: "-2px", left: 0, right: 0, height: "2px", backgroundColor: "#777777", zIndex: 2 }
    : {};

  const visibleGroups = useMemo(
    () => groups.filter(g => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup],
  );

  return (
    <Box sx={{
      display: "flex",
      height: `${ROW_HEIGHT_TOTAL}px`,
      minHeight: `${ROW_HEIGHT_TOTAL}px`,
      boxSizing: "border-box",
      borderBottom,
      backgroundColor: isTodayDate ? TODAY_BG : "transparent",
      position: "relative",
      "&::before": isTodayDate ? {
        content: '""', position: "absolute", left: 0, top: 0, bottom: 0,
        width: "4px", backgroundColor: TODAY_COLOR, zIndex: 1,
      } : {},
    }}>

      {/* ── Kolom tanggal (30px) — selaras GraphProfManageBerth ── */}
      <Box sx={{
        width: "30px", flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        backgroundColor: dayIndex % 2 === 0 ? "#fafafa" : "white",
        writingMode: "vertical-rl", textOrientation: "mixed",
        transform: "rotate(180deg)",
        height: `${ROW_HEIGHT_TOTAL}px`,
        position: "relative", boxSizing: "border-box",
        "&::after": afterBorder,
      }}>
        {isTodayDate && (
          <Box sx={{
            position: "absolute", top: "4px", right: "4px",
            width: "8px", height: "8px",
            backgroundColor: TODAY_COLOR, borderRadius: "50%",
          }} />
        )}
        <Typography variant="caption" sx={{
          fontWeight: "bold", fontSize: "0.75rem", lineHeight: 1.1,
          color: isTodayDate ? TODAY_COLOR : "inherit",
        }}>
          {dayLabel}
        </Typography>
      </Box>

      {/* ── Kolom gang label (40px) — hanya Gang A (Hrs) ── */}
      <Box sx={{
        width: "40px", flexShrink: 0,
        borderRight: "2px solid #aaaaaa",
        position: "relative", boxSizing: "border-box",
        "&::after": afterBorder,
      }}>
        <Box sx={{ position: "relative", height: `${ROW_HEIGHT_TOTAL}px`, boxSizing: "border-box" }}>
          {/* Gang A — 3 segmen (06 / 12 / 18), full width */}
          {Array.from({ length: 3 }, (_, i) => (
            <Box key={i} sx={{
              height: `${ROW_HEIGHT_TOTAL / 3}px`,
              boxSizing: "border-box",
              backgroundColor: "#e0e0e0",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.7rem" }}>
                {getGangAValue(i)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* ── Area berth ── */}
      <Box sx={{ flex: 1, display: "flex", borderRight: "2px solid #aaaaaa", overflow: "hidden", position: "relative" }}>
        {visibleGroups.map((group) => {
          const dayTasks = tasks.filter(t => t.kdTo === group.id);
          const minM     = group.meterMarkings[0];
          const maxM     = group.meterMarkings[group.meterMarkings.length - 1];
          const range    = maxM - minM;

          const layout = dayTasks.map(t => {
            const s            = new Date(t.reqStartTs);
            const startHour    = s.getHours() + s.getMinutes() / 60;
            const startRow     = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
            const topPx        = startRow * ROW_HEIGHT;
            const clampedGangs = Math.min(t.gangNumbers.length, MAX_ROWS - startRow);
            const heightPx     = clampedGangs * ROW_HEIGHT;
            // Posisi langsung dari meter tanpa buffer (selaras GraphProfManageBerth)
            const leftPercent  = ((t.startMeter - minM) / range) * 100;
            const widthPercent = (t.vesselLength / range) * 100;
            return {
              task: { ...t, gangNumbers: t.gangNumbers.slice(0, clampedGangs) },
              leftPercent, widthPercent, topPx, heightPx,
            };
          });

          return (
            <Box key={group.id} sx={{
              flex: 1, position: "relative",
              borderRight: "1px solid #dddddd",
              "&:last-child": { borderRight: "none" },
              overflow: "visible",
              height: `${ROW_HEIGHT_TOTAL}px`,
              boxSizing: "border-box",
              "&::after": afterBorder,
            }}>
              {Array.from({ length: MAX_ROWS }, (_, i) => (
                <Box key={i} sx={{
                  height: `${ROW_HEIGHT}px`,
                  borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
                  backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
                }} />
              ))}
              {layout.map(({ task, leftPercent, widthPercent, topPx, heightPx }) => (
                <TaskBar
                  key={task.id}
                  task={task}
                  leftPercent={leftPercent}
                  widthPercent={widthPercent}
                  topPx={topPx}
                  heightPx={heightPx}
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
  prev.tasks            === next.tasks &&
  prev.groups           === next.groups &&
  prev.selectedGroup    === next.selectedGroup &&
  prev.date.getTime()   === next.date.getTime()
);
DayRow.displayName = "DayRow";

// ─── FooterBerthBox (selaras GraphProfManageBerth) ────────────────────────────
const FooterBerthBox = React.memo(({ group }: { group: TimelineGroup }) => (
  <Box sx={{
    flex: 1, borderRight: "1px solid #ddd", p: 0.5,
    display: "flex", flexDirection: "column",
    justifyContent: "space-between", alignItems: "center",
    "&:last-child": { borderRight: "none" },
    position: "relative",
  }}>
    <Box sx={{ position: "relative", width: "100%", flex: 1, overflow: "hidden" }}>
      {group.meterMarkings.map((m, idx) => {
        const min = group.meterMarkings[0];
        const max = group.meterMarkings[group.meterMarkings.length - 1];
        const pct = ((m - min) / (max - min)) * 100;
        const isF = idx === 0;
        const isL = idx === group.meterMarkings.length - 1;
        return (
          <Box key={idx} sx={{
            position: "absolute", left: `${pct}%`, top: "50%",
            transform: isF ? "translateY(-50%)" : isL ? "translate(-100%,-50%)" : "translate(-50%,-50%)",
            display: "flex", flexDirection: "column",
            alignItems: isF ? "flex-start" : isL ? "flex-end" : "center",
            gap: 0.3,
          }}>
            <Box sx={{ width: "4px", height: "4px", backgroundColor: "text.secondary", borderRadius: "50%" }} />
            <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.65rem", color: "text.secondary", whiteSpace: "nowrap" }}>
              {m}
            </Typography>
          </Box>
        );
      })}
    </Box>
    <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.7rem", mb: 0.5 }}>
      {group.title}
    </Typography>
  </Box>
));
FooterBerthBox.displayName = "FooterBerthBox";

// ─── Props ────────────────────────────────────────────────────────────────────
export interface GraphProfManagerProps {
  timeFilter: "week" | "month" | "year";
  rangeStart: Dayjs;
  rangeEnd: Dayjs;
  selectedDate: Dayjs;
}

// ─── GraphProfManager ─────────────────────────────────────────────────────────
const GraphProfManager: React.FC<GraphProfManagerProps> = ({
  timeFilter, rangeStart, rangeEnd, selectedDate,
}) => {
  const { t } = useTranslation("common");
  const [tasks,      setTasks]      = useState<TimelineItem[]>([]);
  const [groups,     setGroups]     = useState<TimelineGroup[]>([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [dateRange,  setDateRange]  = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState(-1);
  const [scrollTop,  setScrollTop]  = useState(0);

  const timelineRef = useRef<HTMLDivElement>(null);

  const dockMeterData: Record<string, number[]> = {
    "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
    "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
    "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
    "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
  };

  // ── Helper: nilai label Gang A (selaras GraphProfManageBerth) ───────────────
  const getGangAValue = useCallback((i: number) => (["06", "12", "18"][i] || ""), []);

  // ── Virtual scroll ──────────────────────────────────────────────────────────
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  // ── tasksByDate map ──────────────────────────────────────────────────────────
  const tasksByDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const t of tasks) {
      const key = new Date(t.reqStartTs).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return map;
  }, [tasks]);

  // ── Filter date range berdasarkan timeFilter ─────────────────────────────────
  const filteredDateRange = useMemo(() => {
    if (!dateRange.length) return [];
    let start: Date, end: Date;
    if (timeFilter === "week") {
      start = rangeStart.startOf("day").toDate();
      end   = rangeEnd.endOf("day").toDate();
    } else if (timeFilter === "month") {
      start = selectedDate.startOf("month").toDate();
      end   = selectedDate.endOf("month").toDate();
    } else {
      start = selectedDate.startOf("year").toDate();
      end   = selectedDate.endOf("year").toDate();
    }
    return dateRange.filter(d => d >= start && d <= end);
  }, [dateRange, timeFilter, rangeStart, rangeEnd, selectedDate]);

  // ── Virtual scroll indices ───────────────────────────────────────────────────
  const visibleStart = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT_TOTAL) - OVERSCAN);
  const visibleEnd   = Math.min(
    filteredDateRange.length,
    Math.ceil((scrollTop + (timelineRef.current?.clientHeight ?? 600)) / ROW_HEIGHT_TOTAL) + OVERSCAN,
  );

  // ── Generate full date range ─────────────────────────────────────────────────
  const generateDateRange = useCallback(() => {
    const yr    = new Date().getFullYear();
    const today = new Date();
    const dates: Date[] = [];
    const s = new Date(yr - 1, 0, 1);
    const e = new Date(yr + 1, 11, 31);

    let todayIdx = -1;
    for (let d = new Date(e); d >= s; d.setDate(d.getDate() - 1)) {
      const curr = new Date(d);
      dates.push(curr);
      if (curr.toDateString() === today.toDateString()) todayIdx = dates.length - 1;
    }
    setDateRange(dates);
    setTodayIndex(todayIdx);
  }, []);

  // ── Scroll ke today setelah load ─────────────────────────────────────────────
  useEffect(() => {
    if (!isLoading && todayIndex !== -1 && timelineRef.current) {
      setTimeout(() => {
        const halfRow = ROW_HEIGHT_TOTAL / 2;
        timelineRef.current?.scrollTo({
          top: todayIndex * ROW_HEIGHT_TOTAL - halfRow,
          behavior: "smooth",
        });
      }, 100);
    }
  }, [isLoading, todayIndex]);

  // ── Load mock data ───────────────────────────────────────────────────────────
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
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "text.secondary" }}>
        <Typography>{t("Loading...")}</Typography>
      </Box>
    );
  }

  const MAX_VISIBLE_ROWS = 5.8;
  const contentHeight    = filteredDateRange.length * ROW_HEIGHT_TOTAL;
  const maxHeight        = MAX_VISIBLE_ROWS * ROW_HEIGHT_TOTAL;
  const needsScroll      = contentHeight > maxHeight;
  const timelineHeight   = needsScroll ? maxHeight : contentHeight;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", position: "relative" }}>

      {/* ── Scrollable timeline ── */}
      <Box
        ref={timelineRef}
        onScroll={handleScroll}
        sx={{
          height: filteredDateRange.length === 0 ? "auto" : `${timelineHeight}px`,
          overflowY: needsScroll ? "auto" : "visible",
          overflowX: "hidden",
          "&::-webkit-scrollbar":            { width: "8px" },
          "&::-webkit-scrollbar-track":      { background: "#f1f1f1" },
          "&::-webkit-scrollbar-thumb":      { background: "#c1c1c1", borderRadius: "4px" },
          "&::-webkit-scrollbar-thumb:hover": { background: "#a8a8a8" },
        }}
      >
        {filteredDateRange.length === 0 ? (
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", py: 8, color: "text.secondary" }}>
            <Typography>{t("No data for selected period")}</Typography>
          </Box>
        ) : (
          <>
            {/* Spacer atas (virtual scroll) */}
            <Box sx={{ height: visibleStart * ROW_HEIGHT_TOTAL }} />

            {filteredDateRange.slice(visibleStart, visibleEnd).map((date, i) => (
              <DayRow
                key={visibleStart + i}
                date={date}
                dayIndex={visibleStart + i}
                totalDays={filteredDateRange.length}
                groups={groups}
                selectedGroup={null}
                tasks={tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS}
                getGangAValue={getGangAValue}
              />
            ))}

            {/* Spacer bawah (virtual scroll) */}
            <Box sx={{ height: (filteredDateRange.length - visibleEnd) * ROW_HEIGHT_TOTAL }} />
          </>
        )}
      </Box>

      {/* ── Footer (selaras GraphProfManageBerth: date spacer + gang header + berth meters) ── */}
      <Box sx={{
        display: "flex",
        backgroundColor: "#f5f5f5",
        borderTop: "2px solid #aaaaaa",
        height: "80px",
        flexShrink: 0,
      }}>
        {/* Footer — date spacer (30px, selaras kolom tanggal) */}
        <Box sx={{ width: "30px", flexShrink: 0, boxSizing: "border-box" }} />

        {/* Footer — Hrs header (40px, selaras kolom gang) */}
        <Box sx={{
          width: "40px", flexShrink: 0,
          borderRight: "2px solid #aaaaaa",
          borderLeft: "2px solid #aaaaaa",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxSizing: "border-box",
        }}>
          <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.7rem" }}>
            {t("Hrs")}
          </Typography>
        </Box>

        {/* Footer — berth meter labels */}
        <Box sx={{ flex: 1, display: "flex", borderRight: "2px solid #aaaaaa" }}>
          {groups.map(g => <FooterBerthBox key={g.id} group={g} />)}
        </Box>
      </Box>

    </Box>
  );
};

export default GraphProfManager;