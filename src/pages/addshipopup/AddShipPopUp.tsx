import { useState, useCallback, memo } from "react";
import { useTranslation } from "react-i18next";
import {
  Box, Button,
  TextField, Select, MenuItem, FormControl, Typography, Divider,
  Radio, InputAdornment, Popover, Paper, IconButton,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ViewWeekIcon from "@mui/icons-material/ViewWeek";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

export interface TaskServiceData {
  serviceCode: string;
  serviceName: string;
  direction?: string;
  vesselType?: string;
  etbDate?: string;
  etbTime?: string;
  etdDate?: string;
  etdTime?: string;
  section?: string;
}

interface AddHovicPopUpProps {
  open: boolean;
  onClose: () => void;
  taskData?: TaskServiceData | null;
}

/* ── Design tokens ── */
const H         = 38;        // naik dari 34 → 38
const RADIUS    = "9px";
const FONT_SIZE = 12;        // turun dari 13 → 12
const FONT_W    = 500;
const TRANS     = "background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease";

/* ── Shared styles ── */
const labelSx = {
  fontSize: 10.5,            // turun dari 11 → 10.5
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

const selectSx = {
  height: H,
  fontSize: FONT_SIZE,
  fontWeight: FONT_W,
  color: "#374151",
  bgcolor: "white",
  borderRadius: RADIUS,
  transition: TRANS,
  "& fieldset": { borderColor: "#e0e0e0", borderWidth: "1.5px" },
  "&:hover fieldset": { borderColor: "#9ca3af" },
  "&.Mui-focused fieldset": {
    borderColor: "#9ca3af",
    boxShadow: "0 0 0 3px rgba(124,58,237,0.08)",
  },
  "& .MuiSelect-select": { py: "8px", px: 1.25 },
};

const selectMenuProps = {
  disablePortal: false,
  disableScrollLock: true,
  sx: { zIndex: 10002 },
  PaperProps: {
    sx: {
      border: "1.5px solid #e5e7eb",
      borderRadius: "10px",
      boxShadow: "0 8px 28px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)",
      py: "4px",
      "& .MuiMenuItem-root": {
        fontSize: FONT_SIZE,
        fontWeight: FONT_W,
        color: "#374151",
        px: 1.75,
        py: "7px",
        "&:hover": { bgcolor: "#f3f4f6" },
        "&.Mui-selected": { bgcolor: "#f3f4f6", "&:hover": { bgcolor: "#f3f4f6" } },
      },
    },
  },
};

/* ── Calendar helpers ── */
const MONTHS    = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS      = ["Su","Mo","Tu","We","Th","Fr","Sa"];
const YEAR_PAGE = 12;

const parseDate  = (s: string) => {
  const [m,d,y] = s.split("/").map(Number);
  return (!m||!d||!y) ? new Date() : new Date(y,m-1,d);
};
const formatDate = (d: Date) =>
  `${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`;

/* ── MiniCalendar ── */
const MiniCalendar = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const current  = parseDate(value);
  const today    = new Date();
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

  const headerLabel = mode==="day"
    ? `${MONTHS[viewMonth]} ${viewYear}`
    : mode==="month" ? `${viewYear}`
    : `${yearStart} – ${yearStart+YEAR_PAGE-1}`;

  const firstDay    = new Date(viewYear,viewMonth,1).getDay();
  const daysInMonth = new Date(viewYear,viewMonth+1,0).getDate();
  const cells: (number|null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({length:daysInMonth},(_,i)=>i+1),
  ];
  while (cells.length%7!==0) cells.push(null);

  const isSelected = (d: number) =>
    d===current.getDate() && viewMonth===current.getMonth() && viewYear===current.getFullYear();
  const isToday = (d: number) =>
    d===today.getDate() && viewMonth===today.getMonth() && viewYear===today.getFullYear();

  const gridSx = (active: boolean, accent?: boolean) => ({
    height:30, display:"flex", alignItems:"center", justifyContent:"center",
    borderRadius:1, fontSize:11.5, cursor:"pointer",
    color:  active?"white": accent?"#6C3FC5":"#333",
    bgcolor:active?"#6C3FC5":"transparent",
    fontWeight: active||accent ? 700 : 400,
    "&:hover": !active ? {bgcolor:"#f0f0f0"} : {},
  });

  return (
    <Box sx={{ width:248, p:1.5, userSelect:"none" }}>
      <Box sx={{ display:"flex", alignItems:"center", justifyContent:"space-between", mb:0.8 }}>
        <IconButton size="small" onClick={handlePrev} sx={{p:0.2}}>
          <ChevronLeftIcon sx={{fontSize:16}}/>
        </IconButton>
        <Typography
          onClick={()=>setMode(m=>m==="day"?"month":m==="month"?"year":"day")}
          sx={{ fontSize:11.5, fontWeight:600, color:"#333", cursor:"pointer", display:"flex", alignItems:"center", gap:0.3, "&:hover":{color:"#6C3FC5"} }}
        >
          {headerLabel}
          <ChevronLeftIcon sx={{fontSize:11, transform:"rotate(-90deg)", opacity:0.4}}/>
        </Typography>
        <IconButton size="small" onClick={handleNext} sx={{p:0.2}}>
          <ChevronRightIcon sx={{fontSize:16}}/>
        </IconButton>
      </Box>

      {mode==="day" && <>
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(7,1fr)", mb:0.5}}>
          {DAYS.map(d=>(
            <Typography key={d} sx={{fontSize:10.5, color:"#aaa", textAlign:"center", fontWeight:600}}>{d}</Typography>
          ))}
        </Box>
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:"2px"}}>
          {cells.map((day,idx)=>(
            <Box key={idx}
              onClick={()=>day&&onChange(formatDate(new Date(viewYear,viewMonth,day)))}
              sx={{
                height:27, display:"flex", alignItems:"center", justifyContent:"center",
                borderRadius:"50%", fontSize:11.5,
                cursor:day?"pointer":"default",
                color:  isSelected(day!)?"white":isToday(day!)?"#6C3FC5":day?"#333":"transparent",
                bgcolor:isSelected(day!)?"#6C3FC5":"transparent",
                fontWeight:isSelected(day!)||isToday(day!)?700:400,
                "&:hover":day&&!isSelected(day)?{bgcolor:"#f0f0f0"}:{},
              }}
            >
              {day??""}
            </Box>
          ))}
        </Box>
      </>}

      {mode==="month" && (
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"4px"}}>
          {MONTHS.map((m,i)=>(
            <Box key={m} onClick={()=>{setViewMonth(i);setMode("day");}}
              sx={{...gridSx(i===viewMonth, i===today.getMonth()&&viewYear===today.getFullYear())}}>
              {m}
            </Box>
          ))}
        </Box>
      )}

      {mode==="year" && (
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"4px"}}>
          {Array.from({length:YEAR_PAGE},(_,i)=>yearStart+i).map(y=>(
            <Box key={y} onClick={()=>{setViewYear(y);setMode("month");}}
              sx={{...gridSx(y===viewYear, y===today.getFullYear())}}>
              {y}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

/* ── MiniTimePicker ── */
const MiniTimePicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const [hh,mm]        = value.split(":").map(Number);
  const [hour,  setHour]   = useState(isNaN(hh)?20:hh);
  const [minute,setMinute] = useState(isNaN(mm)?0:mm);

  const apply = (h:number,m:number) =>
    onChange(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
  const chH = (d:number)=>{const h=(hour+d+24)%24;   setHour(h);   apply(h,minute);};
  const chM = (d:number)=>{const m=(minute+d+60)%60; setMinute(m); apply(hour,m);};

  const SpinBox = ({val,onUp,onDown}:{val:number;onUp:()=>void;onDown:()=>void}) => (
    <Box sx={{display:"flex",flexDirection:"column",alignItems:"center",gap:0.3}}>
      <IconButton size="small" onClick={onUp}   sx={{p:0.3}}>
        <ChevronLeftIcon sx={{fontSize:18,transform:"rotate(90deg)"}}/>
      </IconButton>
      <Box sx={{
        width:46, height:40, display:"flex", alignItems:"center", justifyContent:"center",
        bgcolor:"#f5f5f5", border:"1px solid #ddd", borderRadius:1,
        fontSize:22, fontWeight:700, color:"#333",
      }}>
        {String(val).padStart(2,"0")}
      </Box>
      <IconButton size="small" onClick={onDown} sx={{p:0.3}}>
        <ChevronLeftIcon sx={{fontSize:18,transform:"rotate(270deg)"}}/>
      </IconButton>
    </Box>
  );

  return (
    <Box sx={{px:2, pt:1.5, pb:0.5, display:"flex", alignItems:"center", gap:1.5}}>
      <SpinBox val={hour}   onUp={()=>chH(1)}  onDown={()=>chH(-1)}/>
      <Typography sx={{fontSize:22, fontWeight:700, color:"#555", mb:0.3}}>:</Typography>
      <SpinBox val={minute} onUp={()=>chM(1)}  onDown={()=>chM(-1)}/>
    </Box>
  );
};

/* ── DateField ── */
const DateField = ({
  label, value, onChange, width,
}: {
  label?: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  width?: number | string;
}) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement|null>(null);
  return (
    <Box>
      {label && <Typography sx={labelSx}>{label}</Typography>}
      <TextField
        value={value} size="small"
        onClick={e => setAnchorEl(e.currentTarget)}
        onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx, ...(width ? {width} : {})}}
        InputProps={{
          endAdornment:(
            <InputAdornment position="end">
              <CalendarTodayIcon sx={{fontSize:12, color:"#9ca3af"}}/>
            </InputAdornment>
          ),
        }}
      />
      <Popover
        open={Boolean(anchorEl)} anchorEl={anchorEl}
        onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}}
        transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock sx={{mt:0.5, zIndex:10001}}
      >
        <Paper elevation={4}>
          <MiniCalendar value={value} onChange={v=>{onChange(v);setAnchorEl(null);}}/>
        </Paper>
      </Popover>
    </Box>
  );
};

