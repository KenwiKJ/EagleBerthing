import { Box, Paper, Typography } from "@mui/material";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import React from "react";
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
interface GraphLoadManageProps { viewMode: "actuals" | "proformas"; }

interface TimelineItem {
  id: string; vesName: string; kdTo: string; reqStartTs: string; reqEndTs: string;
  status: string; portCode: string; vesselLength: number; startMeter: number;
  gangNumbers: number[]; barPosition: "top" | "bottom"; company?: string;
  companyCode?: string; serviceCode?: string; serviceName?: string; direction?: string;
  voyageIn?: string; voyageOut?: string; arrivalDraft?: number; departureDraft?: number;
  moves?: number; movesPlanned?: number; depth?: number; bmph?: number; bmphPlanned?: number;
  cmph?: number; craneLift?: number;
}

interface TimelineGroup { id: string; title: string; vesselCount: number; meterMarkings: number[]; }

// ─── Layout constants ─────────────────────────────────────────────────────────
const ROW_HEIGHT       = 36;
const HOURS_PER_ROW    = 6;
const MAX_ROWS         = 4;
// FIX: Hapus "+ 2" — nilai ini menyebabkan whitespace ekstra antar baris
const ROW_HEIGHT_TOTAL = ROW_HEIGHT * MAX_ROWS;
const OVERSCAN         = 3;

// ─── Warna aktif hari ini — sama dengan GraphManageBerth ─────────────────────
const TODAY_COLOR = "#6C3FC5";
const TODAY_BG    = "#EDE7F6";

// ── Stable empty array ────────────────────────────────────────────────────────
const EMPTY_TASKS: TimelineItem[] = [];

// ─── Static data (outside component) ─────────────────────────────────────────
const dockMeterData: { [key: string]: number[] } = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
  "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
};

// ─── Chip theme config ────────────────────────────────────────────────────────
interface ChipTheme {
  grad: string; iconColor: string; borderColor: string; labelColor: string;
  icon: React.ReactNode;
}

