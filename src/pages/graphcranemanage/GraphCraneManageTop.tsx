"use client"

import { Box, Paper, Typography, TextField, InputAdornment, IconButton } from "@mui/material";
import { useState, useEffect, useRef, useCallback, useMemo, memo } from "react";
import React from "react";
import { useTranslation } from "react-i18next";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DetailGraphPopupPage from "@/app/page/detailgrouppopup/page";
import Loading from "@/component/loading";
import datadummy from "../../../datadummy.json"

// ════════════════════════════════════════════════════════════
//  INTERFACES
// ════════════════════════════════════════════════════════════
interface GraphCraneManageProps {
  viewMode: "actuals" | "proformas";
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

interface TimelineGroup {
  id: string;
  title: string;
  vesselCount: number;
  meterMarkings: number[];
}

// ════════════════════════════════════════════════════════════
//  LAYOUT CONSTANTS
// ════════════════════════════════════════════════════════════
const ROW_HEIGHT       = 36;
const HOURS_PER_ROW    = 6;
const MAX_ROWS         = 4;
const UA_COL_WIDTH     = 60;
const ROW_HEIGHT_TOTAL = ROW_HEIGHT * MAX_ROWS;
const OVERSCAN         = 3;

// ── Warna aktif hari ini — sama dengan GraphManageBerth ─────
const TODAY_COLOR = "#6C3FC5";
const TODAY_BG    = "#EDE7F6";

// ── Stable empty array (prevent new [] ref on each render) ──
const EMPTY_TASKS: TimelineItem[] = [];

const CRANE_COLORS = [
  "#C6E000", "#00E5FF", "#00C853",
  "#1565C0", "#7B1FA2", "#E91E63", "#FF6EC7",
];

// ════════════════════════════════════════════════════════════
//  DETAIL POPUP — shared field styles
// ════════════════════════════════════════════════════════════
const fieldSx = {
  "& .MuiOutlinedInput-root": {
    height: 32, fontSize: 13, bgcolor: "white",
    "& fieldset": { borderColor: "#ccc" },
    "&:hover fieldset": { borderColor: "#999" },
  },
  "& .MuiInputBase-input": { py: "5px", px: 1, fontSize: 12 },
};

const POPUP_CRANE_COLORS: Record<string, string> = {
  QC101: "#4CAF50", QC102: "#2196F3", QC103: "#9C27B0",
  QC104: "#E91E63", MC01:  "#4DD0E1",
};

// ── DateInput ────────────────────────────────────────────────
const DateInput = memo(({ value, onChange, width = 130 }: {
  value: string; onChange: (v: string) => void; width?: number;
}) => (
  <TextField value={value} onChange={e => onChange(e.target.value)} size="small"
    sx={{ ...fieldSx, width }}
    InputProps={{ endAdornment: <InputAdornment position="end"><CalendarTodayIcon sx={{ fontSize: 13, color: "#888" }} /></InputAdornment> }}
  />
));
DateInput.displayName = "DateInput";

// ── TimeInput ────────────────────────────────────────────────
const TimeInput = memo(({ value, onChange, width = 90 }: {
  value: string; onChange: (v: string) => void; width?: number;
}) => (
  <TextField value={value} onChange={e => onChange(e.target.value)} size="small"
    sx={{ ...fieldSx, width }}
    InputProps={{ endAdornment: <InputAdornment position="end"><AccessTimeIcon sx={{ fontSize: 13, color: "#888" }} /></InputAdornment> }}
  />
));
TimeInput.displayName = "TimeInput";

// ════════════════════════════════════════════════════════════
//  TAB CONTENTS
// ════════════════════════════════════════════════════════════
interface CraneChip   { id: string; name: string; color: string; checked: boolean; }
interface CraneRowData { craneId: string; startDate: string; startTime: string; endDate: string; endTime: string; }

const CranesTab = ({ task }: { task: TimelineItem }) => {
  const { t } = useTranslation("common");
  const [cranes, setCranes] = useState<CraneChip[]>([
    { id: "QC101", name: "QC101", color: POPUP_CRANE_COLORS.QC101, checked: true  },
    { id: "QC102", name: "QC102", color: POPUP_CRANE_COLORS.QC102, checked: true  },
    { id: "QC103", name: "QC103", color: POPUP_CRANE_COLORS.QC103, checked: true  },
    { id: "QC104", name: "QC104", color: POPUP_CRANE_COLORS.QC104, checked: true  },
    { id: "MC01",  name: "MC01",  color: POPUP_CRANE_COLORS.MC01,  checked: false },
  ]);

  const fmt     = (d: Date) => `${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`;
  const fmtTime = (d: Date) => `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;

  const startDate = fmt(new Date(task.reqStartTs));
  const endDate   = fmt(new Date(task.reqEndTs));
  const startTime = fmtTime(new Date(task.reqStartTs));
  const endTime   = fmtTime(new Date(task.reqEndTs));

  const [rows, setRows] = useState<CraneRowData[]>([
    { craneId: "QC101", startDate, startTime, endDate, endTime },
    { craneId: "QC102", startDate, startTime, endDate, endTime },
    { craneId: "QC103", startDate, startTime, endDate, endTime },
    { craneId: "QC103", startDate, startTime: "01:00", endDate, endTime: "00:50" },
    { craneId: "QC104", startDate, startTime: "12:50", endDate, endTime: "00:50" },
  ]);

  const toggleCrane = (id: string) =>
    setCranes(prev => prev.map(c => c.id === id ? { ...c, checked: !c.checked } : c));

  const updateRow = (idx: number, field: keyof CraneRowData, value: string) =>
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r));

  const addRow = (afterIdx: number) => {
    const ref = rows[afterIdx];
    setRows(prev => {
      const next = [...prev];
      next.splice(afterIdx + 1, 0, { ...ref });
      return next;
    });
  };

  const removeRow = (idx: number) =>
    setRows(prev => prev.filter((_, i) => i !== idx));

  const craneSummary = cranes.filter(c => c.checked).map(crane => {
    const craneRows = rows.filter(r => r.craneId === crane.id);
    const firstStart = craneRows[0]?.startTime ?? "";
    const lastEnd    = craneRows[craneRows.length - 1]?.endTime ?? "";
    const midEnds    = craneRows.slice(0, -1).map(r => r.endTime);
    return { crane, firstStart, lastEnd, midEnds };
  });

  const etbLabel = `ETB: ${new Date(task.reqStartTs).toLocaleDateString("en-US", { weekday:"short", day:"2-digit", month:"short", year:"2-digit" }).replace(",","")} ${startTime}`;
  const etdLabel = `ETD: ${new Date(task.reqEndTs).toLocaleDateString("en-US", { weekday:"short", day:"2-digit", month:"short", year:"2-digit" }).replace(",","")} ${endTime}`;

  return (
    <Box sx={{ display: "flex", gap: 2, height: "100%", minHeight: 340 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, color: "#555", mb: 1, fontWeight: 500 }}>{t("Available Cranes")}</Typography>
        <Box sx={{ display: "flex", gap: 1, mb: 2, flexWrap: "wrap",
          border: "1px solid #ddd", p: 1.5, borderRadius: 1, bgcolor: "#fafafa" }}>
          {cranes.map(crane => (
            <Box key={crane.id} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.3 }}>
              <Box onClick={() => toggleCrane(crane.id)} sx={{
                width: 64, height: 28,
                bgcolor: crane.checked ? crane.color : "#e0e0e0",
                borderRadius: "4px", display: "flex", alignItems: "center",
                justifyContent: "center", cursor: "pointer", transition: "all 0.15s",
                border: crane.checked ? `2px solid ${crane.color}` : "2px solid #ccc",
                position: "relative",
              }}>
                {crane.checked && (
                  <Box sx={{ position: "absolute", top: 2, right: 2, width: 14, height: 14,
                    bgcolor: "white", borderRadius: "2px", display: "flex",
                    alignItems: "center", justifyContent: "center" }}>
                    <Box component="span" sx={{ fontSize: 10, color: crane.color, fontWeight: 900, lineHeight: 1 }}>✓</Box>
                  </Box>
                )}
              </Box>
              <Typography sx={{ fontSize: 11, color: "#444", fontWeight: 500 }}>{crane.name}</Typography>
            </Box>
          ))}
        </Box>
        <Box sx={{ display: "flex", gap: 1, mb: 0.5 }}>
          <Typography sx={{ fontSize: 12, color: "#555", width: 230, fontWeight: 500 }}>{t("Starts")}</Typography>
          <Typography sx={{ fontSize: 12, color: "#555", fontWeight: 500 }}>{t("Ends")}</Typography>
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          {rows.map((row, idx) => {
            const craneInfo = cranes.find(c => c.id === row.craneId);
            const color     = craneInfo?.color ?? "#ccc";
            const sameRows  = rows.filter(r => r.craneId === row.craneId);
            const sameCount = sameRows.length;
            const sameIdx   = rows.filter((r, i) => r.craneId === row.craneId && i <= idx).length - 1;
            const isLast    = sameIdx === sameCount - 1;
            const canRemove = sameCount > 1 && isLast;
            return (
              <Box key={idx} sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                <Box sx={{ width: 4, height: 32, bgcolor: color, borderRadius: "2px", flexShrink: 0 }} />
                <DateInput value={row.startDate} onChange={v => updateRow(idx, "startDate", v)} width={115} />
                <TimeInput value={row.startTime} onChange={v => updateRow(idx, "startTime", v)} width={78} />
                <Box sx={{ width: 4, height: 32, bgcolor: color, borderRadius: "2px", flexShrink: 0 }} />
                <DateInput value={row.endDate}   onChange={v => updateRow(idx, "endDate",   v)} width={115} />
                <TimeInput value={row.endTime}   onChange={v => updateRow(idx, "endTime",   v)} width={78} />
                <IconButton size="small" onClick={() => addRow(idx)}
                  sx={{ width: 22, height: 22, bgcolor: "#fff", border: "1px solid #ccc",
                    borderRadius: "4px", p: 0, "&:hover": { bgcolor: "#f0f0f0" } }}>
                  <AddIcon sx={{ fontSize: 14, color: "#555" }} />
                </IconButton>
                {canRemove && (
                  <IconButton size="small" onClick={() => removeRow(idx)}
                    sx={{ width: 22, height: 22, bgcolor: "#fff", border: "1px solid #ccc",
                      borderRadius: "4px", p: 0, "&:hover": { bgcolor: "#f0f0f0" } }}>
                    <RemoveIcon sx={{ fontSize: 14, color: "#555" }} />
                  </IconButton>
                )}
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Bar chart */}
      <Box sx={{ width: 260, flexShrink: 0, display: "flex", flexDirection: "column",
        border: "1px solid #e0e0e0", borderRadius: 1, bgcolor: "#fafafa", p: 1.5, pt: 1 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
          <Typography sx={{ fontSize: 10, color: "#777" }}>02-3m</Typography>
          <Typography sx={{ fontSize: 10, color: "#555", fontWeight: 500 }}>{etbLabel}</Typography>
          <Typography sx={{ fontSize: 10, color: "#777" }}>13-4.5m</Typography>
        </Box>
        <Box sx={{ flex: 1, display: "flex", alignItems: "flex-end",
          justifyContent: "center", gap: 1.5, pb: 1, minHeight: 180 }}>
          {craneSummary.map(({ crane, firstStart, lastEnd, midEnds }) => (
            <Box key={crane.id} sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#333", mb: 0.3 }}>{firstStart}</Typography>
              <Box sx={{ width: 38, height: 160, bgcolor: crane.color, borderRadius: "3px",
                position: "relative", display: "flex", flexDirection: "column",
                alignItems: "center", py: 1 }}>
                {midEnds.map((mid, i) => (
                  <Box key={i} sx={{ position: "absolute",
                    top: `${((i + 1) / (midEnds.length + 1)) * 100}%`,
                    left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <Box sx={{ width: "100%", height: "2px", bgcolor: "rgba(255,255,255,0.5)" }} />
                    <Typography sx={{ fontSize: 10, color: "white", fontWeight: 600 }}>{mid}</Typography>
                  </Box>
                ))}
                <Typography sx={{ fontSize: 11, fontWeight: 700, color: "white",
                  position: "absolute", bottom: 6 }}>{lastEnd}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
        <Box sx={{ display: "flex", justifyContent: "center", pt: 0.5 }}>
          <Typography sx={{ fontSize: 10, color: "#555", fontWeight: 500 }}>{etdLabel}</Typography>
        </Box>
      </Box>
    </Box>
  );
};

// ── Berth Position Tab ───────────────────────────────────────
const BerthPositionTab = ({ task }: { task: TimelineItem }) => {
  const { t } = useTranslation("common");
  return (
  <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
      {[
        ["Vessel Name",    task.vesName],
        ["Berth",          task.kdTo],
        ["Start Meter",    String(task.startMeter)],
        ["Vessel Length",  String(task.vesselLength) + " m"],
      ].map(([label, val]) => (
        <Box key={label}>
          <Typography sx={{ fontSize: 12, color: "#555", mb: 0.4 }}>{t(label)}</Typography>
          <TextField size="small" defaultValue={val} sx={{ ...fieldSx, width: 150 }} />
        </Box>
      ))}
    </Box>
    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
      {[
        ["Ship Direction",      "Starboard"],
        ["Arrival Draft (m)",   String(task.arrivalDraft   ?? "")],
        ["Departure Draft (m)", String(task.departureDraft ?? "")],
      ].map(([label, val]) => (
        <Box key={label}>
          <Typography sx={{ fontSize: 12, color: "#555", mb: 0.4 }}>{t(label)}</Typography>
          <TextField size="small" defaultValue={val} sx={{ ...fieldSx, width: 150 }} />
        </Box>
      ))}
    </Box>
  </Box>
  );
};

// ── Arrival & Departure Tab ──────────────────────────────────
const ArrivalDepartureTab = ({ task }: { task: TimelineItem }) => {
  const fmt     = (d: Date) => `${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`;
  const fmtTime = (d: Date) => `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
  const sd = fmt(new Date(task.reqStartTs));
  const st = fmtTime(new Date(task.reqStartTs));
  const ed = fmt(new Date(task.reqEndTs));
  const et = fmtTime(new Date(task.reqEndTs));
  const [vals, setVals] = useState({
    etbDate: sd, etbTime: st, etdDate: ed, etdTime: et,
    atbDate: sd, atbTime: st, atdDate: ed, atdTime: et,
  });
  const set = (k: keyof typeof vals) => (v: string) => setVals(p => ({ ...p, [k]: v }));
  const { t } = useTranslation("common");
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pt: 1 }}>
      {[
        { label: "ETB (Estimated Time Berth)",     dk: "etbDate" as const, tk: "etbTime" as const },
        { label: "ETD (Estimated Time Departure)", dk: "etdDate" as const, tk: "etdTime" as const },
        { label: "ATB (Actual Time Berth)",        dk: "atbDate" as const, tk: "atbTime" as const },
        { label: "ATD (Actual Time Departure)",    dk: "atdDate" as const, tk: "atdTime" as const },
      ].map(({ label, dk, tk }) => (
        <Box key={label}>
          <Typography sx={{ fontSize: 12, color: "#555", mb: 0.4 }}>{t(label)}</Typography>
          <Box sx={{ display: "flex", gap: 1 }}>
            <DateInput value={vals[dk]} onChange={set(dk)} />
            <TimeInput value={vals[tk]} onChange={set(tk)} />
          </Box>
        </Box>
      ))}
    </Box>
  );
};

