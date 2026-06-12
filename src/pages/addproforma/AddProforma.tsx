"use client"

import { useState, useCallback, memo } from "react";
import { useTranslation } from "react-i18next";
import {
  Box, Button, TextField, Select, MenuItem, FormControl,
  Typography, Radio, InputAdornment, Popover, Paper, IconButton,
} from "@mui/material";
import InfoOutlinedIcon  from "@mui/icons-material/InfoOutlined";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon    from "@mui/icons-material/AccessTime";
import ViewWeekIcon      from "@mui/icons-material/ViewWeek";
import AddIcon           from "@mui/icons-material/Add";
import RemoveIcon        from "@mui/icons-material/Remove";
import ChevronLeftIcon   from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon  from "@mui/icons-material/ChevronRight";

interface AddProformaProps { open: boolean; onClose: () => void; }

/* ── Design tokens — selaras AddShipPopUp ── */
const H         = 38;
const RADIUS    = "9px";
const FONT_SIZE = 12;
const FONT_W    = 500;
const TRANS     = "background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease";

/* ── Shared styles ── */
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
    "& fieldset": { borderColor: "#e0e0e0", borderWidth: "1.5px" },
    "&:hover fieldset": { borderColor: "#9ca3af" },
    "&.Mui-focused fieldset": {
      borderColor: "#9ca3af",
      boxShadow: "0 0 0 3px rgba(124,58,237,0.08)",
    },
  },
  "& .MuiInputBase-input": {
    py: "8px", px: 1.25,
    fontSize: FONT_SIZE,
    color: "#374151",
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

  const headerLabel = mode==="day"
    ? `${MONTHS[viewMonth]} ${viewYear}`
    : mode==="month" ? `${viewYear}`
    : `${yearStart} – ${yearStart+YEAR_PAGE-1}`;

  const firstDay    = new Date(viewYear,viewMonth,1).getDay();
  const daysInMonth = new Date(viewYear,viewMonth+1,0).getDate();
  const cells: (number|null)[] = [...Array(firstDay).fill(null), ...Array.from({length:daysInMonth},(_,i)=>i+1)];
  while (cells.length%7!==0) cells.push(null);

  const isSelected = (d: number) => d===current.getDate() && viewMonth===current.getMonth() && viewYear===current.getFullYear();
  const isToday    = (d: number) => d===today.getDate()   && viewMonth===today.getMonth()   && viewYear===today.getFullYear();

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
        <IconButton size="small" onClick={handlePrev} sx={{p:0.2}}><ChevronLeftIcon sx={{fontSize:16}}/></IconButton>
        <Typography onClick={()=>setMode(m=>m==="day"?"month":m==="month"?"year":"day")}
          sx={{ fontSize:11.5, fontWeight:600, color:"#333", cursor:"pointer", display:"flex", alignItems:"center", gap:0.3, "&:hover":{color:"#6C3FC5"} }}>
          {headerLabel}<ChevronLeftIcon sx={{fontSize:11,transform:"rotate(-90deg)",opacity:0.4}}/>
        </Typography>
        <IconButton size="small" onClick={handleNext} sx={{p:0.2}}><ChevronRightIcon sx={{fontSize:16}}/></IconButton>
      </Box>
      {mode==="day" && <>
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",mb:0.5}}>
          {DAYS.map(d=><Typography key={d} sx={{fontSize:10.5,color:"#aaa",textAlign:"center",fontWeight:600}}>{d}</Typography>)}
        </Box>
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"2px"}}>
          {cells.map((day,idx)=>(
            <Box key={idx} onClick={()=>day&&onChange(formatDate(new Date(viewYear,viewMonth,day)))}
              sx={{ height:27,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:"50%",fontSize:11.5,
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
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"4px"}}>
          {MONTHS.map((m,i)=>(
            <Box key={m} onClick={()=>{setViewMonth(i);setMode("day");}} sx={{...gridSx(i===viewMonth,i===today.getMonth()&&viewYear===today.getFullYear())}}>{m}</Box>
          ))}
        </Box>
      )}
      {mode==="year" && (
        <Box sx={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"4px"}}>
          {Array.from({length:YEAR_PAGE},(_,i)=>yearStart+i).map(y=>(
            <Box key={y} onClick={()=>{setViewYear(y);setMode("month");}} sx={{...gridSx(y===viewYear,y===today.getFullYear())}}>{y}</Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

/* ── MiniTimePicker ── */
const MiniTimePicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const [hh,mm]        = value.split(":").map(Number);
  const [hour,  setHour]   = useState(isNaN(hh)?0:hh);
  const [minute,setMinute] = useState(isNaN(mm)?0:mm);
  const apply = (h:number,m:number) => onChange(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
  const chH = (d:number)=>{const h=(hour+d+24)%24;   setHour(h);   apply(h,minute);};
  const chM = (d:number)=>{const m=(minute+d+60)%60; setMinute(m); apply(hour,m);};

  const SpinBox = ({val,onUp,onDown}:{val:number;onUp:()=>void;onDown:()=>void}) => (
    <Box sx={{display:"flex",flexDirection:"column",alignItems:"center",gap:0.3}}>
      <IconButton size="small" onClick={onUp}   sx={{p:0.3}}><ChevronLeftIcon sx={{fontSize:18,transform:"rotate(90deg)"}}/></IconButton>
      <Box sx={{ width:46,height:40,display:"flex",alignItems:"center",justifyContent:"center",
        bgcolor:"#f5f5f5",border:"1px solid #ddd",borderRadius:1,fontSize:22,fontWeight:700,color:"#333" }}>
        {String(val).padStart(2,"0")}
      </Box>
      <IconButton size="small" onClick={onDown} sx={{p:0.3}}><ChevronLeftIcon sx={{fontSize:18,transform:"rotate(270deg)"}}/></IconButton>
    </Box>
  );

  return (
    <Box sx={{px:2,pt:1.5,pb:0.5,display:"flex",alignItems:"center",gap:1.5}}>
      <SpinBox val={hour}   onUp={()=>chH(1)}  onDown={()=>chH(-1)}/>
      <Typography sx={{fontSize:22,fontWeight:700,color:"#555",mb:0.3}}>:</Typography>
      <SpinBox val={minute} onUp={()=>chM(1)}  onDown={()=>chM(-1)}/>
    </Box>
  );
};

/* ── DateField ── */
const DateField = ({ label, value, onChange, width }: { label?: React.ReactNode; value: string; onChange: (v: string) => void; width?: number|string }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement|null>(null);
  return (
    <Box>
      {label && <Typography sx={labelSx}>{label}</Typography>}
      <TextField value={value} size="small" onClick={e=>setAnchorEl(e.currentTarget)} onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx,...(width?{width}:{})}}
        InputProps={{endAdornment:<InputAdornment position="end"><CalendarTodayIcon sx={{fontSize:12,color:"#9ca3af"}}/></InputAdornment>}}
      />
      <Popover open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}} transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock sx={{ mt:0.5, zIndex:10001 }}>
        <Paper elevation={4}><MiniCalendar value={value} onChange={v=>{onChange(v);setAnchorEl(null);}}/></Paper>
      </Popover>
    </Box>
  );
};

/* ── TimeField ── */
const TimeField = ({ label, value, onChange, width }: { label?: React.ReactNode; value: string; onChange: (v: string) => void; width?: number|string }) => {
  const { t } = useTranslation("common");
  const [anchorEl, setAnchorEl] = useState<HTMLElement|null>(null);
  return (
    <Box>
      {label && <Typography sx={labelSx}>{label}</Typography>}
      <TextField value={value} size="small" onClick={e=>setAnchorEl(e.currentTarget)} onChange={()=>{}} inputProps={{readOnly:true}}
        sx={{...inputSx,...(width?{width}:{})}}
        InputProps={{endAdornment:<InputAdornment position="end"><AccessTimeIcon sx={{fontSize:12,color:"#9ca3af"}}/></InputAdornment>}}
      />
      <Popover open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={()=>setAnchorEl(null)}
        anchorOrigin={{vertical:"bottom",horizontal:"left"}} transformOrigin={{vertical:"top",horizontal:"left"}}
        disableScrollLock sx={{ mt:0.5, zIndex:10001 }}>
        <Paper elevation={4}>
          <MiniTimePicker value={value} onChange={onChange}/>
          <Box sx={{display:"flex",justifyContent:"flex-end",px:1.5,pb:1.5}}>
            <Button size="small" onClick={()=>setAnchorEl(null)} sx={{fontSize:11.5,textTransform:"none",minWidth:0,fontWeight:600}}>{t("Done")}</Button>
          </Box>
        </Paper>
      </Popover>
    </Box>
  );
};

/* ── LabeledTextField ── */
const LabeledTextField = memo(({ label, value, onChange, width, bgColor }: {
  label?: React.ReactNode; value: string; onChange: (v: string) => void; width?: number|string; bgColor?: string;
}) => (
  <Box>
    {label && <Typography sx={labelSx}>{label}</Typography>}
    <TextField value={value} onChange={e=>onChange(e.target.value)} size="small"
      sx={{
        ...inputSx,
        ...(width ? {width} : {}),
        ...(bgColor ? {"& .MuiOutlinedInput-root":{...inputSx["& .MuiOutlinedInput-root"],bgcolor:bgColor}} : {}),
      }}
    />
  </Box>
));

/* ── LabeledSelect ── */
const LabeledSelect = memo(({ label, value, onChange, width, children }: {
  label?: string; value: string; onChange: (v: string) => void; width?: number|string; children: React.ReactNode;
}) => (
  <Box>
    {label && <Typography sx={labelSx}>{label}</Typography>}
    <FormControl sx={{width: width ?? "auto"}}>
      <Select value={value} onChange={e=>onChange(e.target.value)} size="small" sx={selectSx} MenuProps={selectMenuProps}>
        {children}
      </Select>
    </FormControl>
  </Box>
));

/* ── Operator row type ── */
type OperatorRow = { id: number; operatorName: string; serviceCode: string; serviceName: string; direction: string; };

/* ── Main Component ── */
const AddProforma: React.FC<AddProformaProps> = ({ open, onClose }) => {
  const { t } = useTranslation("common");
  /* Service */
  const [serviceCode,  setServiceCode]  = useState("");
  const [serviceName,  setServiceName]  = useState("");
  const [direction,    setDirection]    = useState("");
  const [shipType,     setShipType]     = useState("");
  const [maxLoa,       setMaxLoa]       = useState("");

  /* Validity & Frequency */
  const [validFrom,    setValidFrom]    = useState("01/01/2025");
  const [validTo,      setValidTo]      = useState("12/31/2025");
  const [frequency,    setFrequency]    = useState("");

  /* ETB / ETD */
  const [etbDate,      setEtbDate]      = useState("01/01/2025");
  const [etbTime,      setEtbTime]      = useState("00:00");
  const [etdDate,      setEtdDate]      = useState("01/01/2025");
  const [etdTime,      setEtdTime]      = useState("08:00");

  /* Cargo */
  const [discharges,   setDischarges]   = useState("600");
  const [loads,        setLoads]        = useState("500");
  const [restows,      setRestows]      = useState("500");

  /* Performance */
  const [cmph,         setCmph]         = useState("30");
  const [ci,           setCi]           = useState("5.5");
  const [bmph,         setBmph]         = useState("170");
  const [ciSelected,   setCiSelected]   = useState("ci");

  /* Bollards */
  const [bollardAft,   setBollardAft]   = useState("12");
  const [offsetAft,    setOffsetAft]    = useState("+0.5");
  const [bollardFore,  setBollardFore]  = useState("12");
  const [offsetFore,   setOffsetFore]   = useState("-1.2");

  /* Operator rows */
  const [operators, setOperators] = useState<OperatorRow[]>([
    { id: 1, operatorName: "", serviceCode: "", serviceName: "", direction: "" },
    { id: 2, operatorName: "", serviceCode: "", serviceName: "", direction: "" },
    { id: 3, operatorName: "", serviceCode: "", serviceName: "", direction: "" },
  ]);
  const [nextOpId, setNextOpId] = useState(4);

  const handleCiSelected = useCallback((v: string) => setCiSelected(v), []);

  const addOperatorRow = () => {
    setOperators(prev => [...prev, { id: nextOpId, operatorName: "", serviceCode: "", serviceName: "", direction: "" }]);
    setNextOpId(p => p + 1);
  };
  const removeOperatorRow = (id: number) => {
    if (operators.length === 1) return;
    setOperators(prev => prev.filter(r => r.id !== id));
  };
  const updateOperator = (id: number, field: keyof OperatorRow, value: string) => {
    setOperators(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const totals = (parseInt(discharges)||0) + (parseInt(loads)||0) + (parseInt(restows)||0);

  if (!open) return null;

  return (
    <Box
      onClick={onClose}
      sx={{ position:"fixed", inset:0, bgcolor:"rgba(0,0,0,0.5)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center" }}
    >
      <Box
        onClick={e => e.stopPropagation()}
        sx={{ width:860, maxHeight:"90vh", borderRadius:"14px", overflow:"hidden", bgcolor:"#fafafa", display:"flex", flexDirection:"column", boxShadow:"0 8px 32px rgba(0,0,0,0.18)" }}
      >
        {/* ── Title ── */}
        <Box sx={{ bgcolor:"#6C3FC5", textAlign:"center", fontSize:FONT_SIZE+1, fontWeight:600, color:"white", py:1.25, px:3, flexShrink:0 }}>
          {t("Add Proforma")}
        </Box>

        {/* ── Scrollable body ── */}
        <Box sx={{ overflowY:"auto", px:3, pt:2.5, pb:1.5, "&::-webkit-scrollbar":{width:"4px"}, "&::-webkit-scrollbar-thumb":{bgcolor:"#d1d5db",borderRadius:"4px"} }}>

          {/* ROW 1 — Service Code / Name / Direction / Ship Type / Max LOA */}
          <Box sx={{ display:"flex", gap:1.25, mb:0.875, alignItems:"flex-end", flexWrap:"wrap" }}>
            <LabeledSelect label={t("Service Code")} value={serviceCode} onChange={setServiceCode} width={100}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="WA4">WA4</MenuItem>
              <MenuItem value="KOW">KOW</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Service Name")} value={serviceName} onChange={setServiceName} width={190}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="West Africa 4">{t("West Africa 4")}</MenuItem>
              <MenuItem value="Kowloon Shipping">{t("Kowloon Shipping")}</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Direction")} value={direction} onChange={setDirection} width={90}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="N">N</MenuItem>
              <MenuItem value="S">S</MenuItem>
              <MenuItem value="E">E</MenuItem>
              <MenuItem value="W">W</MenuItem>
            </LabeledSelect>
            <LabeledSelect label={t("Ship Type")} value={shipType} onChange={setShipType} width={140}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="Container">{t("Container")}</MenuItem>
              <MenuItem value="Bulk">{t("Bulk")}</MenuItem>
              <MenuItem value="Tanker">{t("Tanker")}</MenuItem>
            </LabeledSelect>
            <LabeledTextField label={t("Max LOA (m)")} value={maxLoa} onChange={setMaxLoa} width={82} />
          </Box>

          {/* ROW 2 — Valid From / Valid To / Frequency */}
          <Box sx={{ display:"flex", gap:1.25, mb:1.25, alignItems:"flex-end" }}>
            <DateField label={t("Valid From")} value={validFrom} onChange={setValidFrom} width={132} />
            <DateField label={t("Valid To")}   value={validTo}   onChange={setValidTo}   width={132} />
            <LabeledSelect label={t("Frequency")} value={frequency} onChange={setFrequency} width={132}>
              <MenuItem value=""><em>—</em></MenuItem>
              <MenuItem value="Weekly">{t("Weekly")}</MenuItem>
              <MenuItem value="Bi-Weekly">{t("Bi-Weekly")}</MenuItem>
              <MenuItem value="Monthly">{t("Monthly")}</MenuItem>
            </LabeledSelect>
          </Box>

          {/* ROW 3 — ETB/ETD (kiri) + Cargo/Performance (kanan) */}
          <Box sx={{ display:"flex", justifyContent:"space-between", gap:2, mb:1.25, alignItems:"flex-start" }}>

            {/* ETB / ETD */}
            <Box sx={{ display:"flex", flexDirection:"column", gap:0.875 }}>
              <Box>
                <Typography sx={labelSx}>ETB</Typography>
                <Box sx={{ display:"flex", gap:0.75 }}>
                  <DateField value={etbDate} onChange={setEtbDate} width={132} />
                  <TimeField value={etbTime} onChange={setEtbTime} width={84}  />
                </Box>
              </Box>
              <Box>
                <Typography sx={labelSx}>ETD</Typography>
                <Box sx={{ display:"flex", gap:0.75, alignItems:"center" }}>
                  <DateField value={etdDate} onChange={setEtdDate} width={132} />
                  <TimeField value={etdTime} onChange={setEtdTime} width={84}  />
                  <Box sx={{ width:15, height:15, borderRadius:"50%", border:"2px solid #9ca3af", flexShrink:0, ml:0.5 }} />
                </Box>
              </Box>
            </Box>

            {/* Cargo + Performance */}
            <Box sx={{ display:"flex", flexDirection:"column", gap:0.875 }}>

              {/* Discharges / Loads / Restows / Totals */}
              <Box sx={{ display:"flex", gap:0.875, alignItems:"flex-end" }}>
                <LabeledTextField label={t("Discharges")} value={discharges} onChange={setDischarges} width={82} />
                <LabeledTextField label={t("Loads")}      value={loads}      onChange={setLoads}      width={82} />
                <Box>
                  <Box sx={{ display:"flex", alignItems:"center", gap:0.4, mb:0.3 }}>
                    <Typography sx={{ ...labelSx, mb:0 }}>{t("Restows")}</Typography>
                    <InfoOutlinedIcon sx={{ fontSize:11.5, color:"#9ca3af" }} />
                  </Box>
                  <TextField value={restows} onChange={e=>setRestows(e.target.value)} size="small" sx={{ ...inputSx, width:82 }} />
                </Box>
                <Box>
                  <Typography sx={labelSx}>{t("Totals")}</Typography>
                  <Box sx={{ height:H, width:82, border:"1.5px solid #e0e0e0", borderRadius:RADIUS, bgcolor:"white", display:"flex", alignItems:"center", overflow:"hidden" }}>
                    <Box sx={{ width:25, height:"100%", bgcolor:"#f3f4f6", display:"flex", alignItems:"center", justifyContent:"center", borderRight:"1.5px solid #e0e0e0" }}>
                      <ViewWeekIcon sx={{ fontSize:13, color:"#6b7280" }} />
                    </Box>
                    <Typography sx={{ fontSize:FONT_SIZE, fontWeight:600, px:0.875, color:"#374151" }}>{totals}</Typography>
                  </Box>
                </Box>
              </Box>

              {/* CMPH / CI / BMPH dengan Radio */}
              <Box sx={{ display:"flex", gap:0.875, alignItems:"center" }}>
                {/* CMPH */}
                <Box>
                  <Typography sx={labelSx}>CMPH</Typography>
                  <Box sx={{ display:"flex", alignItems:"center", gap:0.4 }}>
                    <TextField value={cmph} onChange={e=>setCmph(e.target.value)} size="small"
                      disabled={ciSelected==="cmph"}
                      sx={{ ...inputSx, width:74 }}
                    />
                    <Radio checked={ciSelected==="cmph"} onChange={()=>handleCiSelected("cmph")} size="small" sx={{ p:0.4 }} />
                  </Box>
                </Box>
                {/* CI */}
                <Box>
                  <Typography sx={labelSx}>CI</Typography>
                  <Box sx={{ display:"flex", alignItems:"center", gap:0.4 }}>
                    <TextField value={ci} onChange={e=>setCi(e.target.value)} size="small"
                      disabled={ciSelected==="ci"}
                      sx={{
                        ...inputSx, width:74,
                        "& .MuiOutlinedInput-root": {
                          ...inputSx["& .MuiOutlinedInput-root"],
                          bgcolor: ciSelected==="ci" ? "#f3f4f6" : "#dbeafe",
                        },
                      }}
                    />
                    <Radio checked={ciSelected==="ci"} onChange={()=>handleCiSelected("ci")} size="small" sx={{ p:0.4 }} />
                  </Box>
                </Box>
                {/* BMPH */}
                <Box>
                  <Typography sx={labelSx}>BMPH</Typography>
                  <TextField value={bmph} onChange={e=>setBmph(e.target.value)} size="small"
                    disabled={ciSelected==="ci"}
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

          {/* ROW 4 — Bollards */}
          <Box sx={{ display:"flex", gap:1.25, mb:1.25, alignItems:"flex-end" }}>
            <LabeledSelect label={t("Bollard aft")} value={bollardAft} onChange={setBollardAft} width={68}>
              {["10","11","12","13","14","15"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </LabeledSelect>
            <LabeledTextField label={t("offset (m)")} value={offsetAft}  onChange={setOffsetAft}  width={82} />
            <LabeledSelect label={t("Bollard fore")} value={bollardFore} onChange={setBollardFore} width={76}>
              {["10","11","12","13","14","15"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </LabeledSelect>
            <LabeledTextField label={t("offset (m)")} value={offsetFore} onChange={setOffsetFore} width={82} />
          </Box>

          {/* ROW 5 — Operator table */}
          <Box sx={{ border:"1.5px solid #e5e7eb", borderRadius:"10px", bgcolor:"white", p:1.25 }}>
            {/* Header */}
            <Box sx={{ display:"grid", gridTemplateColumns:"1fr 90px 1fr 90px 52px", gap:0.875, mb:0.4 }}>
              <Typography sx={{ ...labelSx, mb:0 }}>{t("Operator Name")}</Typography>
              <Typography sx={{ ...labelSx, mb:0 }}>{t("Service Code")}</Typography>
              <Typography sx={{ ...labelSx, mb:0 }}>{t("Service Name")}</Typography>
              <Typography sx={{ ...labelSx, mb:0 }}>{t("Direction")}</Typography>
              <Box />
            </Box>

            {/* Rows */}
            {operators.map((row, idx) => (
              <Box key={row.id} sx={{ display:"grid", gridTemplateColumns:"1fr 90px 1fr 90px 52px", gap:0.875, mb:0.75, alignItems:"center" }}>
                <FormControl fullWidth>
                  <Select value={row.operatorName} onChange={e=>updateOperator(row.id,"operatorName",e.target.value)} size="small" sx={selectSx} displayEmpty MenuProps={selectMenuProps}>
                    <MenuItem value=""><em>—</em></MenuItem>
                    <MenuItem value="KOW - Lowloon Shipping">{t("KOW - Lowloon Shipping")}</MenuItem>
                    <MenuItem value="Other Operator">{t("Other Operator")}</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <Select value={row.serviceCode} onChange={e=>updateOperator(row.id,"serviceCode",e.target.value)} size="small" sx={selectSx} displayEmpty MenuProps={selectMenuProps}>
                    <MenuItem value=""><em>—</em></MenuItem>
                    <MenuItem value="WA4">WA4</MenuItem>
                    <MenuItem value="KOW">KOW</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <Select value={row.serviceName} onChange={e=>updateOperator(row.id,"serviceName",e.target.value)} size="small" sx={selectSx} displayEmpty MenuProps={selectMenuProps}>
                    <MenuItem value=""><em>—</em></MenuItem>
                    <MenuItem value="West Africa 4">{t("West Africa 4")}</MenuItem>
                    <MenuItem value="Kowloon Shipping">{t("Kowloon Shipping")}</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <Select value={row.direction} onChange={e=>updateOperator(row.id,"direction",e.target.value)} size="small" sx={selectSx} displayEmpty MenuProps={selectMenuProps}>
                    <MenuItem value=""><em>—</em></MenuItem>
                    <MenuItem value="N">N</MenuItem>
                    <MenuItem value="S">S</MenuItem>
                    <MenuItem value="E">E</MenuItem>
                    <MenuItem value="W">W</MenuItem>
                  </Select>
                </FormControl>
                {/* + / - buttons */}
                <Box sx={{ display:"flex", gap:0.5 }}>
                  {idx === operators.length - 1 && (
                    <IconButton size="small" onClick={addOperatorRow}
                      sx={{ width:22, height:22, bgcolor:"#6C3FC5", color:"white", borderRadius:"4px", "&:hover":{bgcolor:"#5b33a8"} }}>
                      <AddIcon sx={{ fontSize:13 }} />
                    </IconButton>
                  )}
                  <IconButton size="small" onClick={()=>removeOperatorRow(row.id)}
                    disabled={operators.length===1}
                    sx={{ width:22, height:22, bgcolor:operators.length===1?"#e0e0e0":"#ef5350", color:"white", borderRadius:"4px", "&:hover":{bgcolor:operators.length===1?"#e0e0e0":"#c62828"} }}>
                    <RemoveIcon sx={{ fontSize:13 }} />
                  </IconButton>
                </Box>
              </Box>
            ))}
          </Box>

        </Box>

        {/* ── Actions ── */}
        <Box sx={{ bgcolor:"white", borderTop:"1.5px solid #e0e0e0", px:3, py:1, display:"flex", justifyContent:"flex-end", gap:1.25, flexShrink:0 }}>
          <Button onClick={onClose} variant="outlined"
            sx={{ textTransform:"none", fontSize:FONT_SIZE, fontWeight:FONT_W, color:"#374151", borderColor:"#e0e0e0", borderWidth:"1.5px", borderRadius:RADIUS, px:2.5, height:H, minWidth:80, "&:hover":{borderColor:"#9ca3af",bgcolor:"#f9fafb"} }}>
            {t("Cancel")}
          </Button>
          <Button variant="contained"
            sx={{ textTransform:"none", fontSize:FONT_SIZE, fontWeight:600, px:2.5, height:H, minWidth:80, borderRadius:RADIUS, background:"linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)", boxShadow:"0 2px 8px rgba(109,40,217,0.28)", "&:hover":{opacity:0.92,boxShadow:"0 4px 14px rgba(109,40,217,0.38)"} }}>
            {t("Save")}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default AddProforma;