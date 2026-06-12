"use client"

import { useState, useCallback, memo } from "react";
import { useTranslation } from "react-i18next";
import {
  Box, Button,
  TextField, Select, MenuItem, FormControl, Typography,
  Radio, InputAdornment, Popover, Paper, IconButton,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ViewWeekIcon from "@mui/icons-material/ViewWeek";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

interface AddHovicVisitPopUpProps { open: boolean; onClose: () => void; }

/* ── Design tokens (selaras BerthManage) ── */
const H         = 38;
const RADIUS    = "9px";
const FONT_SIZE = 12;
const FONT_W    = 500;
const TRANS = "background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease";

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
    "& fieldset": { borderColor: "#e0e0e0", borderWidth: "2px" },
    "&:hover fieldset": { borderColor: "#9ca3af" },
    "&.Mui-focused fieldset": { borderColor: "#9ca3af", boxShadow: "0 0 0 3px rgba(124,58,237,0.08)" },
  },
  "& .MuiInputBase-input": { py: "9px", px: 1.5, fontSize: FONT_SIZE, color: "#374151", cursor: "pointer" },
};

const selectSx = {
  height: H,
  fontSize: FONT_SIZE,
  fontWeight: FONT_W,
  color: "#374151",
  bgcolor: "white",
  borderRadius: RADIUS,
  transition: TRANS,
  "& fieldset": { borderColor: "#e0e0e0", borderWidth: "2px" },
  "&:hover fieldset": { borderColor: "#9ca3af" },
  "&.Mui-focused fieldset": { borderColor: "#9ca3af", boxShadow: "0 0 0 3px rgba(124,58,237,0.08)" },
  "& .MuiSelect-select": { py: "9px", px: 1.5 },
};

const selectMenuProps = {
  disablePortal: false,
  disableScrollLock: true,
  sx: { zIndex: 10002 },
  PaperProps: {
    sx: {
      border: "1.5px solid #e5e7eb",
      borderRadius: "12px",
      boxShadow: "0 8px 28px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)",
      py: "4px",
      "& .MuiMenuItem-root": {
        fontSize: FONT_SIZE,
        fontWeight: FONT_W,
        color: "#374151",
        px: 2,
        py: "9px",
        "&:hover": { bgcolor: "#f3f4f6" },
        "&.Mui-selected": { bgcolor: "#f3f4f6", "&:hover": { bgcolor: "#f3f4f6" } },
      },
    },
  },
};

/* ── Calendar helpers ── */
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS   = ["Su","Mo","Tu","We","Th","Fr","Sa"];
const YEAR_PAGE = 12;

const parseDate  = (s: string) => { const [m,d,y] = s.split("/").map(Number); return (!m||!d||!y) ? new Date() : new Date(y,m-1,d); };
const formatDate = (d: Date)   => `${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`;

