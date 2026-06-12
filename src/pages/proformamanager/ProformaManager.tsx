"use client"

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Box,
  Typography,
  Paper,
  Grid,
  useTheme,
  IconButton,
  ButtonBase,
} from "@mui/material";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import TuneIcon from "@mui/icons-material/Tune";
import dayjs, { Dayjs } from "dayjs";

import { useTranslation } from "react-i18next";

import GraphProfManagerPage from "@/app/page/graphprofmanager/page";
import TableProfManagerPage from "@/app/page/tableprofmanager/page";

// ─── Design tokens ────────────────────────────────────────────────────────────
const H          = 36;
const RADIUS     = "9px";
const BTN_RADIUS = "7px";
const SEG_BG     = "#ebebed";
const TRANS      = "background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease, opacity 0.14s ease, transform 0.1s ease";
const FONT_SIZE  = 13;
const FONT_W     = 500;

// ─── Shared menu styles ───────────────────────────────────────────────────────
const menuPaperSx = {
  position: "absolute" as const,
  top: "calc(100% + 6px)",
  border: "1.5px solid #e5e7eb",
  borderRadius: "12px",
  boxShadow: "0 8px 28px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)",
  zIndex: 9999,
  overflow: "hidden",
  py: "4px",
  bgcolor: "#fff",
};

const menuItemSx = (isSelected: boolean) => ({
  width: "100%",
  px: 2,
  py: "9px",
  fontSize: FONT_SIZE,
  fontWeight: FONT_W,
  fontFamily: "inherit",
  color: "#374151",
  justifyContent: "flex-start",
  gap: 1.5,
  bgcolor: isSelected ? "#f3f4f6" : "transparent",
  transition: "background 0.12s",
  "&:hover": { bgcolor: "#f3f4f6" },
});

// ─── Dropdown trigger style ───────────────────────────────────────────────────
const dropdownBtnSx = (open: boolean) => ({
  height: H,
  px: 1.75,
  border: `2px solid ${open ? "#9ca3af" : "#e0e0e0"}`,
  borderRadius: RADIUS,
  fontSize: FONT_SIZE,
  fontWeight: FONT_W,
  fontFamily: "inherit",
  color: "#374151",
  bgcolor: "#fff",
  display: "flex",
  alignItems: "center",
  gap: 1,
  width: "100%",
  boxSizing: "border-box" as const,
  minWidth: 0,
  transition: TRANS,
  boxShadow: open ? "0 0 0 3px rgba(25,118,210,0.08)" : "none",
  cursor: "pointer",
  "&:hover": { borderColor: "#9ca3af", boxShadow: "0 0 0 3px rgba(25,118,210,0.08)" },
});

// ─── useDropdown hook ─────────────────────────────────────────────────────────
function useDropdown() {
  const [open, setOpen] = useState(false);
  const btnRef  = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown",   onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown",   onKey);
    };
  }, [open]);
  return { open, setOpen, btnRef, menuRef };
}

// ─── Chevron helper ───────────────────────────────────────────────────────────
const Chevron = ({ open }: { open: boolean }) => (
  <KeyboardArrowDownIcon sx={{ fontSize: 18, color: "#9ca3af", transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "none", ml: "auto", flexShrink: 0 }} />
);

// ─── SegmentedGroup ───────────────────────────────────────────────────────────
interface SegmentedGroupProps {
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  formatLabel?: (v: string) => string;
  minBtnWidth?: number;
}