// ── Moves Tab ────────────────────────────────────────────────
const MovesTab = ({ task }: { task: TimelineItem }) => {
  const { t } = useTranslation("common");
  return (
  <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
      {[
        ["Discharges",  "400"],
        ["Loads",       "400"],
        ["Restows",     "400"],
        ["Total Moves", String(task.moves ?? 0)],
      ].map(([label, val]) => (
        <Box key={label}>
          <Typography sx={{ fontSize: 12, color: "#555", mb: 0.4 }}>{t(label)}</Typography>
          <TextField size="small" defaultValue={val} sx={{ ...fieldSx, width: 120 }} />
        </Box>
      ))}
    </Box>
    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
      {[
        ["CMPH", String(task.cmph      ?? "")],
        ["CI",   String(task.craneLift ?? "")],
        ["BMPH", String(task.bmph      ?? "")],
      ].map(([label, val]) => (
        <Box key={label}>
          <Typography sx={{ fontSize: 12, color: "#555", mb: 0.4 }}>{t(label)}</Typography>
          <TextField size="small" defaultValue={val} sx={{ ...fieldSx, width: 120 }} />
        </Box>
      ))}
    </Box>
  </Box>
  );
};

// ── Comments Tab ─────────────────────────────────────────────
const CommentsTab = () => {
  const { t } = useTranslation("common");
  return (
  <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
    <Typography sx={{ fontSize: 13, color: "#666" }}>{t("Add notes or remarks for this vessel visit.")}</Typography>
    <TextField multiline rows={6} placeholder={t("Enter comments here...")} fullWidth
      sx={{ "& .MuiOutlinedInput-root": { fontSize: 13, bgcolor: "white",
        "& fieldset": { borderColor: "#ccc" }, "&:hover fieldset": { borderColor: "#999" } } }}
    />
  </Box>
  );
};