/* ── MiniCalendar ── */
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
    color:  active?"white": accent?"#6C3FC5":"#333",
    bgcolor:active?"#6C3FC5":"transparent",
    fontWeight: active||accent ? 700 : 400,
    "&:hover": !active ? {bgcolor:"#f0f0f0"} : {},
  });

  return (
    <Box sx={{ width:256, p:1.5, userSelect:"none" }}>
      <Box sx={{ display:"flex", alignItems:"center", justifyContent:"space-between", mb:0.8 }}>
        <IconButton size="small" onClick={handlePrev} sx={{p:0.2}}><ChevronLeftIcon sx={{fontSize:16}}/></IconButton>
        <Typography onClick={()=>setMode(m=>m==="day"?"month":m==="month"?"year":"day")}
          sx={{ fontSize:12, fontWeight:600, color:"#333", cursor:"pointer", display:"flex", alignItems:"center", gap:0.3, "&:hover":{color:"#6C3FC5"} }}>
          {headerLabel}
          <ChevronLeftIcon sx={{fontSize:11, transform:"rotate(-90deg)", opacity:0.4}}/>
        </Typography>
        <IconButton size="small" onClick={handleNext} sx={{p:0.2}}><ChevronRightIcon sx={{fontSize:16}}/></IconButton>
      </Box>
      {mode==="day" && <>
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(7,1fr)", mb:0.5}}>
          {DAYS.map(d=><Typography key={d} sx={{fontSize:11,color:"#aaa",textAlign:"center",fontWeight:600}}>{d}</Typography>)}
        </Box>
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:"2px"}}>
          {cells.map((day,idx)=>(
            <Box key={idx} onClick={()=>day&&onChange(formatDate(new Date(viewYear,viewMonth,day)))}
              sx={{ height:30, display:"flex", alignItems:"center", justifyContent:"center", borderRadius:"50%", fontSize:12,
                cursor:day?"pointer":"default",
                color:  isSelected(day!)?"white":isToday(day!)?"#6C3FC5":day?"#333":"transparent",
                bgcolor:isSelected(day!)?"#6C3FC5":"transparent",
                fontWeight:isSelected(day!)||isToday(day!)?700:400,
                "&:hover":day&&!isSelected(day)?{bgcolor:"#f0f0f0"}:{},
              }}>{day??""}</Box>
          ))}
        </Box>
      </>}
      {mode==="month" && (
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"4px"}}>
          {MONTHS.map((m,i)=>(
            <Box key={m} onClick={()=>{setViewMonth(i);setMode("day");}} sx={{...gridSx(i===viewMonth, i===today.getMonth()&&viewYear===today.getFullYear()), height:32, fontSize:12}}>{m}</Box>
          ))}
        </Box>
      )}
      {mode==="year" && (
        <Box sx={{display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"4px"}}>
          {Array.from({length:YEAR_PAGE},(_,i)=>yearStart+i).map(y=>(
            <Box key={y} onClick={()=>{setViewYear(y);setMode("month");}} sx={{...gridSx(y===viewYear, y===today.getFullYear()), height:32, fontSize:12}}>{y}</Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

/* ── MiniTimePicker ── */
const MiniTimePicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const [hh,mm] = value.split(":").map(Number);
  const [hour,  setHour]   = useState(isNaN(hh)?0:hh);
  const [minute,setMinute] = useState(isNaN(mm)?0:mm);
  const apply = (h:number,m:number) => onChange(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
  const chH = (d:number)=>{const h=(hour+d+24)%24; setHour(h);   apply(h,minute);};
  const chM = (d:number)=>{const m=(minute+d+60)%60;setMinute(m);apply(hour,m);};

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

/* ── DateField ── */
const DateField=({label,value,onChange,width}:{label?:React.ReactNode;value:string;onChange:(v:string)=>void;width?:number|string})=>{
  const [anchorEl,setAnchorEl]=useState<HTMLElement|null>(null);
  return (
    <Box>
      {label&&<Typography sx={labelSx}>{label}</Typography>}
      <TextField value={value} size="small" onClick={e=>setAnchorEl(e.currentTarget)} onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx,...(width?{width}:{})}}
        InputProps={{endAdornment:<InputAdornment position="end"><CalendarTodayIcon sx={{fontSize:14,color:"#9ca3af"}}/></InputAdornment>}}
      />
      <Popover open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}} transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock
        sx={{mt:0.5, zIndex: 10001}}>
        <Paper elevation={4}><MiniCalendar value={value} onChange={v=>{onChange(v);setAnchorEl(null);}}/></Paper>
      </Popover>
    </Box>
  );
};

/* ── TimeField ── */
const TimeField=({label,value,onChange,width}:{label?:React.ReactNode;value:string;onChange:(v:string)=>void;width?:number|string})=>{
  const { t } = useTranslation("common");
  const [anchorEl,setAnchorEl]=useState<HTMLElement|null>(null);
  return (
    <Box>
      {label&&<Typography sx={labelSx}>{label}</Typography>}
      <TextField value={value} size="small" onClick={e=>setAnchorEl(e.currentTarget)} onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx,...(width?{width}:{})}}
        InputProps={{endAdornment:<InputAdornment position="end"><AccessTimeIcon sx={{fontSize:14,color:"#9ca3af"}}/></InputAdornment>}}
      />
      <Popover open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}} transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock
        sx={{mt:0.5, zIndex: 10001}}>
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

