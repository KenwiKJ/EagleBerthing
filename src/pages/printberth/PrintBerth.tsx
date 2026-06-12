import React, { useState, useCallback, memo } from "react";
import { useTranslation } from "react-i18next";
import {
  Box, Button, Checkbox, Dialog, DialogContent, DialogTitle,
  Divider, FormControlLabel, IconButton, Radio, RadioGroup,
  TextField, Typography, FormControl, FormGroup,
  InputAdornment, Popover, Paper,
} from "@mui/material";
import CloseIcon         from "@mui/icons-material/Close";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon    from "@mui/icons-material/AccessTime";
import ChevronRightIcon  from "@mui/icons-material/ChevronRight";
import ChevronLeftIcon   from "@mui/icons-material/ChevronLeft";
import { generateBerthPDF } from "../generatepdf/generateBerthPDF";
import { generateBerthBottomPDF } from "../generatepdf/generateBerthBotPDF";
import { generateBerthLeftPDF } from "../generatepdf/generateBerthLeftPDF";
import { generateBerthRightPDF } from "../generatepdf/generateBerthRightPDF";
import { generateBerthExcel } from "../generateexcel/generateBerthExcel";
import { generateBerthBotExcel } from "../generateexcel/generateBerthBotExcel";
import { generateBerthLeftExcel } from "../generateexcel/generateBerthLeftExcel";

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

// ─── Types ────────────────────────────────────────────────────────────────────

type PrintMode = "actual-table" | "actual-graph";
interface ColumnOption { id: string; label: string; }

const INITIAL_LEFT: ColumnOption[] = [
  { id: "atb",               label: "ATB" },
  { id: "atc",               label: "ATC" },
  { id: "atd",               label: "ATD" },
  { id: "comments",          label: "Comments" },
  { id: "etb-diff-proforma", label: "ETB Diff Proforma" },
  { id: "etc",               label: "ETC" },
  { id: "etd-diff-proforma", label: "ETD Diff Proforma" },
  { id: "ets",               label: "ETS" },
  { id: "next-port",         label: "Next Port" },
  { id: "previous-port",     label: "Previous Port" },
  { id: "service-code",      label: "Service Code" },
  { id: "service-dir",       label: "Service Dir." },
  { id: "service-name",      label: "Service Name" },
  { id: "ship-draft",        label: "Ship Draft" },
];

const INITIAL_RIGHT: ColumnOption[] = [
  { id: "status",          label: "Status" },
  { id: "vessel-name",     label: "Vessel Name" },
  { id: "vessel-type",     label: "Vessel Type" },
  { id: "carrier-name",    label: "Carrier Name" },
  { id: "section",         label: "Section" },
  { id: "stop-nbr",        label: "Stop Nbr." },
  { id: "etb",             label: "ETB" },
  { id: "etd",             label: "ETD" },
  { id: "ci",              label: "CI" },
  { id: "cmph",            label: "CMPH" },
  { id: "bmph",            label: "BMPH" },
  { id: "load-moves",      label: "Load Moves" },
  { id: "discharge-moves", label: "Discharge Moves" },
  { id: "restow-moves",    label: "Restow Moves" },
];

const TERMINAL_SECTIONS: ColumnOption[] = [
  { id: "berth-east-2", label: "Berth East #2" },
  { id: "berth-east-1", label: "Berth East #1" },
  { id: "unallocated",  label: "Unallocated" },
];
const VESSEL_TYPES: ColumnOption[]   = [{ id: "ship",  label: "Ship"  }, { id: "barge", label: "Barge" }];
const VISIT_STATUSES: ColumnOption[] = [{ id: "departed", label: "Departed" }, { id: "working", label: "Working" }, { id: "planned", label: "Planned" }];

// ─── Design tokens ────────────────────────────────────────────────────────────

const H           = 38;
const RADIUS      = "9px";
const FONT_SIZE   = 12;
const FONT_W      = 500;
const TRANS       = "background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease";
const LIST_HEIGHT = 380;