// ════════════════════════════════════════════════════════════
//  TASK — desain crane tetap, tidak berubah
// ════════════════════════════════════════════════════════════
const Task = React.memo(({
  task, leftPercent, widthPercent, topPx, heightPx,
  buffer7mPercent, getStatusColor, getDayAbbreviation, onDoubleClick,
}: {
  task: TimelineItem;
  leftPercent: number; widthPercent: number;
  topPx: number; heightPx: number; buffer7mPercent: number;
  getStatusColor:     (s: string) => string;
  getDayAbbreviation: (d: Date)   => string;
  onDoubleClick: (task: TimelineItem) => void;
}) => {
  const taskEnd  = new Date(task.reqEndTs);
  const etcLabel = `ETC: ${taskEnd.getHours().toString().padStart(2,"0")}:${taskEnd.getMinutes().toString().padStart(2,"0")}`;
  const totalLeft = leftPercent - buffer7mPercent;
  const totalW    = widthPercent + buffer7mPercent * 2;
  const bufFrac   = buffer7mPercent / totalW;
  const craneArea = task.gangNumbers.length * 10;

  return (
    <Box sx={{
      position: "absolute",
      left: `${totalLeft}%`, width: `${totalW}%`,
      top: `${topPx}px`, height: `${heightPx}px`,
      zIndex: 10, userSelect: "none",
    }}>
      {/* Left buffer */}
      <Box sx={{ position:"absolute", left:0, width:`${bufFrac*100}%`, top:0, height:"100%",
        backgroundColor:"#BDBDBD", borderRadius:"4px 0 0 4px", pointerEvents:"none", opacity:0.7 }} />
      {/* Right buffer */}
      <Box sx={{ position:"absolute", right:0, width:`${bufFrac*100}%`, top:0, height:"100%",
        backgroundColor:"#BDBDBD", borderRadius:"0 4px 4px 0", pointerEvents:"none", opacity:0.7 }} />
      {/* Main box */}
      <Box
        onDoubleClick={() => onDoubleClick(task)}
        sx={{
          position: "absolute",
          left: `${bufFrac*100}%`, right: `${bufFrac*100}%`,
          top: 0, height: "100%",
          overflow: "hidden", cursor: "pointer",
          backgroundColor: "#FFFFFF",
          boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
          display: "flex", flexDirection: "row", alignItems: "stretch",
          "&:hover": { boxShadow: "0 3px 8px rgba(0,0,0,0.25)", bgcolor: "#f0f8ff" },
          "&:active": { bgcolor: "#e3f2fd" },
        }}
      >
        {/* Left: vessel name + ETC */}
        <Box sx={{ flex:1, minWidth:0, padding:"3px 4px 4px 5px",
          display:"flex", flexDirection:"column", justifyContent:"flex-start", overflow:"hidden" }}>
          <Typography sx={{ fontWeight:"normal", fontSize:"0.7rem", lineHeight:1.3,
            color:"#000", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            {task.vesName}
          </Typography>
          <Typography sx={{ fontWeight:"bold", fontSize:"0.62rem", lineHeight:1.3,
            color:"#333", whiteSpace:"nowrap" }}>
            {etcLabel}
          </Typography>
        </Box>
        {/* Right: crane color bars */}
        <Box sx={{ width:`${craneArea}px`, minWidth:`${craneArea}px`, height:"100%",
          display:"flex", flexDirection:"row", flexShrink:0,
          paddingTop:"5px", paddingBottom:"5px", paddingRight:"3px", boxSizing:"border-box" }}>
          {task.gangNumbers.map((_, idx) => (
            <Box key={idx} sx={{
              flex:1, height:"100%",
              backgroundColor: CRANE_COLORS[idx % CRANE_COLORS.length],
              marginLeft: idx > 0 ? "2px" : 0,
              borderRadius: "1px", position:"relative",
              display:"flex", alignItems:"flex-end", justifyContent:"center",
            }}>
              {idx === 0 && (
                <Box sx={{ width:0, height:0,
                  borderLeft:"3px solid transparent", borderRight:"3px solid transparent",
                  borderBottom:"4px solid #333",
                  position:"absolute", bottom:2, left:"50%", transform:"translateX(-50%)" }} />
              )}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
});
Task.displayName = "Task";

// ════════════════════════════════════════════════════════════
//  GANG CALC HELPER
// ════════════════════════════════════════════════════════════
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

// ════════════════════════════════════════════════════════════
//  DAY ROW — desain dari GraphManageBerth
// ════════════════════════════════════════════════════════════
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
  getGangAValue, getU4Value, getN4Value,
  onTaskDoubleClick,
}: DayRowProps) => {
  const isTodayDate = isToday(date);
  const dayLabel    = formatDayDate(date);

  const visibleGroups = useMemo(
    () => groups.filter(g => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup]
  );

  const groupElRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const setGroupRef = useCallback(
    (id: string) => (el: HTMLDivElement | null) => {
      if (el) groupElRefs.current.set(id, el);
      else    groupElRefs.current.delete(id);
    }, []
  );

  const gangBPerRow = useMemo(() => calcGangBPerRow(tasks), [tasks]);

  return (
    <Box sx={{
      display: "flex",
      height: `${ROW_HEIGHT * MAX_ROWS}px`,
      minHeight: `${ROW_HEIGHT * MAX_ROWS}px`,
      boxSizing: "border-box",
      borderBottom: dayIndex < totalDays - 1 ? "2px solid #777777" : "1px solid #f0f0f0",
      // Warna TODAY sesuai GraphManageBerth (ungu)
      backgroundColor: isTodayDate ? TODAY_BG : "transparent",
      position: "relative",
      "&::before": isTodayDate ? {
        content: '""', position: "absolute", left: 0, top: 0, bottom: 0,
        width: "4px", backgroundColor: TODAY_COLOR, zIndex: 1,
      } : {},
    }}>

      {/* ── Date label — kiri, vertikal (sama persis GraphManageBerth) ── */}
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
            backgroundColor: TODAY_COLOR,
            borderRadius: "50%",
          }} />
        )}
        <Typography variant="caption" sx={{
          fontWeight: "bold", fontSize: "0.75rem", lineHeight: 1.1,
          color: isTodayDate ? TODAY_COLOR : "inherit",
        }}>
          {dayLabel}
        </Typography>
      </Box>

      {/* ── Gang labels ── */}
      <Box sx={{
        width: "80px",
        flexShrink: 0,
        borderRight: "2px solid #aaaaaa",
        position: "relative",
        boxSizing: "border-box",
        "&::after": dayIndex < totalDays - 1 ? {
          content: '""', position: "absolute", bottom: "-2px", left: 0, right: 0,
          height: "2px", backgroundColor: "#777777", zIndex: 2,
        } : {},
      }}>
        <Box sx={{ position: "relative", height: `${ROW_HEIGHT * MAX_ROWS}px`, boxSizing: "border-box" }}>
          <Box sx={{ position: "absolute", left: 0, width: "50%", height: "100%" }}>
            {Array.from({ length: 3 }, (_, i) => (
              <Box key={i} sx={{
                height: `${(ROW_HEIGHT * MAX_ROWS) / 3}px`,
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
          <Box sx={{ position: "absolute", right: 0, width: "50%", height: "100%" }}>
            {Array.from({ length: MAX_ROWS }, (_, i) => {
              const val = gangBPerRow[i];
              return (
                <Box key={i} sx={{
                  height: `${ROW_HEIGHT}px`,
                  boxSizing: "border-box",
                  borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
                  backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Typography variant="caption" sx={{ fontWeight: "bold",
                    color: val === 0 ? "#ccc" : "#555", fontSize: "0.6rem" }}>
                    {val}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      {/* ── Berth columns ── */}
      <Box sx={{ flex: 1, display: "flex", borderRight: "2px solid #aaaaaa", overflow: "hidden" }}>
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
            let adjLeft       = actualStart;
            adjLeft = Math.max(buffer7mPercent, Math.min(adjLeft, 100 - actualWidth - buffer7mPercent));
            return {
              task: { ...task, gangNumbers: task.gangNumbers.slice(0, clamp) },
              leftPercent: adjLeft, widthPercent: actualWidth,
              topPx, heightPx, buffer7mPercent,
            };
          });

          return (
            <Box
              key={group.id}
              ref={setGroupRef(group.id)}
              sx={{
                flex: 1, position: "relative",
                borderRight: "1px solid #dddddd",
                "&:last-child": { borderRight: "none" },
                overflow: "visible",
                height: `${ROW_HEIGHT * MAX_ROWS}px`,
                boxSizing: "border-box",
              }}
            >
              {Array.from({ length: MAX_ROWS }, (_, i) => (
                <Box key={i} sx={{
                  height: `${ROW_HEIGHT}px`,
                  boxSizing: "border-box",
                  borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
                  backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
                }} />
              ))}
              {layoutTasks.map(({ task, leftPercent, widthPercent, topPx, heightPx }) => (
                <Task
                  key={task.id}
                  task={task}
                  leftPercent={leftPercent} widthPercent={widthPercent}
                  topPx={topPx} heightPx={heightPx}
                  buffer7mPercent={buffer7mPercent}
                  getStatusColor={getStatusColor}
                  getDayAbbreviation={getDayAbbreviation}
                  onDoubleClick={onTaskDoubleClick}
                />
              ))}
            </Box>
          );
        })}
      </Box>

      {/* ── UA Column (desain GraphManageBerth) ── */}
      <Box sx={{
        flexShrink: 0,
        boxSizing: "border-box",
        position: "relative",
        "&::after": dayIndex < totalDays - 1 ? {
          content: '""', position: "absolute", bottom: "-2px", left: 0, right: 0,
          height: "2px", backgroundColor: "#777777", zIndex: 2,
        } : {},
      }}>
        <Box sx={{
          width: `${UA_COL_WIDTH}px`,
          minWidth: `${UA_COL_WIDTH}px`,
          flexShrink: 0,
          borderRight: "2px solid #aaaaaa",
          position: "relative",
          height: `${ROW_HEIGHT * MAX_ROWS}px`,
          boxSizing: "border-box",
          bgcolor: "transparent",
        }}>
          {Array.from({ length: MAX_ROWS }, (_, i) => (
            <Box key={i} sx={{
              height: `${ROW_HEIGHT}px`,
              boxSizing: "border-box",
              borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
              backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
            }} />
          ))}
        </Box>
      </Box>

      {/* ── N4 column ── */}
      <Box sx={{
        width: "35px",
        flexShrink: 0,
        borderRight: "2px solid #aaaaaa",
        boxSizing: "border-box",
        position: "relative",
        "&::after": dayIndex < totalDays - 1 ? {
          content: '""', position: "absolute", bottom: "-2px", left: 0, right: 0,
          height: "2px", backgroundColor: "#777777", zIndex: 2,
        } : {},
      }}>
        {Array.from({ length: MAX_ROWS }, (_, i) => {
          const val = getN4Value(i * HOURS_PER_ROW);
          return (
            <Box key={i} sx={{
              height: `${ROW_HEIGHT}px`,
              boxSizing: "border-box",
              borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
              backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {val && <Typography variant="caption" sx={{ fontSize: "0.5rem", color: "#ccc" }}>{val}</Typography>}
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

// ════════════════════════════════════════════════════════════
//  FOOTER BERTH BOX
// ════════════════════════════════════════════════════════════
const HeaderBerthBox = React.memo(({ group }: { group: TimelineGroup }) => (
  <Box sx={{
    flex: 1, borderRight: "1px solid #ddd", p: 0.5,
    display: "flex", flexDirection: "column",
    justifyContent: "space-between", alignItems: "center",
    "&:last-child": { borderRight: "none" },
    position: "relative",
  }}>
    <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.7rem", mb: 0.5 }}>
      {group.title}
    </Typography>
    <Box sx={{ position: "relative", width: "100%", flex: 1, overflow: "hidden" }}>
      {group.meterMarkings.map((meter, idx) => {
        const minM    = group.meterMarkings[0];
        const maxM    = group.meterMarkings[group.meterMarkings.length - 1];
        const leftPct = ((meter - minM) / (maxM - minM)) * 100;
        const isFirst = idx === 0;
        const isLast  = idx === group.meterMarkings.length - 1;
        const xform   = isFirst ? "translateY(-50%)" : isLast ? "translate(-100%,-50%)" : "translate(-50%,-50%)";
        return (
          <Box key={idx} sx={{
            position: "absolute", left: `${leftPct}%`, top: "50%", transform: xform,
            display: "flex", flexDirection: "column",
            alignItems: isFirst ? "flex-start" : isLast ? "flex-end" : "center", gap: 0.3,
          }}>
            <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.65rem",
              color: "text.secondary", whiteSpace: "nowrap" }}>{meter}</Typography>
            <Box sx={{ width: "4px", height: "4px", backgroundColor: "text.secondary", borderRadius: "50%" }} />
          </Box>
        );
      })}
    </Box>
  </Box>
));
HeaderBerthBox.displayName = "HeaderBerthBox";

// ════════════════════════════════════════════════════════════
//  STATIC MOCK DATA
// ════════════════════════════════════════════════════════════
const dockMeterData: { [key: string]: number[] } = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
  "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
};

// ════════════════════════════════════════════════════════════
//  MAIN — GraphCraneManageTop
// ════════════════════════════════════════════════════════════
const GraphCraneManageTop: React.FC<GraphCraneManageProps> = ({ viewMode }) => {
  const { t } = useTranslation("common");
  const [tasks,      setTasks]      = useState<TimelineItem[]>([]);
  const [groups,     setGroups]     = useState<TimelineGroup[]>([]);
  const [selectedGroup]             = useState<string | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);
  const [dateRange,  setDateRange]  = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState(-1);
  const [scrollTop,  setScrollTop]  = useState(0);

  // ── Popup state ──────────────────────────────────────────
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupTask, setPopupTask] = useState<TimelineItem | null>(null);

  const handleTaskDoubleClick = useCallback((task: TimelineItem) => {
    setPopupTask(task);
    setPopupOpen(true);
  }, []);

  const handlePopupClose = useCallback(() => {
    setPopupOpen(false);
  }, []);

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

  // ── Pure helpers ─────────────────────────────────────────
  const formatDayDate = useCallback((d: Date) => {
    const days   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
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

  const generateDateRange = useCallback(()=>{
    const dates:Date[] = [];
    const start  = new Date(new Date().getFullYear()-1, 0, 1);
    const end    = new Date(new Date().getFullYear()+1, 11, 31);
    const today  = new Date();
    let todayIdx = -1;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate()+1)) {
      const curr = new Date(d);
      dates.push(curr);
      if (curr.toDateString()===today.toDateString()) todayIdx = dates.length-1;
    }
    setDateRange(dates);
    setTodayIndex(todayIdx);
  },[]);

  // ── Scroll awal: hari ini di bagian bawah viewport ───────
  useEffect(()=>{
    if (!isLoading && todayIndex !== -1 && timelineRef.current) {
      setTimeout(()=>{
        const containerHeight = timelineRef.current!.clientHeight;
        timelineRef.current?.scrollTo({
          top: (todayIndex + 1) * ROW_HEIGHT_TOTAL - containerHeight + ROW_HEIGHT_TOTAL / 2,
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
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Paper sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden", maxHeight: "calc(100vh - 160px)" }}>
        {/* ── Header (desain GraphManageBerth) ── */}
        <Box sx={{
          display: "flex",
          backgroundColor: "#f5f5f5",
          borderBottom: "2px solid #aaaaaa",
          fontWeight: "bold",
          height: "80px",
          flexShrink: 0,
          mr: "8px",
        }}>
          {/* Header — Date spacer */}
          <Box sx={{ width: "30px", flexShrink: 0, boxSizing: "border-box" }} />

          {/* Header — Gang header */}
          <Box sx={{
            width: "80px", flexShrink: 0,
            borderRight: "2px solid #aaaaaa",
            borderLeft: "2px solid #aaaaaa",
            display: "flex", flexDirection: "column",
            boxSizing: "border-box",
          }}>
            <Box sx={{ borderBottom: "2px solid #aaaaaa", p: 1, flex: 1,
              display: "flex", alignItems: "center", justifyContent: "center" }}>{t("Gangs")}</Box>
              <Box sx={{ display: "flex", flex: 1 }}>
              <Box sx={{ flex: 1, p: 0.5, borderRight: "2px solid #aaaaaa",
                display: "flex", alignItems: "center", justifyContent: "center" }}>{t("Hrs")}</Box>
              <Box sx={{ flex: 1, p: 0.5, display: "flex", alignItems: "center", justifyContent: "center" }}>B</Box>
            </Box>
          </Box>

          {/* Header — Berth meter labels */}
          <Box sx={{ flex: 1, display: "flex", borderRight: "2px solid #aaaaaa" }}>
            {visibleGroups.map(group => <HeaderBerthBox key={group.id} group={group} />)}
          </Box>

          {/* Header — UA */}
          <Box sx={{
            width: `${UA_COL_WIDTH}px`,
            minWidth: `${UA_COL_WIDTH}px`,
            flexShrink: 0,
            borderRight: "2px solid #aaaaaa",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            gap: "2px",
            bgcolor: "#f5f5f5",
            boxSizing: "border-box",
          }}>
            <Typography sx={{ fontSize: "0.8rem", fontWeight: 700 }}>UA</Typography>
            <Typography sx={{ fontSize: "0.65rem", fontWeight: 600 }}>0</Typography>
          </Box>

          {/* Header — N4 */}
          <Box sx={{
            width: "35px", flexShrink: 0,
            borderRight: "2px solid #aaaaaa",
            p: 1, display: "flex",
            alignItems: "center", justifyContent: "center",
            boxSizing: "border-box",
          }}>N4</Box>
        </Box>
        
        <Box
          ref={timelineRef}
          onScroll={handleScroll}
          sx={{
            flex: 1, overflow: "auto", minHeight: 0, maxHeight: "calc(100vh - 240px)",
            position: "relative",
            "&::-webkit-scrollbar": { width: "8px" },
            "&::-webkit-scrollbar-track": { background: "#f1f1f1" },
            "&::-webkit-scrollbar-thumb": { background: "#c1c1c1", borderRadius: "4px" },
            "&::-webkit-scrollbar-thumb:hover": { background: "#a8a8a8" },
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
              getStatusColor={getStatusColor}
              getDayAbbreviation={getDayAbbreviation}
              formatDayDate={formatDayDate}
              isToday={isToday}
              getGangAValue={getGangAValue}
              getU4Value={getU4Value}
              getN4Value={getN4Value}
              onTaskDoubleClick={handleTaskDoubleClick}
            />
          ))}

          {/* Spacer bawah */}
          <Box sx={{ height: (dateRange.length - visibleEnd) * ROW_HEIGHT_TOTAL }} />
        </Box>
      </Paper>

      {/* Detail Popup */}
      <DetailGraphPopupPage
        open={popupOpen}
        onClose={handlePopupClose}
        task={popupTask}
      />
    </Box>
  );
};

export default GraphCraneManageTop;