/* ── Labeled helpers ── */
const LabeledTextField=memo(({label,value,onChange,width,fullWidth}:{label?:React.ReactNode;value:string;onChange:(v:string)=>void;width?:number|string;fullWidth?:boolean})=>(
  <Box sx={{flex:fullWidth?1:undefined}}>
    {label&&<Typography sx={labelSx}>{label}</Typography>}
    <TextField value={value} onChange={e=>onChange(e.target.value)} size="small" fullWidth={fullWidth}
      sx={{...inputSx,...(width?{width}:{})}}/>
  </Box>
));

const LabeledSelect=memo(({label,value,onChange,width,fullWidth,children}:{label?:string;value:string;onChange:(v:string)=>void;width?:number|string;fullWidth?:boolean;children:React.ReactNode})=>(
  <Box sx={{flex:fullWidth?1:undefined}}>
    {label&&<Typography sx={labelSx}>{label}</Typography>}
    <FormControl sx={{width:fullWidth?"100%":(width??"auto")}}>
      <Select value={value} onChange={e=>onChange(e.target.value)} size="small" sx={selectSx} MenuProps={selectMenuProps}>
        {children}
      </Select>
    </FormControl>
  </Box>
));

/* ── Main Component ── */
const AddHovicVisitPopUp: React.FC<AddHovicVisitPopUpProps> = ({ open, onClose }) => {
  const { t } = useTranslation("common");
  const [serviceCode,  setServiceCode]  = useState("");
  const [serviceName,  setServiceName]  = useState("");
  const [direction,    setDirection]    = useState("");
  const [vesselType,   setVesselType]   = useState("Ship");
  const [vesselName,   setVesselName]   = useState("");
  const [imo,          setImo]          = useState("");
  const [voyageIn,     setVoyageIn]     = useState("");
  const [voyageOut,    setVoyageOut]    = useState("");
  const [operatorName, setOperatorName] = useState("");
  const [opServiceCode,setOpServiceCode]= useState("");
  const [opServiceName,setOpServiceName]= useState("");
  const [opDirection,  setOpDirection]  = useState("");
  const [etbDate,      setEtbDate]      = useState("09/17/2020");
  const [etbTime,      setEtbTime]      = useState("00:33");
  const [etdDate,      setEtdDate]      = useState("09/17/2020");
  const [etdTime,      setEtdTime]      = useState("08:33");
  const [discharges,   setDischarges]   = useState("0");
  const [loads,        setLoads]        = useState("0");
  const [restows,      setRestows]      = useState("0");
  const [cmph,         setCmph]         = useState("24");
  const [ci,           setCi]           = useState("1");
  const [bmph,         setBmph]         = useState("24");
  const [ciSelected,   setCiSelected]   = useState("ci");
  const [position,     setPosition]     = useState("By Bollard");
  const [sectionAft,   setSectionAft]   = useState("");
  const [bollardAft,   setBollardAft]   = useState("");
  const [offsetAft,    setOffsetAft]    = useState("0");
  const [vesselDir,    setVesselDir]    = useState("Starboard");

  const handleCiSelected = useCallback((v: string) => setCiSelected(v), []);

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
          width: 820, maxHeight: "90vh",
          borderRadius: "16px", overflow: "hidden",
          bgcolor: "#fafafa",
          display: "flex", flexDirection: "column",
          boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        }}
      >
        {/* Title Bar */}
        <Box sx={{
          bgcolor: "#6C3FC5", color: "white",
          textAlign: "center", fontSize: 16, fontWeight: 600,
          py: 1.5, px: 3, flexShrink: 0,
        }}>
          {t("Add Ad-hoc Visit")}
        </Box>

        {/* Scrollable content */}
        <Box sx={{
          overflowY: "auto", px: 4, pb: 1.5, pt: 3,
          "&::-webkit-scrollbar": { width: "4px" },
          "&::-webkit-scrollbar-thumb": { bgcolor: "#d1d5db", borderRadius: "4px" },
        }}>

          {/* ROW 1 */}
          <Box sx={{ display:"flex", gap:1.5, mb:1.5, alignItems:"flex-end" }}>
            <LabeledSelect label={t("Service Code")} value={serviceCode} onChange={setServiceCode} width={110}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="WA4">WA4</MenuItem>
              <MenuItem value="KOW">KOW</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Service Name")} value={serviceName} onChange={setServiceName} width={220}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="West Africa 4">{t("West Africa 4")}</MenuItem>
              <MenuItem value="Kowloon Shipping">{t("Kowloon Shipping")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Direction")} value={direction} onChange={setDirection} width={110}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="N">{t("Inbound")}</MenuItem>
              <MenuItem value="S">{t("Outbound")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Vessel Type")} value={vesselType} onChange={setVesselType} width={180}>
              <MenuItem value="Ship">{t("Ship")}</MenuItem>
              <MenuItem value="Barge">{t("Barge")}</MenuItem>
              <MenuItem value="Tanker">{t("Tanker")}</MenuItem>
            </LabeledSelect>
          </Box>

          {/* ROW 2 */}
          <Box sx={{ display:"flex", mb:1.5, alignItems:"stretch" }}>
            <Box sx={{ display:"flex", flexDirection:"column", gap:1 }}>
              <Box sx={{ display:"flex", gap:1.5 }}>
                <LabeledTextField label={t("Vessel Name")} value={vesselName} onChange={setVesselName} width={180} />
                <LabeledTextField label="IMO" value={imo} onChange={setImo} width={110} />
              </Box>
              <Box sx={{ display:"flex", gap:1.5 }}>
                <LabeledTextField label={t("Voyage In")}  value={voyageIn}  onChange={setVoyageIn}  width={110} />
                <LabeledTextField label={t("Voyage Out")} value={voyageOut} onChange={setVoyageOut} width={110} />
              </Box>
            </Box>
            <Box sx={{
              flex: 1, ml: "52px",
              border: "1.5px solid #e5e7eb",
              bgcolor: "white",
              borderRadius: "12px",
              p: 1.5,
              display: "flex", flexDirection: "column", justifyContent: "center", gap: 0.6,
            }}>
              <Typography sx={{ fontSize:12, color:"#6b7280" }}>
                <span style={{color:"#374151"}}>{t("Call Sign:")} </span><strong>--</strong>
                {"  "}<span style={{color:"#374151"}}>{t("Flag:")} </span><strong>--</strong>
                {"  "}<span style={{color:"#374151"}}>{t("Built:")} </span><strong>--</strong>
                {"  "}<span style={{color:"#374151"}}>{t("Status:")} </span><strong>-</strong>
              </Typography>
              <Typography sx={{ fontSize:12, color:"#6b7280" }}>
                <span style={{color:"#374151"}}>{t("Gross Tonnage (mt):")} </span><strong>--</strong>
                {"  "}<span style={{color:"#374151"}}>{t("Deadweight (mt):")} </span><strong>--</strong>
              </Typography>
              <Typography sx={{ fontSize:12, color:"#6b7280" }}>
                <span style={{color:"#374151"}}>{t("LOA (m):")} </span><strong>--</strong>
                {"  "}<span style={{color:"#374151"}}>{t("Beam (m):")} </span><strong>--</strong>
                {"  "}<span style={{color:"#374151"}}>{t("Draft (m):")} </span><strong>--</strong>
              </Typography>
            </Box>
          </Box>

          {/* Operator row */}
          <Box sx={{ display:"flex", gap:1.5, mb:1.5 }}>
            <LabeledSelect label={t("Operator Name")} value={operatorName} onChange={setOperatorName} width={155}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="KOW - Lowloon Shipping">{t("KOW - Lowloon Shipping")}</MenuItem>
              <MenuItem value="Other Operator">{t("Other Operator")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Service Code")} value={opServiceCode} onChange={setOpServiceCode} width={90}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="WA4">WA4</MenuItem>
              <MenuItem value="KOW">KOW</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Service Name")} value={opServiceName} onChange={setOpServiceName} width={155}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="West Africa 4">{t("West Africa 4")}</MenuItem>
              <MenuItem value="Kowloon Shipping">{t("Kowloon Shipping")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Direction")} value={opDirection} onChange={setOpDirection} width={80}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="N">N</MenuItem>
              <MenuItem value="S">S</MenuItem>
            </LabeledSelect>
          </Box>

          {/* ROW 3: ETB/ETD + Cargo */}
          <Box sx={{ display:"flex", justifyContent:"space-between", gap:2, mb:1.5 }}>

            {/* ETB / ETD */}
            <Box sx={{ display:"flex", flexDirection:"column", gap:1 }}>
              <Box>
                <Typography sx={labelSx}>ETB</Typography>
                <Box sx={{ display:"flex", gap:0.8 }}>
                  <DateField value={etbDate} onChange={setEtbDate} width={140} />
                  <TimeField value={etbTime} onChange={setEtbTime} width={90} />
                </Box>
              </Box>
              <Box>
                <Typography sx={labelSx}>ETD</Typography>
                <Box sx={{ display:"flex", gap:0.8, alignItems:"center" }}>
                  <DateField value={etdDate} onChange={setEtdDate} width={140} />
                  <TimeField value={etdTime} onChange={setEtdTime} width={90} />
                </Box>
              </Box>
            </Box>

            {/* Cargo + CMPH/CI/BMPH */}
            <Box sx={{ display:"flex", flexDirection:"column", gap:1 }}>
              <Box sx={{ display:"flex", gap:1, alignItems:"flex-end" }}>
                <LabeledTextField label={t("Discharges")} value={discharges} onChange={setDischarges} width={90} />
                <LabeledTextField label={t("Loads")}      value={loads}      onChange={setLoads}      width={90} />
                <Box>
                  <Box sx={{ display:"flex", alignItems:"center", gap:0.5, mb:0.4 }}>
                    <Typography sx={{ ...labelSx, mb:0 }}>{t("Restows")}</Typography>
                    <InfoOutlinedIcon sx={{ fontSize:14, color:"#9ca3af" }} />
                  </Box>
                  <TextField value={restows} onChange={e=>setRestows(e.target.value)} size="small" sx={{ ...inputSx, width:90 }} />
                </Box>
                <Box>
                  <Typography sx={labelSx}>{t("Totals")}</Typography>
                  <Box sx={{ height:H, width:90, border:"2px solid #e0e0e0", borderRadius:RADIUS, bgcolor:"white", display:"flex", alignItems:"center", overflow:"hidden" }}>
                    <Box sx={{ width:30, height:"100%", bgcolor:"#f3f4f6", display:"flex", alignItems:"center", justifyContent:"center", borderRight:"2px solid #e0e0e0" }}>
                      <ViewWeekIcon sx={{ fontSize:16, color:"#6b7280" }} />
                    </Box>
                    <Typography sx={{ fontSize:FONT_SIZE, fontWeight:600, px:1, color:"#374151" }}>
                      {(parseInt(discharges)||0)+(parseInt(loads)||0)+(parseInt(restows)||0)}
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {/* CMPH / CI / BMPH */}
              <Box sx={{ display:"flex", gap:1, alignItems:"center" }}>

                {/* CMPH */}
                <Box>
                  <Typography sx={labelSx}>CMPH</Typography>
                  <Box sx={{ display:"flex", alignItems:"center", gap:0.5 }}>
                    <TextField
                      value={cmph}
                      onChange={e=>setCmph(e.target.value)}
                      size="small"
                      disabled={ciSelected==="cmph"}
                      sx={{ ...inputSx, width:80 }}
                    />
                    <Radio
                      checked={ciSelected==="cmph"}
                      onChange={()=>handleCiSelected("cmph")}
                      size="small"
                      sx={{ p:0.5 }}
                    />
                  </Box>
                </Box>

                {/* CI */}
                <Box>
                  <Typography sx={labelSx}>CI</Typography>
                  <Box sx={{ display:"flex", alignItems:"center", gap:0.5 }}>
                    <TextField
                      value={ci}
                      onChange={e=>setCi(e.target.value)}
                      size="small"
                      disabled={ciSelected==="ci"}
                      sx={{
                        ...inputSx, width:80,
                        "& .MuiOutlinedInput-root": {
                          ...inputSx["& .MuiOutlinedInput-root"],
                          bgcolor: ciSelected==="ci" ? "#f3f4f6" : "#dbeafe",
                        },
                      }}
                    />
                    <Radio
                      checked={ciSelected==="ci"}
                      onChange={()=>handleCiSelected("ci")}
                      size="small"
                      sx={{ p:0.5 }}
                    />
                  </Box>
                </Box>

                {/* BMPH */}
                <Box>
                  <Typography sx={labelSx}>BMPH</Typography>
                  <TextField
                    value={bmph}
                    onChange={e=>setBmph(e.target.value)}
                    size="small"
                    disabled={ciSelected==="ci"}
                    sx={{
                      ...inputSx, width:90,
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

          {/* Position */}
          <Box sx={{ mt:1, mb:1.5 }}>
            <LabeledSelect label={t("Position")} value={position} onChange={setPosition} width={130}>
              <MenuItem value="By Bollard">{t("By Bollard")}</MenuItem>
              <MenuItem value="By Meter">{t("By Meter")}</MenuItem>
            </LabeledSelect>
          </Box>

          {/* Section / Bollard / Offset / Direction */}
          <Box sx={{ display:"flex", gap:1.5, alignItems:"flex-end", flexWrap:"wrap", mb:1 }}>
            <LabeledSelect label={t("Section aft")} value={sectionAft} onChange={setSectionAft} width={200}>
              <MenuItem value=""><em>{t("choose")}</em></MenuItem>
              <MenuItem value="East Quay">{t("East Quay")}</MenuItem>
              <MenuItem value="North Section A">{t("North Section A")}</MenuItem>
              <MenuItem value="North Section B">{t("North Section B")}</MenuItem>
              <MenuItem value="South Section A">{t("South Section A")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Bollard aft")} value={bollardAft} onChange={setBollardAft} width={100}>
              <MenuItem value=""><em>—</em></MenuItem>
              {["01","02","03","04","05"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </LabeledSelect>
            <LabeledTextField label={t("offset (m)")} value={offsetAft} onChange={setOffsetAft} width={80} />
            <LabeledSelect label={t("Vessel Direction")} value={vesselDir} onChange={setVesselDir} width={140}>
              <MenuItem value="Starboard">{t("Starboard")}</MenuItem>
              <MenuItem value="Port">{t("Port")}</MenuItem>
            </LabeledSelect>
          </Box>

        </Box>

        {/* Actions */}
        <Box sx={{ bgcolor:"white", borderTop:"2px solid #e0e0e0", px:3, py: 1, display:"flex", justifyContent:"flex-end", gap:1.5, flexShrink:0 }}>
          <Button onClick={onClose} variant="outlined"
            sx={{
              textTransform:"none", fontSize:FONT_SIZE, fontWeight:FONT_W,
              color:"#374151", borderColor:"#e0e0e0", borderWidth:"2px",
              borderRadius:RADIUS, px:3, height:H,
              "&:hover":{ borderColor:"#9ca3af", bgcolor:"#f9fafb" },
            }}>
            {t("Cancel")}
          </Button>
          <Button variant="contained"
            sx={{
              textTransform:"none", fontSize:FONT_SIZE, fontWeight:600,
              px:3, height:H, borderRadius:RADIUS,
              background:"linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
              boxShadow:"0 2px 8px rgba(109,40,217,0.28)",
              "&:hover":{ opacity:0.92, boxShadow:"0 4px 14px rgba(109,40,217,0.38)" },
            }}>
            {t("Save")}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default AddHovicVisitPopUp;