const labelSx = {
  fontSize: 10.5,
  color: "#6b7280",
  mb: 0.3,
  display: "block",
  fontWeight: 500,
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    height: H,
    fontSize: FONT_SIZE,
    fontWeight: FONT_W,
    bgcolor: "white",
    borderRadius: RADIUS,
    transition: TRANS,
    cursor: "pointer",
    "& fieldset": { borderColor: "#e0e0e0", borderWidth: "1.5px" },
    "&:hover fieldset": { borderColor: "#9ca3af" },
    "&.Mui-focused fieldset": {
      borderColor: "#9ca3af",
      boxShadow: "0 0 0 3px rgba(124,58,237,0.08)",
    },
  },
  "& .MuiInputBase-input": {
    py: "8px",
    px: 1.25,
    fontSize: FONT_SIZE,
    color: "#374151",
    cursor: "pointer",
  },
};

// ─── Calendar helpers ─────────────────────────────────────────────────────────

const MONTHS    = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS      = ["Su","Mo","Tu","We","Th","Fr","Sa"];
const YEAR_PAGE = 12;

const parseDate   = (s: string) => { const [m,d,y] = s.split("/").map(Number); return (!m||!d||!y) ? new Date() : new Date(y,m-1,d); };
const formatDate  = (d: Date)   => `${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`;
const jsDateToStr = (d: Date)   => formatDate(d);

// ─── MiniCalendar ─────────────────────────────────────────────────────────────