/* ── TimeField ── */
const TimeField = ({
  label, value, onChange, width,
}: {
  label?: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  width?: number | string;
}) => {
  const { t } = useTranslation("common");
  const [anchorEl, setAnchorEl] = useState<HTMLElement|null>(null);
  return (
    <Box>
      {label && <Typography sx={labelSx}>{label}</Typography>}
      <TextField
        value={value} size="small"
        onClick={e => setAnchorEl(e.currentTarget)}
        onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx, ...(width ? {width} : {})}}
        InputProps={{
          endAdornment:(
            <InputAdornment position="end">
              <AccessTimeIcon sx={{fontSize:12, color:"#9ca3af"}}/>
            </InputAdornment>
          ),
        }}
      />
      <Popover
        open={Boolean(anchorEl)} anchorEl={anchorEl}
        onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}}
        transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock sx={{mt:0.5, zIndex:10001}}
      >
        <Paper elevation={4}>
          <MiniTimePicker value={value} onChange={onChange}/>
          <Box sx={{display:"flex",justifyContent:"flex-end",px:1.5,pb:1.5}}>
            <Button size="small" onClick={()=>setAnchorEl(null)}
              sx={{fontSize:11.5, textTransform:"none", minWidth:0, fontWeight:600}}>
              {t("Done")}
            </Button>
          </Box>
        </Paper>
      </Popover>
    </Box>
  );
};