function SegmentedGroup({ options, value, onChange, formatLabel, minBtnWidth = 64 }: SegmentedGroupProps) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", bgcolor: SEG_BG, borderRadius: RADIUS, p: "3px", gap: "2px" }}>
      {options.map(opt => {
        const isActive = value === opt;
        const label = formatLabel ? formatLabel(opt) : opt.charAt(0).toUpperCase() + opt.slice(1);
        return (
          <ButtonBase key={opt} onClick={() => onChange(opt)} disableRipple sx={{
            height: H - 6, minWidth: minBtnWidth, flex: 1, px: 2, borderRadius: BTN_RADIUS,
            fontSize: FONT_SIZE, fontWeight: FONT_W, fontFamily: "inherit",
            whiteSpace: "nowrap", letterSpacing: "0.01em", transition: TRANS,
            color:   isActive ? "#111827" : "#6b7280",
            bgcolor: isActive ? "#fff"    : "transparent",
            boxShadow: isActive ? "0 1px 4px rgba(0,0,0,0.13), 0 0 0 1px rgba(0,0,0,0.05)" : "none",
            "&:hover": { color: isActive ? "#111827" : "#374151", bgcolor: isActive ? "#fff" : "rgba(255,255,255,0.6)" },
          }}>
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

// ─── RotationDropdown ─────────────────────────────────────────────────────────
const ROTATION_OPTIONS = ["Top", "Right", "Bottom", "Left"] as const;
type RotationValue = typeof ROTATION_OPTIONS[number];

const RotationDropdown = React.memo(({ value, onChange }: { value: RotationValue; onChange: (v: RotationValue) => void }) => {
  const { t } = useTranslation("common");
  const { open, setOpen, btnRef, menuRef } = useDropdown();
  return (
    <Box sx={{ position: "relative", width: "100%", boxSizing: "border-box" }}>
      <ButtonBase ref={btnRef} disableRipple onClick={() => setOpen(v => !v)} sx={dropdownBtnSx(open)}>
        <Box sx={{ flex: 1, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t(value)}</Box>
        <Chevron open={open} />
      </ButtonBase>
      {open && (
        <Paper ref={menuRef} sx={{ ...menuPaperSx, left: 0, right: 0 }}>
          {ROTATION_OPTIONS.map(opt => (
            <ButtonBase key={opt} disableRipple onClick={() => { onChange(opt); setOpen(false); }} sx={menuItemSx(value === opt)}>
              {t(opt)}
            </ButtonBase>
          ))}
        </Paper>
      )}
    </Box>
  );
});
RotationDropdown.displayName = "RotationDropdown";

// ─── TimePeriodDropdown ───────────────────────────────────────────────────────
const TIME_OPTIONS = [
  { value: "week",  label: "per Week"  },
  { value: "month", label: "per Month" },
  { value: "year",  label: "per Year"  },
] as const;
type TimeFilterValue = "week" | "month" | "year";

const TimePeriodDropdown = React.memo(({ value, onChange }: { value: TimeFilterValue; onChange: (v: TimeFilterValue) => void }) => {
  const { t } = useTranslation("common");
  const { open, setOpen, btnRef, menuRef } = useDropdown();
  const label = TIME_OPTIONS.find(o => o.value === value)?.label || "Select";
  return (
    <Box sx={{ position: "relative", width: "100%", boxSizing: "border-box" }}>
      <ButtonBase ref={btnRef} disableRipple onClick={() => setOpen(v => !v)} sx={dropdownBtnSx(open)}>
        <Box sx={{ flex: 1, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t(label)}</Box>
        <Chevron open={open} />
      </ButtonBase>
      {open && (
        <Paper ref={menuRef} sx={{ ...menuPaperSx, left: 0, right: 0 }}>
          {TIME_OPTIONS.map(opt => (
            <ButtonBase key={opt.value} disableRipple onClick={() => { onChange(opt.value); setOpen(false); }} sx={menuItemSx(value === opt.value)}>
              {t(opt.label)}
            </ButtonBase>
          ))}
        </Paper>
      )}
    </Box>
  );
});
TimePeriodDropdown.displayName = "TimePeriodDropdown";

// ─── CalendarPopup ────────────────────────────────────────────────────────────
const CalendarPopup: React.FC<{
  rangeStart: Dayjs; rangeEnd: Dayjs;
  onChange: (start: Dayjs, end: Dayjs) => void;
}> = ({ rangeStart, rangeEnd, onChange }) => {
  const theme = useTheme();
  const [calMonth,     setCalMonth]     = useState<Dayjs>(rangeStart.startOf("month"));
  const [phase,        setPhase]        = useState<"start" | "end">("start");
  const [pendingStart, setPendingStart] = useState<Dayjs>(rangeStart);

  const primary    = theme.palette.primary.main;
  const light      = theme.palette.primary.light;
  const daysOfWeek = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  const calendar = useMemo(() => {
    const s = calMonth.startOf("month").startOf("week");
    const e = calMonth.endOf("month").endOf("week");
    const days: Dayjs[] = [];
    let cur = s;
    while (cur.isBefore(e) || cur.isSame(e, "day")) { days.push(cur); cur = cur.add(1, "day"); }
    return days;
  }, [calMonth]);

  const handleDay = (day: Dayjs) => {
    if (phase === "start") { setPendingStart(day); setPhase("end"); }
    else {
      const [s, e] = day.isBefore(pendingStart, "day") ? [day, pendingStart] : [pendingStart, day];
      onChange(s, e);
      setPhase("start");
    }
  };

  const effStart  = phase === "end" ? pendingStart : rangeStart;
  const effEnd    = phase === "end" ? null : rangeEnd;
  const isInRange = (d: Dayjs) => effEnd !== null && d.isAfter(effStart, "day") && d.isBefore(effEnd, "day");
  const isStart   = (d: Dayjs) => d.isSame(effStart, "day");
  const isEnd     = (d: Dayjs) => effEnd !== null && d.isSame(effEnd, "day");

  return (
    <>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1, pt: 1.5, pb: 1 }}>
        <IconButton size="small" onClick={() => setCalMonth(calMonth.subtract(1, "month"))} sx={{ color: "#6b7280", "&:hover": { bgcolor: "#f3f4f6", color: primary } }}>
          <ChevronLeftIcon sx={{ fontSize: 16 }} />
        </IconButton>
        <Typography fontWeight={600} sx={{ fontSize: 12, color: "#374151" }}>{calMonth.format("MMMM YYYY")}</Typography>
        <IconButton size="small" onClick={() => setCalMonth(calMonth.add(1, "month"))} sx={{ color: "#6b7280", "&:hover": { bgcolor: "#f3f4f6", color: primary } }}>
          <ChevronRightIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Box>

      <Grid container sx={{ px: 1, mb: 0.5 }}>
        {daysOfWeek.map(d => (
          <Grid size={12 / 7} key={d}>
            <Box sx={{ textAlign: "center" }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ fontSize: "0.58rem" }}>{d}</Typography>
            </Box>
          </Grid>
        ))}
      </Grid>

      <Grid container sx={{ px: 1, pb: 1.5 }}>
        {calendar.map((day, idx) => {
          const inRange   = isInRange(day);
          const isS       = isStart(day);
          const isE       = isEnd(day);
          const endpoint  = isS || isE;
          const currMonth = day.month() === calMonth.month();
          const todayDay  = day.isSame(dayjs(), "day");
          return (
            <Grid size={12 / 7} key={idx}>
              <Box onClick={() => handleDay(day)} sx={{ height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", bgcolor: inRange ? `${primary}18` : "transparent", borderRadius: isS ? "50% 0 0 50%" : isE ? "0 50% 50% 0" : "0" }}>
                <Box sx={{ width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", bgcolor: endpoint ? primary : "transparent", border: todayDay && !endpoint ? `2px solid ${light}` : "2px solid transparent", "&:hover": { bgcolor: endpoint ? primary : `${primary}22` }, transition: "all 0.15s" }}>
                  <Typography sx={{ fontSize: "0.65rem", fontWeight: endpoint ? 700 : todayDay ? 600 : 400, color: endpoint ? "white" : !currMonth ? "#d1d5db" : todayDay ? primary : "#374151", lineHeight: 1 }}>
                    {day.date()}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          );
        })}
      </Grid>

      {effEnd && (
        <Box sx={{ px: 1.5, pb: 1.5 }}>
          <Box sx={{ bgcolor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", px: 1.5, py: 0.75, textAlign: "center" }}>
            <Typography sx={{ fontSize: "0.67rem", color: "#64748b", fontWeight: 500 }}>
              {effStart.format("MMM D")} – {effEnd.format("MMM D, YYYY")}
            </Typography>
          </Box>
        </Box>
      )}
    </>
  );
};

// ─── DateRangeTrigger ─────────────────────────────────────────────────────────
const DateRangeTrigger: React.FC<{
  rangeStart: Dayjs; rangeEnd: Dayjs;
  onChange: (start: Dayjs, end: Dayjs) => void;
  timeFilter: TimeFilterValue;
  selectedDate: Dayjs;
  onSelectedDateChange: (d: Dayjs) => void;
}> = ({ rangeStart, rangeEnd, onChange, timeFilter, selectedDate, onSelectedDateChange }) => {
  const theme = useTheme();
  const [open, setOpen]   = useState(false);
  const triggerRef        = useRef<HTMLDivElement>(null);
  const popupRef          = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!popupRef.current?.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = useMemo(() => {
    if (timeFilter === "week")  return `${rangeStart.format("MMM D")} – ${rangeEnd.format("MMM D, YYYY")}`;
    if (timeFilter === "month") return selectedDate.format("MMMM YYYY");
    return selectedDate.format("YYYY");
  }, [timeFilter, rangeStart, rangeEnd, selectedDate]);

  const generateMonths = () => Array.from({ length: 12 }, (_, i) => dayjs().month(i).year(selectedDate.year()));
  const generateYears  = () => { const s = Math.floor(selectedDate.year() / 12) * 12; return Array.from({ length: 12 }, (_, i) => s + i); };

  return (
    <Box ref={triggerRef} sx={{ position: "relative" }}>
      <ButtonBase disableRipple onClick={() => setOpen(v => !v)} sx={{ ...dropdownBtnSx(open), justifyContent: "space-between" }}>
        <Box sx={{ flex: 1, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: FONT_SIZE, color: "#374151" }}>
          {label}
        </Box>
        <Chevron open={open} />
      </ButtonBase>

      {open && (
        <Paper
          ref={popupRef}
          sx={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            width: 260,
            border: "1.5px solid #e5e7eb",
            borderRadius: "12px",
            boxShadow: "0 8px 28px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)",
            zIndex: 9999,
            bgcolor: "#fff",
            overflow: "hidden",
          }}
        >
          {/* ── Week: calendar ── */}
          {timeFilter === "week" && (
            <CalendarPopup rangeStart={rangeStart} rangeEnd={rangeEnd} onChange={(s, e) => { onChange(s, e); }} />
          )}

          {/* ── Month: month grid ── */}
          {timeFilter === "month" && (
            <Box sx={{ p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
                <Box onClick={() => onSelectedDateChange(selectedDate.subtract(1, "year"))} sx={{ cursor: "pointer", p: 0.5, borderRadius: "6px", color: "#6b7280", "&:hover": { bgcolor: "#f3f4f6", color: "#374151" }, display: "flex" }}>
                  <ChevronLeftIcon sx={{ fontSize: 16 }} />
                </Box>
                <Typography sx={{ fontSize: FONT_SIZE, fontWeight: 600, color: "#374151" }}>{selectedDate.year()}</Typography>
                <Box onClick={() => onSelectedDateChange(selectedDate.add(1, "year"))} sx={{ cursor: "pointer", p: 0.5, borderRadius: "6px", color: "#6b7280", "&:hover": { bgcolor: "#f3f4f6", color: "#374151" }, display: "flex" }}>
                  <ChevronRightIcon sx={{ fontSize: 16 }} />
                </Box>
              </Box>
              <Grid container spacing={0.75}>
                {generateMonths().map(m => {
                  const sel = m.month() === selectedDate.month() && m.year() === selectedDate.year();
                  const cur = m.month() === dayjs().month() && m.year() === dayjs().year();
                  return (
                    <Grid size={4} key={m.month()}>
                      <Box onClick={() => { onSelectedDateChange(m); setOpen(false); }} sx={{ height: 34, borderRadius: BTN_RADIUS, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 12, fontWeight: sel ? 600 : 500, color: sel ? "white" : cur ? theme.palette.primary.main : "#374151", bgcolor: sel ? theme.palette.primary.main : "transparent", border: cur && !sel ? `2px solid ${theme.palette.primary.light}` : "2px solid transparent", transition: "all 0.15s", "&:hover": { bgcolor: sel ? theme.palette.primary.main : "#f3f4f6" } }}>
                        {m.format("MMM")}
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>
          )}

          {/* ── Year: year grid ── */}
          {timeFilter === "year" && (() => {
            const years = generateYears();
            return (
              <Box sx={{ p: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
                  <Box onClick={() => onSelectedDateChange(selectedDate.subtract(12, "year"))} sx={{ cursor: "pointer", p: 0.5, borderRadius: "6px", color: "#6b7280", "&:hover": { bgcolor: "#f3f4f6", color: "#374151" }, display: "flex" }}>
                    <ChevronLeftIcon sx={{ fontSize: 16 }} />
                  </Box>
                  <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>{years[0]} – {years[years.length - 1]}</Typography>
                  <Box onClick={() => onSelectedDateChange(selectedDate.add(12, "year"))} sx={{ cursor: "pointer", p: 0.5, borderRadius: "6px", color: "#6b7280", "&:hover": { bgcolor: "#f3f4f6", color: "#374151" }, display: "flex" }}>
                    <ChevronRightIcon sx={{ fontSize: 16 }} />
                  </Box>
                </Box>
                <Grid container spacing={0.75}>
                  {years.map(y => {
                    const sel = y === selectedDate.year();
                    const cur = y === dayjs().year();
                    return (
                      <Grid size={4} key={y}>
                        <Box onClick={() => { onSelectedDateChange(selectedDate.year(y)); setOpen(false); }} sx={{ height: 34, borderRadius: BTN_RADIUS, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 12, fontWeight: sel ? 600 : 500, color: sel ? "white" : cur ? theme.palette.primary.main : "#374151", bgcolor: sel ? theme.palette.primary.main : "transparent", border: cur && !sel ? `2px solid ${theme.palette.primary.light}` : "2px solid transparent", transition: "all 0.15s", "&:hover": { bgcolor: sel ? theme.palette.primary.main : "#f3f4f6" } }}>
                          {y}
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            );
          })()}
        </Paper>
      )}
    </Box>
  );
};

// ─── SectionLabel ─────────────────────────────────────────────────────────────
const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <Typography variant="caption" sx={{ display: "block", fontWeight: 600, fontSize: "0.67rem", color: "#6b7280", mb: 0.75, textTransform: "uppercase", letterSpacing: "0.05em" }}>
    {children}
  </Typography>
);

// ─── FilterDivider ────────────────────────────────────────────────────────────
const FilterDivider = () => (
  <Box sx={{ height: "1px", bgcolor: "#f0f0f0", my: 1.75 }} />
);

// ─── FilterSidebar ────────────────────────────────────────────────────────────
interface FilterSidebarProps {
  displayMode: "graph" | "table";
  onDisplayModeChange: (v: "graph" | "table") => void;
  rotation: RotationValue;
  onRotationChange: (v: RotationValue) => void;
  timeFilter: TimeFilterValue;
  onTimeFilterChange: (v: TimeFilterValue) => void;
  rangeStart: Dayjs;
  rangeEnd: Dayjs;
  onRangeChange: (start: Dayjs, end: Dayjs) => void;
  selectedDate: Dayjs;
  onSelectedDateChange: (d: Dayjs) => void;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({
  displayMode, onDisplayModeChange,
  rotation, onRotationChange,
  timeFilter, onTimeFilterChange,
  rangeStart, rangeEnd, onRangeChange,
  selectedDate, onSelectedDateChange,
}) => {
  const { t } = useTranslation("common");
  return (
    <Box sx={{
      width: 210,
      flexShrink: 0,
      bgcolor: "#fff",
      borderRight: "1px solid #e5e7eb",
      minHeight: "100%",
      display: "flex",
      flexDirection: "column",
      pt: 2,
      pb: 3,
      overflow: "visible",
      position: "relative",
    }}>
      {/* Header */}
      <Box sx={{ px: 2, mb: 2, display: "flex", alignItems: "center", gap: 1 }}>
        <TuneIcon sx={{ fontSize: 15, color: "#6b7280" }} />
        <Typography sx={{ fontSize: FONT_SIZE, fontWeight: 600, color: "#374151", letterSpacing: "0.02em" }}>
          {t("Filters")}
        </Typography>
      </Box>

      <Box sx={{ px: 2, flex: 1, overflow: "visible" }}>

        {/* ── Rotation ── */}
        <SectionLabel>{t("Rotation")}</SectionLabel>
        <RotationDropdown value={rotation} onChange={onRotationChange} />

        <FilterDivider />

        {/* ── Display Mode ── */}
        <SectionLabel>{t("Display Mode")}</SectionLabel>
        <SegmentedGroup
          options={["graph", "table"] as const}
          value={displayMode}
          onChange={(v) => onDisplayModeChange(v as "graph" | "table")}
          formatLabel={(v) => v.charAt(0).toUpperCase() + v.slice(1)}
          minBtnWidth={64}
        />

        <FilterDivider />

        {/* ── Time Period ── */}
        <SectionLabel>{t("Time Period")}</SectionLabel>
        <TimePeriodDropdown value={timeFilter} onChange={onTimeFilterChange} />

        <FilterDivider />

        {/* ── Date Range ── */}
        <SectionLabel>{t("Date Range")}</SectionLabel>
        <DateRangeTrigger
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          onChange={onRangeChange}
          timeFilter={timeFilter}
          selectedDate={selectedDate}
          onSelectedDateChange={onSelectedDateChange}
        />

      </Box>
    </Box>
  );
};

// ─── ProformaManager ──────────────────────────────────────────────────────────
const ProformaManager = () => {
  const theme = useTheme();
  const [displayMode,  setDisplayMode]  = useState<"graph" | "table">("graph");
  const [timeFilter,   setTimeFilter]   = useState<TimeFilterValue>("week");
  const [rotation,     setRotation]     = useState<RotationValue>("Bottom");
  const [rangeStart,   setRangeStart]   = useState<Dayjs>(dayjs().startOf("week"));
  const [rangeEnd,     setRangeEnd]     = useState<Dayjs>(dayjs().endOf("week"));
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());

  return (
    <Box sx={{ width: "100%", bgcolor: "#fafafa", display: "flex", flexDirection: "column" }}>

      {/* ── Body ── */}
      <Box sx={{ display: "flex", alignItems: "flex-start", flex: 1 }}>

        {/* ── Filter Sidebar ── */}
        <FilterSidebar
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          rotation={rotation}
          onRotationChange={setRotation}
          timeFilter={timeFilter}
          onTimeFilterChange={setTimeFilter}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          onRangeChange={(s, e) => { setRangeStart(s); setRangeEnd(e); }}
          selectedDate={selectedDate}
          onSelectedDateChange={setSelectedDate}
        />

        {/* ── Main Content ── */}
        <Box sx={{ flex: 1, display: "flex", flexDirection: "column", overflow: "auto" }}>
          <Box sx={{ p: 2 }}>
            <Paper sx={{
              bgcolor: "white",
              borderRadius: 3,
              boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
              border: `1px solid ${theme.palette.divider}`,
              overflow: "hidden",
            }}>
              {displayMode === "graph" ? (
                <GraphProfManagerPage
                  position={rotation}
                  timeFilter={timeFilter}
                  rangeStart={rangeStart}
                  rangeEnd={rangeEnd}
                  selectedDate={selectedDate}
                />
              ) : (
                <TableProfManagerPage />
              )}
            </Paper>
          </Box>
        </Box>

      </Box>
    </Box>
  );
};

export default ProformaManager;