const MiniCalendar = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const current = parseDate(value);
  const today   = new Date();
  const [viewYear,  setViewYear]  = useState(current.getFullYear());
  const [viewMonth, setViewMonth] = useState(current.getMonth());
  const [mode,      setMode]      = useState<"day"|"month"|"year">("day");
  const [yearStart, setYearStart] = useState(() => Math.floor(current.getFullYear()/YEAR_PAGE)*YEAR_PAGE);

  const handlePrev = () => {
    if (mode==="day")   { viewMonth===0 ? (setViewMonth(11),setViewYear(y=>y-1)) : setViewMonth(m=>m-1); }
    if (mode==="month") setViewYear(y=>y-1);
    if (mode==="year")  setYearStart(s=>s-YEAR_PAGE);
  };
  const handleNext = () => {
    if (mode==="day")   { viewMonth===11 ? (setViewMonth(0),setViewYear(y=>y+1)) : setViewMonth(m=>m+1); }
    if (mode==="month") setViewYear(y=>y+1);
    if (mode==="year")  setYearStart(s=>s+YEAR_PAGE);
  };

  const headerLabel = mode==="day" ? `${MONTHS[viewMonth]} ${viewYear}` : mode==="month" ? `${viewYear}` : `${yearStart} – ${yearStart+YEAR_PAGE-1}`;
  const firstDay    = new Date(viewYear,viewMonth,1).getDay();
  const daysInMonth = new Date(viewYear,viewMonth+1,0).getDate();
  const cells: (number|null)[] = [...Array(firstDay).fill(null), ...Array.from({length:daysInMonth},(_,i)=>i+1)];
  while (cells.length%7!==0) cells.push(null);

  const isSelected = (d: number) => d===current.getDate() && viewMonth===current.getMonth() && viewYear===current.getFullYear();
  const isToday    = (d: number) => d===today.getDate()   && viewMonth===today.getMonth()   && viewYear===today.getFullYear();
  const gridSx = (active: boolean, accent?: boolean) => ({
    height:32, display:"flex", alignItems:"center", justifyContent:"center",
    borderRadius:1, fontSize:12, cursor:"pointer",
    color: active?"white": accent?"#6C3FC5":"#333",
    bgcolor: active?"#6C3FC5":"transparent",
    fontWeight: active||accent ? 700 : 400,
    "&:hover": !active ? {bgcolor:"#f0f0f0"} : {},
  });

  return (
    <Box sx={{ width:256, p:1.5, userSelect:"none" }}>
      <Box sx={{ display:"flex", alignItems:"center", justifyContent:"space-between", mb:0.8 }}>
        <IconButton size="small" onClick={handlePrev} sx={{p:0.2}}><ChevronLeftIcon sx={{fontSize:16}}/></IconButton>
        <Typography onClick={()=>setMode(m=>m==="day"?"month":m==="month"?"year":"day")}
          sx={{ fontSize:12, fontWeight:600, color:"#333", cursor:"pointer", display:"flex", alignItems:"center", gap:0.3, "&:hover":{color:"#6C3FC5"} }}>
          {headerLabel}<ChevronLeftIcon sx={{fontSize:11,transform:"rotate(-90deg)",opacity:0.4}}/>
        </Typography>
        <IconButton size="small" onClick={handleNext} sx={{p:0.2}}><ChevronRightIcon sx={{fontSize:16}}/></IconButton>
      </Box>
      {mode==="day" && <>
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",mb:0.5}}>
          {DAYS.map(d=><Typography key={d} sx={{fontSize:11,color:"#aaa",textAlign:"center",fontWeight:600}}>{d}</Typography>)}
        </Box>
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"2px"}}>
          {cells.map((day,idx)=>(
            <Box key={idx} onClick={()=>day&&onChange(formatDate(new Date(viewYear,viewMonth,day)))}
              sx={{ height:30,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:"50%",fontSize:12,
                cursor:day?"pointer":"default",
                color: isSelected(day!)?"white":isToday(day!)?"#6C3FC5":day?"#333":"transparent",
                bgcolor: isSelected(day!)?"#6C3FC5":"transparent",
                fontWeight: isSelected(day!)||isToday(day!)?700:400,
                "&:hover":day&&!isSelected(day)?{bgcolor:"#f0f0f0"}:{},
              }}>{day??""}</Box>
          ))}
        </Box>
      </>}
      {mode==="month" && (
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"4px"}}>
          {MONTHS.map((m,i)=>(
            <Box key={m} onClick={()=>{setViewMonth(i);setMode("day");}}
              sx={{...gridSx(i===viewMonth,i===today.getMonth()&&viewYear===today.getFullYear()),height:32,fontSize:12}}>{m}</Box>
          ))}
        </Box>
      )}
      {mode==="year" && (
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"4px"}}>
          {Array.from({length:YEAR_PAGE},(_,i)=>yearStart+i).map(y=>(
            <Box key={y} onClick={()=>{setViewYear(y);setMode("month");}}
              sx={{...gridSx(y===viewYear,y===today.getFullYear()),height:32,fontSize:12}}>{y}</Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

// ─── MiniTimePicker ───────────────────────────────────────────────────────────

const MiniTimePicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const [hh,mm] = value.split(":").map(Number);
  const [hour,  setHour]   = useState(isNaN(hh)?0:hh);
  const [minute,setMinute] = useState(isNaN(mm)?0:mm);
  const apply = (h:number,m:number) => onChange(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
  const chH = (d:number)=>{const h=(hour+d+24)%24;   setHour(h);   apply(h,minute);};
  const chM = (d:number)=>{const m=(minute+d+60)%60; setMinute(m); apply(hour,m);};

  const SpinBox=({val,onUp,onDown}:{val:number;onUp:()=>void;onDown:()=>void})=>(
    <Box sx={{display:"flex",flexDirection:"column",alignItems:"center",gap:0.2}}>
      <IconButton size="small" onClick={onUp}   sx={{p:0.3}}><ChevronLeftIcon sx={{fontSize:16,transform:"rotate(90deg)"}}/></IconButton>
      <Box sx={{width:38,height:34,display:"flex",alignItems:"center",justifyContent:"center",bgcolor:"#f5f5f5",border:"1px solid #ddd",borderRadius:1,fontSize:18,fontWeight:700,color:"#333"}}>
        {String(val).padStart(2,"0")}
      </Box>
      <IconButton size="small" onClick={onDown} sx={{p:0.3}}><ChevronLeftIcon sx={{fontSize:16,transform:"rotate(270deg)"}}/></IconButton>
    </Box>
  );

  return (
    <Box sx={{px:2,pt:1.5,pb:0.5,display:"flex",alignItems:"center",gap:1}}>
      <SpinBox val={hour}   onUp={()=>chH(1)}  onDown={()=>chH(-1)}/>
      <Typography sx={{fontSize:26,fontWeight:700,color:"#555",mb:0.3}}>:</Typography>
      <SpinBox val={minute} onUp={()=>chM(1)}  onDown={()=>chM(-1)}/>
    </Box>
  );
};

// ─── DateField ────────────────────────────────────────────────────────────────

const DateField = ({label,value,onChange,width}:{label?:React.ReactNode;value:string;onChange:(v:string)=>void;width?:number|string}) => {
  const [anchorEl,setAnchorEl] = useState<HTMLElement|null>(null);
  return (
    <Box>
      {label && <Typography sx={labelSx}>{label}</Typography>}
      <TextField value={value} size="small" onClick={e=>setAnchorEl(e.currentTarget)} onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx,...(width?{width}:{})}}
        InputProps={{endAdornment:<InputAdornment position="end"><CalendarTodayIcon sx={{fontSize:14,color:"#9ca3af"}}/></InputAdornment>}}
      />
      <Popover open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}} transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock sx={{mt:0.5,zIndex:10001}}>
        <Paper elevation={4}><MiniCalendar value={value} onChange={v=>{onChange(v);setAnchorEl(null);}}/></Paper>
      </Popover>
    </Box>
  );
};