/* ── LabeledTextField ── */
const LabeledTextField = memo(({
  label, value, onChange, width, bgColor, endAdornment, fullWidth,
}: {
  label?: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  width?: number | string;
  bgColor?: string;
  endAdornment?: React.ReactNode;
  fullWidth?: boolean;
}) => (
  <Box sx={{flex: fullWidth ? 1 : undefined}}>
    {label && <Typography sx={labelSx}>{label}</Typography>}
    <TextField
      value={value} onChange={e=>onChange(e.target.value)}
      size="small" fullWidth={fullWidth}
      sx={{
        ...inputSx,
        ...(width ? {width} : {}),
        ...(bgColor ? {
          "& .MuiOutlinedInput-root": {
            ...inputSx["& .MuiOutlinedInput-root"],
            bgcolor: bgColor,
          },
        } : {}),
      }}
      InputProps={
        endAdornment
          ? {endAdornment:<InputAdornment position="end">{endAdornment}</InputAdornment>}
          : undefined
      }
    />
  </Box>
));
LabeledTextField.displayName = "LabeledTextField";

/* ── LabeledSelect ── */
const LabeledSelect = memo(({
  label, value, onChange, width, fullWidth, children,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  width?: number | string;
  fullWidth?: boolean;
  children: React.ReactNode;
}) => (
  <Box sx={{flex: fullWidth ? 1 : undefined}}>
    {label && <Typography sx={labelSx}>{label}</Typography>}
    <FormControl sx={{width: fullWidth ? "100%" : (width ?? "auto")}}>
      <Select
        value={value}
        onChange={e=>onChange(e.target.value)}
        size="small"
        sx={selectSx}
        MenuProps={selectMenuProps}
      >
        {children}
      </Select>
    </FormControl>
  </Box>
));
LabeledSelect.displayName = "LabeledSelect";