const CHIP_THEMES: ChipTheme[] = [
  { grad:"linear-gradient(135deg,#1976D2 0%,#00BCD4 100%)", iconColor:"#fff", borderColor:"#1565C0", labelColor:"#0D47A1", icon:<Inventory2Icon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#2E7D32 0%,#43A047 100%)", iconColor:"#fff", borderColor:"#1B5E20", labelColor:"#1B5E20", icon:<AnchorIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#E65100 0%,#FFB300 100%)", iconColor:"#fff", borderColor:"#BF360C", labelColor:"#BF360C", icon:<ThermostatIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#6A1B9A 0%,#E91E63 100%)", iconColor:"#fff", borderColor:"#4A148C", labelColor:"#4A148C", icon:<PrecisionManufacturingIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#C62828 0%,#F06292 100%)", iconColor:"#fff", borderColor:"#B71C1C", labelColor:"#B71C1C", icon:<SpeedIcon sx={{ fontSize:13, color:"#fff" }} /> },
  { grad:"linear-gradient(135deg,#37474F 0%,#546E7A 100%)", iconColor:"#fff", borderColor:"#263238", labelColor:"#263238", icon:<LayersIcon sx={{ fontSize:13, color:"#fff" }} /> },
];

interface InfoItem { themeIdx: number; d: number; l: number; }

function buildInfoItems(task: TimelineItem): InfoItem[] {
  const items: InfoItem[] = [];
  if (task.moves !== undefined && task.movesPlanned !== undefined)
    items.push({ themeIdx:0, d:task.moves, l:task.movesPlanned });
  if (task.depth !== undefined && task.bmph !== undefined)
    items.push({ themeIdx:1, d:task.depth, l:Math.round(task.bmph) });
  if (task.arrivalDraft !== undefined && task.departureDraft !== undefined)
    items.push({ themeIdx:2, d:task.arrivalDraft, l:task.departureDraft });
  if (task.craneLift !== undefined && task.cmph !== undefined)
    items.push({ themeIdx:3, d:task.craneLift, l:task.cmph });
  if (task.bmphPlanned !== undefined && task.gangNumbers.length > 0)
    items.push({ themeIdx:4, d:task.bmphPlanned, l:task.gangNumbers.reduce((a,b)=>a+b,0) });
  if (task.movesPlanned !== undefined && task.depth !== undefined)
    items.push({ themeIdx:5, d:task.movesPlanned, l:task.depth });
  return items;
}

// ─── InfoChip — colorful gradient badge ───────────────────────────────────────
const InfoChip = ({ themeIdx, d, l }: InfoItem) => {
  const theme = CHIP_THEMES[themeIdx % CHIP_THEMES.length];
  return (
    <Box sx={{ display:"flex", flexDirection:"row", alignItems:"center",
      border:`1px solid ${theme.borderColor}33`, borderRadius:"4px",
      overflow:"hidden", flexShrink:0, minWidth:"62px",
      boxShadow:"0 1px 3px rgba(0,0,0,0.12)" }}>
      <Box sx={{ width:"22px", minWidth:"22px", height:"100%", background:theme.grad,
        display:"flex", alignItems:"center", justifyContent:"center",
        color:theme.iconColor, padding:"2px", boxSizing:"border-box", alignSelf:"stretch" }}>
        {theme.icon}
      </Box>
      <Box sx={{ display:"flex", flexDirection:"column", padding:"1px 3px",
        backgroundColor:`${theme.borderColor}0D`, flex:1 }}>
        <Typography sx={{ fontSize:"0.62rem", color:theme.labelColor, lineHeight:1.3, fontWeight:600, whiteSpace:"nowrap" }}>D:{d}</Typography>
        <Typography sx={{ fontSize:"0.62rem", color:theme.labelColor, lineHeight:1.3, fontWeight:600, whiteSpace:"nowrap" }}>L:{l}</Typography>
      </Box>
    </Box>
  );
};

// ─── Task — desain identik asli, double-click popup ───────────────────────────
const Task = React.memo(({
  task, leftPercent, widthPercent, topPx, heightPx, buffer7mPercent, onDoubleClick,
}: {
  task: TimelineItem; leftPercent: number; widthPercent: number;
  topPx: number; heightPx: number; buffer7mPercent: number;
  getStatusColor: (s: string) => string;
  getDayAbbreviation: (d: Date) => string;
  onDoubleClick: (task: TimelineItem) => void;
}) => {
  const totalLeftPercent  = leftPercent - buffer7mPercent;
  const totalWidthPercent = widthPercent + buffer7mPercent * 2;
  const bufferFraction    = buffer7mPercent / totalWidthPercent;
  const infoItems = useMemo(() => buildInfoItems(task), [task]);

  return (
    <Box sx={{ position:"absolute", left:`${totalLeftPercent}%`, width:`${totalWidthPercent}%`,
      top:`${topPx}px`, height:`${heightPx}px`, zIndex:10, userSelect:"none" }}>
      {/* Left buffer */}
      <Box sx={{ position:"absolute", left:0, width:`${bufferFraction*100}%`, top:0, height:"100%",
        backgroundColor:"#BDBDBD", borderRadius:"4px 0 0 4px", pointerEvents:"none", opacity:0.7 }} />
      {/* Right buffer */}
      <Box sx={{ position:"absolute", right:0, width:`${bufferFraction*100}%`, top:0, height:"100%",
        backgroundColor:"#BDBDBD", borderRadius:"0 4px 4px 0", pointerEvents:"none", opacity:0.7 }} />

      {/* Main box */}
      <Box onDoubleClick={() => onDoubleClick(task)} sx={{
        position:"absolute", left:`${bufferFraction*100}%`, right:`${bufferFraction*100}%`,
        top:0, height:"100%",
        overflow:"hidden", cursor:"pointer", backgroundColor:"#FFFFFF",
        boxShadow:"0 1px 3px rgba(0,0,0,0.12)",
        display:"flex", flexDirection:"column", padding:"3px 5px", gap:"3px",
        boxSizing:"border-box",
        "&:hover":{ boxShadow:"0 3px 8px rgba(0,0,0,0.25)", bgcolor:"#f0f8ff" },
        "&:active":{ bgcolor:"#e3f2fd" },
      }}>
        <Typography sx={{ fontWeight:"bold", fontSize:"0.7rem", lineHeight:1.2,
          color:"#000", whiteSpace:"nowrap", overflow:"hidden",
          textOverflow:"ellipsis", flexShrink:0 }}>
          {task.vesName}
        </Typography>
        <Box sx={{ display:"flex", flexWrap:"wrap", gap:"2px", overflow:"hidden",
          flex:1, alignContent:"flex-start", mt:"4px" }}>
          {infoItems.map((item, idx) => (
            <InfoChip key={idx} themeIdx={item.themeIdx} d={item.d} l={item.l} />
          ))}
        </Box>
      </Box>
    </Box>
  );
});
Task.displayName = "Task";

// ─── calcGangBPerRow ──────────────────────────────────────────────────────────
function calcGangBPerRow(tasks: TimelineItem[]): number[] {
  const totals = new Array<number>(MAX_ROWS).fill(0);
  for (const task of tasks) {
    const ts   = new Date(task.reqStartTs);
    const h    = ts.getHours() + ts.getMinutes() / 60;
    const sRow = Math.min(Math.floor(h / HOURS_PER_ROW), MAX_ROWS - 1);
    for (let offset = 0; offset < task.gangNumbers.length; offset++) {
      const row = sRow + offset;
      if (row < MAX_ROWS) totals[row] += task.gangNumbers[offset];
    }
  }
  return totals;
}

// ─── DayRow ───────────────────────────────────────────────────────────────────
interface DayRowProps {
  date: Date; dayIndex: number; totalDays: number;
  groups: TimelineGroup[]; selectedGroup: string | null;
  tasks: TimelineItem[];
  getStatusColor:     (s: string) => string;
  getDayAbbreviation: (d: Date)   => string;
  formatDayDate:      (d: Date)   => string;
  isToday:            (d: Date)   => boolean;
  getGangAValue: (i: number) => string;
  getU4Value:    (i: number) => string | null;
  getN4Value:    (i: number) => string | null;
  onTaskDoubleClick: (task: TimelineItem) => void;
}

const DayRow = React.memo(({
  date, dayIndex, totalDays, groups, selectedGroup, tasks,
  getStatusColor, getDayAbbreviation, formatDayDate, isToday,
  getGangAValue, getU4Value, getN4Value, onTaskDoubleClick,
}: DayRowProps) => {
  const isTodayDate = isToday(date);
  const dayLabel    = formatDayDate(date);

  const visibleGroups = useMemo(
    () => groups.filter(g => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup]
  );

  const groupElRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const setGroupRef = useCallback((id: string) => (el: HTMLDivElement | null) => {
    if (el) groupElRefs.current.set(id, el);
    else    groupElRefs.current.delete(id);
  }, []);

  const gangBPerRow = useMemo(() => calcGangBPerRow(tasks), [tasks]);

  return (
    // FIX: gunakan exact height + boxSizing agar border tidak menambah tinggi
    <Box sx={{
      display:"flex",
      height: `${ROW_HEIGHT * MAX_ROWS}px`,
      minHeight: `${ROW_HEIGHT * MAX_ROWS}px`,
      boxSizing: "border-box",
      borderBottom: dayIndex < totalDays - 1 ? "2px solid #777777" : "1px solid #f0f0f0",
      // FIX: ganti warna today dari biru (#e3f2fd) ke ungu (TODAY_BG)
      backgroundColor: isTodayDate ? TODAY_BG : "transparent",
      position:"relative",
      "&::before": isTodayDate ? {
        content:'""', position:"absolute", left:0, top:0, bottom:0,
        width:"4px",
        // FIX: ganti dari "primary.main" ke TODAY_COLOR (ungu)
        backgroundColor: TODAY_COLOR,
        zIndex:1,
      } : {},
    }}>

      {/* Date label — dipindah ke kiri seperti GraphManageBerth */}
      <Box sx={{
        width: "30px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 0.5,
        backgroundColor: dayIndex % 2 === 0 ? "#fafafa" : "white",
        writingMode: "vertical-rl",
        textOrientation: "mixed",
        transform: "rotate(180deg)",
        height: `${ROW_HEIGHT * MAX_ROWS}px`,
        bottom: "2px",
        position: "relative",
        boxSizing: "border-box",
        borderBottom: dayIndex < totalDays - 1 ? "2px solid #777777" : "1px solid #f0f0f0",
      }}>
        {isTodayDate && (
          <Box sx={{
            position: "absolute", top: "4px", right: "4px",
            width: "8px", height: "8px",
            // FIX: ganti dari "primary.main" ke TODAY_COLOR (ungu)
            backgroundColor: TODAY_COLOR,
            borderRadius: "50%",
          }} />
        )}
        <Typography variant="caption" sx={{
          fontWeight: "bold", fontSize: "0.75rem", lineHeight: 1.1,
          // FIX: ganti dari "primary.main" ke TODAY_COLOR (ungu)
          color: isTodayDate ? TODAY_COLOR : "inherit",
        }}>
          {dayLabel}
        </Typography>
      </Box>

      {/* Gang labels */}
      <Box sx={{
        width:"80px",
        flexShrink: 0,
        borderRight:"2px solid #aaaaaa",
        position:"relative",
        boxSizing: "border-box",
        "&::after": dayIndex < totalDays - 1 ? {
          content: '""',
          position: "absolute",
          bottom: "-2px",
          left: 0,
          right: 0,
          height: "2px",
          backgroundColor: "#777777",
          zIndex: 2,
        } : {},
      }}>
        <Box sx={{
          position:"relative",
          height:`${ROW_HEIGHT * MAX_ROWS}px`,
          boxSizing: "border-box",
        }}>
          <Box sx={{ position:"absolute", left:0, width:"50%", height:"100%" }}>
            {Array.from({ length:3 }, (_, i) => (
              <Box key={i} sx={{
                height:`${(ROW_HEIGHT * MAX_ROWS) / 3}px`,
                boxSizing: "border-box",
                backgroundColor:"#e0e0e0",
                display:"flex", alignItems:"center", justifyContent:"center",
              }}>
                <Typography variant="caption" sx={{ fontWeight:"bold", fontSize:"0.7rem" }}>
                  {getGangAValue(i)}
                </Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ position:"absolute", right:0, width:"50%", height:"100%" }}>
            {Array.from({ length:MAX_ROWS }, (_, i) => {
              const val = gangBPerRow[i];
              return (
                <Box key={i} sx={{
                  height:`${ROW_HEIGHT}px`,
                  boxSizing: "border-box",
                  borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
                  backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
                  display:"flex", alignItems:"center", justifyContent:"center",
                }}>
                  <Typography variant="caption" sx={{ fontWeight:"bold",
                    color: val === 0 ? "#ccc" : "#555", fontSize:"0.6rem" }}>
                    {val}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      {/* Berth columns */}
      <Box sx={{ flex:1, display:"flex", borderRight:"2px solid #aaaaaa", overflow: "hidden" }}>
        {visibleGroups.map(group => {
          const dayTasks        = tasks.filter(t => t.kdTo === group.id);
          const meterMarkings   = group.meterMarkings;
          const minMeter        = meterMarkings[0];
          const maxMeter        = meterMarkings[meterMarkings.length - 1];
          const totalMeterRange = maxMeter - minMeter;
          const buffer7mPercent = (7 / totalMeterRange) * 100;

          const layoutTasks = dayTasks.map(task => {
            const ts    = new Date(task.reqStartTs);
            const h     = ts.getHours() + ts.getMinutes() / 60;
            const sRow  = Math.min(Math.floor(h / HOURS_PER_ROW), MAX_ROWS - 1);
            const topPx = sRow * ROW_HEIGHT;
            const clamp = Math.min(task.gangNumbers.length, MAX_ROWS - sRow);
            const heightPx    = clamp * ROW_HEIGHT;
            const actualStart = ((task.startMeter - minMeter) / totalMeterRange) * 100;
            const actualWidth = (task.vesselLength / totalMeterRange) * 100;
            let adjLeft = actualStart;
            if (adjLeft - buffer7mPercent < 0)                      adjLeft = buffer7mPercent;
            if (adjLeft + actualWidth + buffer7mPercent > 100)       adjLeft = 100 - actualWidth - buffer7mPercent;
            adjLeft = Math.max(buffer7mPercent, Math.min(adjLeft, 100 - actualWidth - buffer7mPercent));
            return {
              task: { ...task, gangNumbers: task.gangNumbers.slice(0, clamp) },
              leftPercent: adjLeft, widthPercent: actualWidth,
              topPx, heightPx, buffer7mPercent,
            };
          });

          return (
            <Box key={group.id} ref={setGroupRef(group.id)} sx={{
              flex:1, position:"relative",
              borderRight:"1px solid #dddddd", "&:last-child":{ borderRight:"none" },
              overflow:"visible",
              // FIX: exact height + boxSizing
              height:`${ROW_HEIGHT * MAX_ROWS}px`,
              boxSizing: "border-box",
            }}>
              {Array.from({ length:MAX_ROWS }, (_, i) => (
                <Box key={i} sx={{
                  height:`${ROW_HEIGHT}px`,
                  boxSizing: "border-box",
                  borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
                  backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
                }} />
              ))}
              {layoutTasks.map(({ task, leftPercent, widthPercent, topPx, heightPx }) => (
                <Task
                  key={task.id} task={task}
                  leftPercent={leftPercent} widthPercent={widthPercent}
                  topPx={topPx} heightPx={heightPx} buffer7mPercent={buffer7mPercent}
                  getStatusColor={() => "#757575"} getDayAbbreviation={() => ""}
                  onDoubleClick={onTaskDoubleClick}
                />
              ))}
            </Box>
          );
        })}
      </Box>

      {/* UA column */}
      <Box sx={{
        width:"35px",
        flexShrink: 0,
        borderRight:"2px solid #aaaaaa",
        boxSizing: "border-box",
        position: "relative",
        "&::after": dayIndex < totalDays - 1 ? {
          content: '""',
          position: "absolute",
          bottom: "-2px",
          left: 0,
          right: 0,
          height: "2px",
          backgroundColor: "#777777",
          zIndex: 2,
        } : {},
      }}>
        {Array.from({ length:MAX_ROWS }, (_, i) => {
          const val = getU4Value(i * HOURS_PER_ROW);
          return (
            <Box key={i} sx={{
              height:`${ROW_HEIGHT}px`,
              boxSizing: "border-box",
              borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
              backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
              display:"flex", alignItems:"center", justifyContent:"center",
            }}>
              {val && <Typography variant="caption" sx={{ fontSize:"0.5rem", color:"#ccc" }}>{val}</Typography>}
            </Box>
          );
        })}
      </Box>

      {/* N4 column */}
      <Box sx={{
        width:"35px",
        flexShrink: 0,
        borderRight:"2px solid #aaaaaa",
        boxSizing: "border-box",
        position: "relative",
        "&::after": dayIndex < totalDays - 1 ? {
          content: '""',
          position: "absolute",
          bottom: "-2px",
          left: 0,
          right: 0,
          height: "2px",
          backgroundColor: "#777777",
          zIndex: 2,
        } : {},
      }}>
        {Array.from({ length:MAX_ROWS }, (_, i) => {
          const val = getN4Value(i * HOURS_PER_ROW);
          return (
            <Box key={i} sx={{
              height:`${ROW_HEIGHT}px`,
              boxSizing: "border-box",
              borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
              backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
              display:"flex", alignItems:"center", justifyContent:"center",
            }}>
              {val && <Typography variant="caption" sx={{ fontSize:"0.5rem", color:"#ccc" }}>{val}</Typography>}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
},
(prev, next) =>
  prev.tasks === next.tasks &&
  prev.groups === next.groups &&
  prev.selectedGroup === next.selectedGroup &&
  prev.date.getTime() === next.date.getTime()
);
DayRow.displayName = "DayRow";

// ─── FooterBerthBox ────────────────────────────────────────────────────────────
const FooterBerthBox = React.memo(({ group }: { group: TimelineGroup }) => (
  <Box sx={{ flex:1, borderRight:"1px solid #ddd", p:0.5,
    display:"flex", flexDirection:"column", justifyContent:"space-between", alignItems:"center",
    "&:last-child":{ borderRight:"none" }, position:"relative" }}>
    <Box sx={{ position:"relative", width:"100%", flex:1, overflow:"hidden" }}>
      {(group.meterMarkings || []).map((meter, idx) => {
        const minM    = group.meterMarkings[0];
        const maxM    = group.meterMarkings[group.meterMarkings.length - 1];
        const leftPct = ((meter - minM) / (maxM - minM)) * 100;
        const isFirst = idx === 0;
        const isLast  = idx === group.meterMarkings.length - 1;
        const xform   = isFirst ? "translateY(-50%)" : isLast ? "translate(-100%,-50%)" : "translate(-50%,-50%)";
        return (
          <Box key={idx} sx={{ position:"absolute", left:`${leftPct}%`, top:"50%", transform:xform,
            display:"flex", flexDirection:"column",
            alignItems: isFirst ? "flex-start" : isLast ? "flex-end" : "center", gap:0.3 }}>
            <Box sx={{ width:"4px", height:"4px", backgroundColor:"text.secondary", borderRadius:"50%" }} />
            <Typography variant="caption" sx={{ fontWeight:"bold", fontSize:"0.65rem",
              color:"text.secondary", whiteSpace:"nowrap" }}>{meter}</Typography>
          </Box>
        );
      })}
    </Box>
    <Typography variant="caption" sx={{ fontWeight:"bold", fontSize:"0.7rem", mb:0.5 }}>
      {group.title}
    </Typography>
  </Box>
));
FooterBerthBox.displayName = "FooterBerthBox";

// ─── Main ─────────────────────────────────────────────────────────────────────
const GraphLoadManage: React.FC<GraphLoadManageProps> = ({ viewMode }) => {
  const { t } = useTranslation("common");
  const [tasks,  setTasks]  = useState<TimelineItem[]>([]);
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [selectedGroup]     = useState<string | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);
  const [dateRange,  setDateRange]  = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState(-1);
  const [scrollTop,  setScrollTop]  = useState(0);

  const [popupOpen, setPopupOpen] = useState(false);
  const [popupTask, setPopupTask] = useState<TimelineItem | null>(null);

  const handleTaskDoubleClick = useCallback((task: TimelineItem) => {
    setPopupTask(task); setPopupOpen(true);
  }, []);
  const handlePopupClose = useCallback(() => setPopupOpen(false), []);

  const timelineRef = useRef<HTMLDivElement>(null);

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
    const days   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }, []);

  const isToday            = useCallback((d: Date) => d.toDateString() === new Date().toDateString(), []);
  const getDayAbbreviation = useCallback((d: Date) => ["Su","Mo","Tu","We","Th","Fr","Sa"][d.getDay()], []);
  const getStatusColor     = useCallback((s: string) => ({
    "Not Planned":"#757575", Deployed:"#8D5524", Planning:"#F57C00",
    Planned:"#1976D2", Realized:"#388E3C",
  }[s] ?? "#757575"), []);
  const getGangAValue = useCallback((i: number) => ["06","12","18"][i] ?? "", []);
  const getU4Value    = useCallback((_: number): string | null => null, []);
  const getN4Value    = useCallback((_: number): string | null => null, []);

  const generateDateRange = useCallback(() => {
    const today = new Date();
    const dates: Date[] = [];
    // Hanya 90 hari sebelum dan 90 hari sesudah hari ini (sama dengan GraphManageBerth)
    const start = new Date(today);
    start.setDate(today.getDate() - 90);
    const end = new Date(today);
    end.setDate(today.getDate() + 90);

    let todayIdx = -1;
    for (let d = new Date(end); d >= start; d.setDate(d.getDate() - 1)) {
      const curr = new Date(d);
      dates.push(curr);
      if (curr.toDateString() === today.toDateString()) todayIdx = dates.length - 1;
    }
    setDateRange(dates);
    setTodayIndex(todayIdx);
  }, []);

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

  const visibleStart = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT_TOTAL) - OVERSCAN);
  const visibleEnd   = Math.min(
    dateRange.length,
    Math.ceil((scrollTop + window.innerHeight) / ROW_HEIGHT_TOTAL) + OVERSCAN
  );

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  if (isLoading) return <Loading showLoading={true} />;

  return (
    <Box sx={{ height:"100%", display:"flex", flexDirection:"column", overflow:"hidden" }}>
      <Paper sx={{ flex:1, display:"flex", flexDirection:"column", minHeight:0, overflow:"hidden", maxHeight: "calc(100vh - 160px)" }}>
        <Box ref={timelineRef} onScroll={handleScroll} sx={{
          flex:1, overflow:"auto", minHeight:0, maxHeight:"calc(100vh - 240px)",
          position:"relative",
          "&::-webkit-scrollbar": { width:"8px" },
          "&::-webkit-scrollbar-track": { background:"#f1f1f1" },
          "&::-webkit-scrollbar-thumb": { background:"#c1c1c1", borderRadius:"4px" },
          "&::-webkit-scrollbar-thumb:hover": { background:"#a8a8a8" },
        }}>
          {/* Spacer atas */}
          <Box sx={{ height: visibleStart * ROW_HEIGHT_TOTAL }} />

          {dateRange.slice(visibleStart, visibleEnd).map((date, i) => (
            <DayRow
              key={visibleStart + i}
              date={date} dayIndex={visibleStart + i} totalDays={dateRange.length}
              groups={groups} selectedGroup={selectedGroup}
              tasks={tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS}
              getStatusColor={getStatusColor} getDayAbbreviation={getDayAbbreviation}
              formatDayDate={formatDayDate} isToday={isToday}
              getGangAValue={getGangAValue}
              getU4Value={getU4Value} getN4Value={getN4Value}
              onTaskDoubleClick={handleTaskDoubleClick}
            />
          ))}

          {/* Spacer bawah */}
          <Box sx={{ height: (dateRange.length - visibleEnd) * ROW_HEIGHT_TOTAL }} />
        </Box>

        {/* Footer */}
        <Box sx={{
          display:"flex",
          backgroundColor:"#f5f5f5",
          borderTop:"2px solid #aaaaaa",
          fontWeight:"bold",
          height:"80px",
          flexShrink:0,
          mr:"8px",
        }}>
          {/* Footer — Date spacer (sesuai dengan lebar date label di DayRow) */}
          <Box sx={{ width: "30px", flexShrink: 0, boxSizing: "border-box" }} />

          {/* Footer — Gang header */}
          <Box sx={{
            width:"80px",
            flexShrink: 0,
            borderRight:"2px solid #aaaaaa",
            borderLeft:"2px solid #aaaaaa",
            display:"flex", flexDirection:"column",
            boxSizing: "border-box",
          }}>
            <Box sx={{ display:"flex", flex:1 }}>
              <Box sx={{ flex:1, p:0.5, borderRight:"2px solid #aaaaaa",
                display:"flex", alignItems:"center", justifyContent:"center" }}>{t("Hrs")}</Box>
              <Box sx={{ flex:1, p:0.5, display:"flex", alignItems:"center", justifyContent:"center" }}>{t("B")}</Box>
            </Box>
            <Box sx={{ borderTop:"2px solid #aaaaaa", p:1, flex:1,
              display:"flex", alignItems:"center", justifyContent:"center" }}>{t("Gangs")}</Box>
          </Box>

          {/* Footer — Berth meter labels */}
          <Box sx={{ flex:1, display:"flex", borderRight:"2px solid #aaaaaa" }}>
            {visibleGroups.map(group => <FooterBerthBox key={group.id} group={group} />)}
          </Box>

          {/* Footer — UA */}
          <Box sx={{
            width:"35px",
            flexShrink: 0,
            borderRight:"2px solid #aaaaaa",
            p:1,
            display:"flex", alignItems:"center", justifyContent:"center",
            boxSizing: "border-box",
          }}>{t("UA")}</Box>

          {/* Footer — N4 */}
          <Box sx={{
            width:"35px",
            flexShrink: 0,
            borderRight:"2px solid #aaaaaa",
            p:1,
            display:"flex", alignItems:"center", justifyContent:"center",
            boxSizing: "border-box",
          }}>{t("N4")}</Box>

          {/* Footer — Scroll spacer */}
          <Box sx={{ flexShrink: 0, boxSizing: "border-box" }} />
        </Box>
      </Paper>

      <DetailGraphPopupPage
        open={popupOpen}
        onClose={handlePopupClose}
        task={popupTask}
        initialTab="moves"
      />
    </Box>
  );
};

export default GraphLoadManage;