// ─── TimeField ────────────────────────────────────────────────────────────────

const TimeField = ({label,value,onChange,width}:{label?:React.ReactNode;value:string;onChange:(v:string)=>void;width?:number|string}) => {
  const { t } = useTranslation("common");
  const [anchorEl,setAnchorEl] = useState<HTMLElement|null>(null);
  return (
    <Box>
      {label && <Typography sx={labelSx}>{label}</Typography>}
      <TextField value={value} size="small" onClick={e=>setAnchorEl(e.currentTarget)} onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx,...(width?{width}:{})}}
        InputProps={{endAdornment:<InputAdornment position="end"><AccessTimeIcon sx={{fontSize:14,color:"#9ca3af"}}/></InputAdornment>}}
      />
      <Popover open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}} transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock sx={{mt:0.5,zIndex:10001}}>
        <Paper elevation={4}>
          <MiniTimePicker value={value} onChange={onChange}/>
          <Box sx={{display:"flex",justifyContent:"flex-end",px:1.5,pb:1.5}}>
            <Button size="small" onClick={()=>setAnchorEl(null)} sx={{fontSize:12,textTransform:"none",minWidth:0,fontWeight:600}}>{t("Done")}</Button>
          </Box>
        </Paper>
      </Popover>
    </Box>
  );
};

// ─── ColumnList ───────────────────────────────────────────────────────────────