/* ── Main Component ── */
const AddShipPopUp: React.FC<AddHovicPopUpProps> = ({ open, onClose, taskData }) => {
  const { t } = useTranslation("common");
  const [vesselName,    setVesselName]    = useState("");
  const [imo,           setImo]           = useState("");
  const [voyageIn,      setVoyageIn]      = useState("");
  const [voyageOut,     setVoyageOut]     = useState("");
  const [operatorName,  setOperatorName]  = useState("KOW - Lowloon Shipping");
  const [etbDate,       setEtbDate]       = useState("09/27/2020");
  const [etbTime,       setEtbTime]       = useState("20:00");
  const [etdDate,       setEtdDate]       = useState("09/27/2020");
  const [etdTime,       setEtdTime]       = useState("20:00");
  const [discharges,    setDischarges]    = useState("600");
  const [loads,         setLoads]         = useState("500");
  const [restows,       setRestows]       = useState("500");
  const [cmph,          setCmph]          = useState("30");
  const [ci,            setCi]            = useState("5.5");
  const [bmph,          setBmph]          = useState("170");
  const [ciSelected,    setCiSelected]    = useState("ci");
  const [position,      setPosition]      = useState("by Bollards");
  const [section,       setSection]       = useState(taskData?.section ?? "East Quay");
  const [shipDirection, setShipDirection] = useState("Starboard");
  const [bollardsAft,   setBollardsAft]   = useState("02");
  const [offsetAft,     setOffsetAft]     = useState("+0.0");
  const [bollardsFor,   setBollardsFor]   = useState("13");
  const [offsetFor,     setOffsetFor]     = useState("-13");
  const [arrDraft,      setArrDraft]      = useState("12.06");
  const [depDraft,      setDepDraft]      = useState("12.25");

  const handleCiSelected = useCallback((v: string) => setCiSelected(v), []);

  const displayServiceName = taskData?.serviceName || "--";
  const displayServiceCode = taskData?.serviceCode || "--";
  const displayDirection   = taskData?.direction   || "--";

  if (!open) return null;

  return (
    <Box
      onClick={onClose}
      sx={{
        position: "fixed", inset: 0,
        bgcolor: "rgba(0,0,0,0.5)",
        zIndex: 9999,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <Box
        onClick={e => e.stopPropagation()}
        sx={{
          width: 860,
          maxHeight: "90vh",
          borderRadius: "14px",
          overflow: "hidden",
          bgcolor: "#fafafa",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        }}
      >
        {/* ── Title bar ── */}
        <Box sx={{
          bgcolor: "#6C3FC5", color: "white",
          textAlign: "center",
          fontSize: FONT_SIZE + 1,
          fontWeight: 600,
          py: 1.25, px: 3,
          flexShrink: 0,
        }}>
          {t("Add Ship Call")}
        </Box>

        {/* ── Scrollable content ── */}
        <Box sx={{
          overflowY: "auto", px: 3, pb: 1.5, pt: 2.5,
          "&::-webkit-scrollbar": { width: "4px" },
          "&::-webkit-scrollbar-thumb": { bgcolor: "#d1d5db", borderRadius: "4px" },
        }}>

          {/* ─── Row 1: Vessel info + Service detail panel ─── */}
          <Box sx={{display:"flex", gap:2, mb:1.25}}>

            {/* Kolom kiri */}
            <Box sx={{flex:1, display:"flex", flexDirection:"column", gap:0.875}}>
              <Box sx={{display:"flex", gap:1.25}}>
                <LabeledTextField label={t("Vessel Name")} value={vesselName} onChange={setVesselName} width={150}/>
                <LabeledTextField label="IMO"         value={imo}        onChange={setImo}        width={128}/>
              </Box>
              <Box sx={{display:"flex", gap:1.25}}>
                <LabeledTextField label={t("Voyage In")}  value={voyageIn}  onChange={setVoyageIn}  width={120}/>
                <LabeledTextField label={t("Voyage Out")} value={voyageOut} onChange={setVoyageOut} width={128}/>
              </Box>
              <LabeledSelect label={t("Operator Name")} value={operatorName} onChange={setOperatorName} width={286}>
                <MenuItem value="KOW - Lowloon Shipping">{t("KOW - Lowloon Shipping")}</MenuItem>
                <MenuItem value="Other Operator">{t("Other Operator")}</MenuItem>
              </LabeledSelect>
            </Box>

            {/* Panel detail service */}
            <Box sx={{
              width: 360,
              border: "1.5px solid #e5e7eb",
              bgcolor: "white",
              borderRadius: "10px",
              p: 1.25,
            }}>
              <Box sx={{mb:0.25}}>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Service")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>{displayServiceName}</Typography>
              </Box>
              <Box sx={{mb:0.25}}>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Service Code")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>{displayServiceCode}</Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}> {t("Direction")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>{displayDirection}</Typography>
              </Box>
              <Box sx={{mb:0.5}}>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("valid from")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>Mo 7, Jan 19</Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}> {t("to")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>Su 3, Jan 21</Typography>
              </Box>
              <Divider sx={{mb:0.5, borderColor:"#e5e7eb"}}/>
              <Box sx={{mb:0.25}}>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Call Sign")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>-- </Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Flag")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>-- </Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Built")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>-- </Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Status")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>--</Typography>
              </Box>
              <Box sx={{mb:0.25}}>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Gross Tonnage (mt)")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>-- </Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Deadweight (mt)")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>--</Typography>
              </Box>
              <Box sx={{mb:0.5}}>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>LOA (m): </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>-- </Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Beam (m)")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>-- </Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Draft (m)")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>--</Typography>
              </Box>
              <Divider sx={{mb:0.5, borderColor:"#e5e7eb"}}/>
              <Box sx={{mb:0.25}}>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Service Code")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>{displayServiceCode}</Typography>
              </Box>
              <Box>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Service Name")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>{displayServiceName} </Typography>
                <Typography component="span" sx={{fontSize:11, color:"#6b7280"}}>{t("Direction")}: </Typography>
                <Typography component="span" sx={{fontSize:11, fontWeight:700, color:"#111827"}}>{displayDirection}</Typography>
              </Box>
            </Box>
          </Box>

          {/* ─── Row 2: ETB / ETD + Cargo ─── */}
          <Box sx={{display:"flex", justifyContent:"space-between", gap:2, mb:1.25}}>

            {/* ETB / ETD */}
            <Box sx={{display:"flex", flexDirection:"column", gap:0.875}}>
              <Box>
                <Typography sx={labelSx}>ETB</Typography>
                <Box sx={{display:"flex", gap:0.75}}>
                  <DateField value={etbDate} onChange={setEtbDate} width={132}/>
                  <TimeField value={etbTime} onChange={setEtbTime} width={84}/>
                </Box>
              </Box>
              <Box>
                <Typography sx={labelSx}>ETD</Typography>
                <Box sx={{display:"flex", gap:0.75, alignItems:"center"}}>
                  <DateField value={etdDate} onChange={setEtdDate} width={132}/>
                  <TimeField value={etdTime} onChange={setEtdTime} width={84}/>
                  <Box sx={{
                    width:15, height:15, borderRadius:"50%",
                    border:"2px solid #9ca3af", flexShrink:0, ml:0.5,
                  }}/>
                </Box>
              </Box>
            </Box>

            {/* Cargo */}
            <Box sx={{display:"flex", flexDirection:"column", gap:0.875}}>

              {/* Discharges / Loads / Restows / Totals */}
              <Box sx={{display:"flex", gap:0.875, alignItems:"flex-end"}}>
                <LabeledTextField label={t("Discharges")} value={discharges} onChange={setDischarges} width={82}/>
                <LabeledTextField label={t("Loads")}      value={loads}      onChange={setLoads}      width={82}/>
                <Box>
                  <Box sx={{display:"flex", alignItems:"center", gap:0.4, mb:0.3}}>
                    <Typography sx={{...labelSx, mb:0}}>{t("Restows")}</Typography>
                    <InfoOutlinedIcon sx={{fontSize:11.5, color:"#9ca3af"}}/>
                  </Box>
                  <TextField
                    value={restows} onChange={e=>setRestows(e.target.value)}
                    size="small" sx={{...inputSx, width:82}}
                  />
                </Box>
                <Box>
                  <Typography sx={labelSx}>{t("Totals")}</Typography>
                  <Box sx={{
                    height: H, width:82,
                    border:"1.5px solid #e0e0e0",
                    borderRadius: RADIUS,
                    bgcolor:"white",
                    display:"flex", alignItems:"center",
                    overflow:"hidden",
                  }}>
                    <Box sx={{
                      width:25, height:"100%",
                      bgcolor:"#f3f4f6",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      borderRight:"1.5px solid #e0e0e0",
                    }}>
                      <ViewWeekIcon sx={{fontSize:13, color:"#6b7280"}}/>
                    </Box>
                    <Typography sx={{fontSize:FONT_SIZE, fontWeight:600, px:0.875, color:"#374151"}}>1200</Typography>
                  </Box>
                </Box>
              </Box>

              {/* CMPH / CI / BMPH */}
              <Box sx={{display:"flex", gap:0.875, alignItems:"center"}}>
                {/* CMPH */}
                <Box>
                  <Typography sx={labelSx}>CMPH</Typography>
                  <Box sx={{display:"flex", alignItems:"center", gap:0.4}}>
                    <TextField
                      value={cmph} onChange={e=>setCmph(e.target.value)}
                      size="small" disabled={ciSelected==="cmph"}
                      sx={{...inputSx, width:74}}
                    />
                    <Radio
                      checked={ciSelected==="cmph"} onChange={()=>handleCiSelected("cmph")}
                      size="small" sx={{p:0.4}}
                    />
                  </Box>
                </Box>

                {/* CI */}
                <Box>
                  <Typography sx={labelSx}>CI</Typography>
                  <Box sx={{display:"flex", alignItems:"center", gap:0.4}}>
                    <TextField
                      value={ci} onChange={e=>setCi(e.target.value)}
                      size="small" disabled={ciSelected==="ci"}
                      sx={{
                        ...inputSx, width:74,
                        "& .MuiOutlinedInput-root": {
                          ...inputSx["& .MuiOutlinedInput-root"],
                          bgcolor: ciSelected==="ci" ? "#f3f4f6" : "#dbeafe",
                        },
                      }}
                    />
                    <Radio
                      checked={ciSelected==="ci"} onChange={()=>handleCiSelected("ci")}
                      size="small" sx={{p:0.4}}
                    />
                  </Box>
                </Box>

                {/* BMPH */}
                <Box>
                  <Typography sx={labelSx}>BMPH</Typography>
                  <TextField
                    value={bmph} onChange={e=>setBmph(e.target.value)}
                    size="small" disabled={ciSelected==="ci"}
                    sx={{
                      ...inputSx, width:82,
                      "& .MuiOutlinedInput-root": {
                        ...inputSx["& .MuiOutlinedInput-root"],
                        bgcolor: "#f3f4f6",
                      },
                    }}
                  />
                </Box>
              </Box>
            </Box>
          </Box>

          {/* ─── Row 3: Position / Section / Ship Direction ─── */}
          <Box sx={{display:"flex", gap:1.25, alignItems:"flex-start", mt:3.5, mb:0.875, flexWrap:"wrap"}}>
            <LabeledSelect label={t("Position")} value={position} onChange={setPosition} width={120}>
              <MenuItem value="by Bollards">{t("by Bollards")}</MenuItem>
              <MenuItem value="by Meters">{t("by Meters")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Section")} value={section} onChange={setSection} width={188}>
              <MenuItem value="Berth East #1">{t("Berth East #1")}</MenuItem>
              <MenuItem value="Berth West #2">{t("Berth West #2")}</MenuItem>
              <MenuItem value="Berth North #3">{t("Berth North #3")}</MenuItem>
              <MenuItem value="Berth South #4">{t("Berth South #4")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Ship Direction")} value={shipDirection} onChange={setShipDirection} width={140}>
              <MenuItem value="Starboard">{t("Starboard")}</MenuItem>
              <MenuItem value="Port">{t("Port")}</MenuItem>
            </LabeledSelect>
          </Box>

          {/* ─── Row 4: Bollards / Offset / Draft ─── */}
          <Box sx={{display:"flex", gap:1.25, flexWrap:"wrap", alignItems:"flex-end", mb:0.5}}>
            <LabeledSelect label={t("Bollards aft")} value={bollardsAft} onChange={setBollardsAft} width={68}>
              {["01","02","03","04","05"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </LabeledSelect>
            <LabeledTextField label={t("offset (m)")} value={offsetAft} onChange={setOffsetAft} width={82}/>
            <LabeledSelect label={t("Bollards fore")} value={bollardsFor} onChange={setBollardsFor} width={76}>
              {["10","11","12","13","14"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </LabeledSelect>
            <LabeledTextField label={t("offset (m)")} value={offsetFor} onChange={setOffsetFor} width={82}/>
            <LabeledTextField label={t("Arr. Draft (m)")} value={arrDraft} onChange={setArrDraft} width={94}/>
            <LabeledTextField label={t("Dep. Draft (m)")} value={depDraft} onChange={setDepDraft} width={94}/>
          </Box>

        </Box>

        {/* ── Action buttons ── */}
        <Box sx={{
          bgcolor: "white",
          borderTop: "1.5px solid #e0e0e0",
          px: 3, py: 1,
          display: "flex", justifyContent: "flex-end", gap: 1.25,
          flexShrink: 0,
        }}>
          <Button
            onClick={onClose}
            variant="outlined"
            sx={{
              textTransform: "none",
              fontSize: FONT_SIZE,
              fontWeight: FONT_W,
              color: "#374151",
              borderColor: "#e0e0e0",
              borderWidth: "1.5px",
              borderRadius: RADIUS,
              px: 2.5,
              height: H,
              minWidth: 80,
              "&:hover": { borderColor: "#9ca3af", bgcolor: "#f9fafb" },
            }}
          >
            {t("Cancel")}
          </Button>
          <Button
            variant="contained"
            sx={{
              textTransform: "none",
              fontSize: FONT_SIZE,
              fontWeight: 600,
              px: 2.5,
              height: H,
              minWidth: 80,
              borderRadius: RADIUS,
              background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
              boxShadow: "0 2px 8px rgba(109,40,217,0.28)",
              "&:hover": {
                opacity: 0.92,
                boxShadow: "0 4px 14px rgba(109,40,217,0.38)",
              },
            }}
          >
            {t("Save")}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default AddShipPopUp;