const ColumnList = memo(({ items, checked, onToggle }: {
  items: ColumnOption[]; checked: Set<string>; onToggle: (id: string) => void;
}) => {
  const { t } = useTranslation("common");
  return (
  <Box sx={{
    flex: 1, height: LIST_HEIGHT,
    border: "1.5px solid #e5e7eb", borderRadius: RADIUS,
    bgcolor: "white", overflowY: "auto", p: "4px 6px", boxSizing: "border-box",
    "&::-webkit-scrollbar": { width: "4px" },
    "&::-webkit-scrollbar-thumb": { bgcolor: "#d1d5db", borderRadius: "4px" },
  }}>
    {items.length === 0
      ? <Box sx={{ height:"100%", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <Typography sx={{ fontSize:13, color:"#d1d5db", fontStyle:"italic" }}>{t("Empty")}</Typography>
        </Box>
      : items.map(item => (
          <FormControlLabel
            key={item.id}
            control={
              <Checkbox size="small" checked={checked.has(item.id)} onChange={()=>onToggle(item.id)}
                sx={{ py:0.25, px:0.6, "& .MuiSvgIcon-root":{fontSize:17}, color:"#9ca3af", "&.Mui-checked":{color:"#6C3FC5"} }}
              />
            }
            label={<Typography sx={{ fontSize:FONT_SIZE, color:"#374151" }}>{t(item.label)}</Typography>}
            sx={{ mx:0, my:"3px", display:"flex", alignItems:"center" }}
          />
        ))
    }
  </Box>
  );
});
ColumnList.displayName = "ColumnList";

// ─── FilterBox ────────────────────────────────────────────────────────────────

const FilterBox = ({ title, items, checked, onToggle }: {
  title: string; items: ColumnOption[]; checked: Set<string>; onToggle: (id: string) => void;
}) => {
  const { t } = useTranslation("common");
  return (
  <Box>
    <Typography sx={{ ...labelSx, mb: 0.8 }}>{t(title)}</Typography>
    <Box sx={{ border:"1.5px solid #e5e7eb", borderRadius:RADIUS, bgcolor:"white", p:"4px 6px" }}>
      <FormGroup>
        {items.map(item => (
          <FormControlLabel
            key={item.id}
            control={
              <Checkbox size="small" checked={checked.has(item.id)} onChange={()=>onToggle(item.id)}
                sx={{ py:0.25, px:0.6, "& .MuiSvgIcon-root":{fontSize:17}, color:"#9ca3af", "&.Mui-checked":{color:"#6C3FC5"} }}
              />
            }
            label={<Typography sx={{ fontSize:FONT_SIZE, color:"#374151" }}>{t(item.label)}</Typography>}
            sx={{ mx:0, my:"3px", display:"flex", alignItems:"center" }}
          />
        ))}
      </FormGroup>
    </Box>
  </Box>
  );
};

// ─── PrintConfig ──────────────────────────────────────────────────────────────

export interface PrintConfig {
  mode: PrintMode;
  fromDate: string; fromTime: string;
  toDate: string;   toTime: string;
  leftColumns: string[]; rightColumns: string[];
  terminalSections: string[]; vesselTypes: string[]; visitStatuses: string[];
}

interface PrintBerthPopUpProps {
  open: boolean;
  onClose: () => void;
  onContinue?: (config: PrintConfig) => void;
  graphPosition?: 'Top' | 'Right' | 'Bottom' | 'Left';
  tasks?: TimelineItem[];
}

const todayDate     = new Date();
const fiveDaysLater = new Date(todayDate);
fiveDaysLater.setDate(todayDate.getDate() + 5);

// ─── Continue button label helper ────────────────────────────────────────────

function getContinueLabel(mode: PrintMode): string {
  return mode === "actual-table" ? "Download Excel" : "Download PDF";
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const PrintBerthPopUp: React.FC<PrintBerthPopUpProps> = ({ open, onClose, onContinue, graphPosition = 'Bottom', tasks }) => {
  const { t } = useTranslation("common");
  const [mode,     setMode]     = useState<PrintMode>("actual-table");
  const [fromDate, setFromDate] = useState(jsDateToStr(todayDate));
  const [fromTime, setFromTime] = useState("01:14");
  const [toDate,   setToDate]   = useState(jsDateToStr(fiveDaysLater));
  const [toTime,   setToTime]   = useState("01:14");

  const [leftPool,  setLeftPool]  = useState<ColumnOption[]>(INITIAL_LEFT);
  const [rightPool, setRightPool] = useState<ColumnOption[]>(INITIAL_RIGHT);
  const [leftChecked,  setLeftChecked]  = useState<Set<string>>(new Set());
  const [rightChecked, setRightChecked] = useState<Set<string>>(new Set());

  const [terminalChecked,    setTerminalChecked]    = useState<Set<string>>(new Set(TERMINAL_SECTIONS.map(t=>t.id)));
  const [vesselTypeChecked,  setVesselTypeChecked]  = useState<Set<string>>(new Set(VESSEL_TYPES.map(v=>v.id)));
  const [visitStatusChecked, setVisitStatusChecked] = useState<Set<string>>(new Set(VISIT_STATUSES.map(v=>v.id)));

  const toggleSet = useCallback(
    (setter: React.Dispatch<React.SetStateAction<Set<string>>>) => (id: string) => {
      setter(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
    }, []
  );

  const handleAdd = useCallback(() => {
    if (leftChecked.size === 0) return;
    const toMove = leftPool.filter(c => leftChecked.has(c.id));
    setLeftPool(prev => prev.filter(c => !leftChecked.has(c.id)));
    setRightPool(prev => [...prev, ...toMove]);
    setLeftChecked(new Set());
  }, [leftPool, leftChecked]);

  const handleRemove = useCallback(() => {
    if (rightChecked.size === 0) return;
    const toMove = rightPool.filter(c => rightChecked.has(c.id));
    setRightPool(prev => prev.filter(c => !rightChecked.has(c.id)));
    setLeftPool(prev => [...prev, ...toMove]);
    setRightChecked(new Set());
  }, [rightPool, rightChecked]);

  // ─── Continue — dispatch ke Excel atau PDF sesuai mode ─────────────────────

  const handleContinue = useCallback(() => {
    const config: PrintConfig = {
      mode,
      fromDate, fromTime,
      toDate,   toTime,
      leftColumns:      leftPool.map(c => c.id),
      rightColumns:     rightPool.map(c => c.id),
      terminalSections: [...terminalChecked],
      vesselTypes:      [...vesselTypeChecked],
      visitStatuses:    [...visitStatusChecked],
    };

    if (mode === "actual-table") {
      if (graphPosition === 'Bottom') {
        generateBerthBotExcel(config, tasks);    // ← tambah tasks
      } else if (graphPosition === 'Left') {
        generateBerthLeftExcel(config, tasks);   // ← tambah tasks
      } else {
        generateBerthExcel(config, tasks);       // ← tambah tasks
      }
    } else {
      if (graphPosition === 'Bottom') {
        generateBerthBottomPDF(config, tasks);
      } else if (graphPosition === 'Left') {
        generateBerthLeftPDF(config, tasks);
      } else if (graphPosition === 'Right') {
        generateBerthRightPDF(config, tasks);
      } else {
        generateBerthPDF(config, tasks);
      }
    }

    onContinue?.(config);
  }, [
    mode, fromDate, fromTime, toDate, toTime,
    leftPool, rightPool,
    terminalChecked, vesselTypeChecked, visitStatusChecked,
    onContinue, tasks,  // ← pastikan tasks ada di sini
  ]);

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <Dialog open={open} onClose={onClose} maxWidth={false}
      PaperProps={{ sx: { width:960, maxWidth:"96vw", borderRadius:"16px", overflow:"hidden", boxShadow:"0 8px 32px rgba(0,0,0,0.18)" } }}
    >
      {/* ── Title ── */}
      <DialogTitle sx={{
        bgcolor: "#6C3FC5", color: "white",
        textAlign: "center", fontSize: 16, fontWeight: 600,
        py: 1.5, px: 3, position: "relative",
      }}>
        {t("Print")}
        <IconButton size="small" onClick={onClose}
          sx={{ color:"white", position:"absolute", right:16, top:"50%", transform:"translateY(-50%)", "&:hover":{bgcolor:"rgba(255,255,255,0.15)"} }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ bgcolor:"#fafafa", p:0 }}>
        <Box sx={{ px:6, py:3, display:"flex", flexDirection:"column", gap:2.5 }}>

          {/* ── Mode ── */}
          <FormControl>
            <RadioGroup row value={mode} onChange={e=>setMode(e.target.value as PrintMode)} sx={{ gap:4 }}>
              {[
                { value:"actual-table", label:"Actual Table (Excel)" },
                { value:"actual-graph", label:"Actual Graph (PDF)"   },
              ].map(opt=>(
                <FormControlLabel key={opt.value} value={opt.value}
                  control={<Radio size="small"/>}
                  label={<Typography sx={{fontSize:FONT_SIZE,fontWeight:FONT_W}}>{t(opt.label)}</Typography>}
                />
              ))}
            </RadioGroup>
          </FormControl>

          {/* ── From / To ── */}
          <Box sx={{ display:"flex", gap:4, flexWrap:"wrap" }}>
            <Box sx={{ display:"flex", flexDirection:"column", gap:0.5 }}>
              <Typography sx={{ ...labelSx, mb:0.2 }}>{t("From:")}</Typography>
              <Box sx={{ display:"flex", gap:1 }}>
                <DateField value={fromDate} onChange={setFromDate} width={150}/>
                <TimeField value={fromTime} onChange={setFromTime} width={100}/>
              </Box>
            </Box>
            <Box sx={{ display:"flex", flexDirection:"column", gap:0.5 }}>
              <Typography sx={{ ...labelSx, mb:0.2 }}>{t("To:")}</Typography>
              <Box sx={{ display:"flex", gap:1 }}>
                <DateField value={toDate} onChange={setToDate} width={150}/>
                <TimeField value={toTime} onChange={setToTime} width={100}/>
              </Box>
            </Box>
          </Box>

          {/* ── Main body ── */}
          <Box sx={{ display:"flex", gap:2.5 }}>

            {/* Column picker */}
            <Box sx={{ flex:1, display:"flex", flexDirection:"column", gap:1 }}>
              <Typography sx={labelSx}>{t("Select the columns to be printed")}</Typography>
              <Box sx={{ display:"flex", gap:1.5, alignItems:"stretch" }}>

                <ColumnList items={leftPool}  checked={leftChecked}  onToggle={toggleSet(setLeftChecked)}/>

                <Box sx={{ display:"flex", flexDirection:"column", justifyContent:"center", alignItems:"center", gap:1, flexShrink:0, height:LIST_HEIGHT }}>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={handleAdd}
                    disabled={leftChecked.size === 0}
                    endIcon={<ChevronRightIcon sx={{ fontSize: 14 }} />}
                    sx={{
                      textTransform: "none", fontSize: 13, fontWeight: FONT_W,
                      borderColor: "#e0e0e0", borderWidth: "2px", borderRadius: RADIUS,
                      color: "#374151", minWidth: 90, width: 90, height: 32, px: 1.5, transition: TRANS,
                      //                            ↑ tambah ini
                      "&:hover": { borderColor: "#9ca3af", bgcolor: "#f9fafb", borderWidth: "2px" },
                      "&.Mui-disabled": { borderColor: "#e0e0e0", color: "#d1d5db", borderWidth: "2px" },
                    }}
                  >
                    {t("Add")}
                  </Button>

                  <Button
                    variant="outlined"
                    size="small"
                    onClick={handleRemove}
                    disabled={rightChecked.size === 0}
                    startIcon={<ChevronLeftIcon sx={{ fontSize: 14 }} />}
                    sx={{
                      textTransform: "none", fontSize: 13, fontWeight: FONT_W,
                      borderColor: "#e0e0e0", borderWidth: "2px", borderRadius: RADIUS,
                      color: "#374151", minWidth: 90, width: 90, height: 32, px: 1.5, transition: TRANS,
                      //                            ↑ tambah ini
                      "&:hover": { borderColor: "#9ca3af", bgcolor: "#f9fafb", borderWidth: "2px" },
                      "&.Mui-disabled": { borderColor: "#e0e0e0", color: "#d1d5db", borderWidth: "2px" },
                    }}
                  >
                    {t("Remove")}
                  </Button>
                </Box>

                <ColumnList items={rightPool} checked={rightChecked} onToggle={toggleSet(setRightChecked)}/>
              </Box>
            </Box>

            <Divider orientation="vertical" flexItem sx={{ borderColor:"#e5e7eb" }}/>

            {/* Filter panel */}
            <Box sx={{ width:260, display:"flex", flexDirection:"column", gap:2 }}>
              <FilterBox title="Select the terminal sections to be printed"
                items={TERMINAL_SECTIONS} checked={terminalChecked} onToggle={toggleSet(setTerminalChecked)}/>
              <FilterBox title="Select the vessel types to be printed"
                items={VESSEL_TYPES} checked={vesselTypeChecked} onToggle={toggleSet(setVesselTypeChecked)}/>
              <FilterBox title="Select the vessel visit status to be printed"
                items={VISIT_STATUSES} checked={visitStatusChecked} onToggle={toggleSet(setVisitStatusChecked)}/>
            </Box>
          </Box>
        </Box>

        {/* ── Footer ── */}
        <Box sx={{ display:"flex", justifyContent:"flex-end", gap:1.5, px:4, py:2, bgcolor:"white", borderTop:"2px solid #e0e0e0" }}>
          <Button variant="outlined" onClick={onClose}
            sx={{ textTransform:"none", fontWeight:FONT_W, fontSize:FONT_SIZE, borderColor:"#e0e0e0", borderWidth:"2px", borderRadius:RADIUS, color:"#374151", px:3, height:H, transition:TRANS, "&:hover":{ borderColor:"#9ca3af", bgcolor:"#f9fafb", borderWidth:"2px" } }}>
            {t("Cancel")}
          </Button>
          <Button variant="contained" onClick={handleContinue}
            sx={{ textTransform:"none", fontWeight:600, fontSize:FONT_SIZE, px:3.5, height:H, borderRadius:RADIUS, background:"linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)", boxShadow:"0 2px 8px rgba(109,40,217,0.28)", "&:hover":{ opacity:0.92, boxShadow:"0 4px 14px rgba(109,40,217,0.38)" } }}>
            {t(getContinueLabel(mode))}
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default PrintBerthPopUp;