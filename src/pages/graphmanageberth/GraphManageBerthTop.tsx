import { Box, Button, Paper, Typography } from "@mui/material";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import React from "react";
import { useTranslation } from "react-i18next";
import DetailGraphPopupPage from "@/app/page/detailgrouppopup/page";
import Loading from "@/component/loading";
import VesselDetailPopupPage from "@/app/page/vesseldetailpopup/page";
import VesselTooltipPopupPage from "@/app/page/vesseltooltippopup/page";
import MeratusLogo from "../../../public/Logo Meratuss.png";
import CtpLogo from "../../../public/Logo Ctp.jpg";
import MaerskLogo from "../../../public/Logo Maersk.jpg";
import SpillLogo from "../../../public/Logo Spill.jpg";
import TantoLogo from "../../../public/Logo Tanto.png";
import TemasLogo from "../../../public/Logo Temas.jpg";
import { TaskDisplayConfig, DEFAULT_TASK_DISPLAY_CONFIG } from "../filtertask/FilterTask";
import BerthSuggestionModal, {BerthSuggestionButton} from "../berthsuggest/BerthSuggest";
import datadummy from "../../../datadummy.json"
import StatusLegend from "../stautuslegend/StatusLegend";

// ─── Types ────────────────────────────────────────────────────────────────────
interface GraphManageBerthProps {
  viewMode: "actuals" | "proformas";
  displayConfig?: TaskDisplayConfig;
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

type CollisionState = "none" | "shadow" | "body";

interface TaskDOMEntry {
  wrapperEl: HTMLDivElement;
  mainEl: HTMLDivElement;
  contentEl: HTMLDivElement;
  leftShadowEl: HTMLDivElement;
  rightShadowEl: HTMLDivElement;
  buffer7mFraction: number;
}

// ─── Global DOM registries (bypass React render cycle for drag/collision) ─────
const globalTaskRegistry = new Map<string, TaskDOMEntry>();
const globalSelectedTaskId = { current: null as string | null };
const globalRowOverlayRegistry = new Map<HTMLDivElement, HTMLDivElement>();
const globalColumnOverlayRegistry = new Map<string, HTMLDivElement>();

interface FooterMeterLabel {
  startEl: HTMLDivElement;
  endEl: HTMLDivElement;
  containerEl: HTMLDivElement;
}
const globalFooterMeterRegistry = new Map<string, FooterMeterLabel>();
const globalTimelineScrollRef = { current: null as HTMLDivElement | null };

// ─── Stable empty array constant ──────────────────────────────────────────────
const EMPTY_TASKS: TimelineItem[] = [];

// ─── Layout constants ─────────────────────────────────────────────────────────
const ROW_HEIGHT = 36;
const HOURS_PER_ROW = 6;
const MAX_ROWS = 4;
const UA_COL_WIDTH = 60;
const ROW_HEIGHT_TOTAL = ROW_HEIGHT * MAX_ROWS;
const OVERSCAN = 3;

// ─── Warna aktif hari ini ─────────────────────────────────────────────────────
const TODAY_COLOR = "#6C3FC5";
const TODAY_BG    = "#EDE7F6";

const COMPANY_LOGO_MAP: Record<string, string> = {
  // by companyCode
  MRT: MeratusLogo.src,
  CTP: CtpLogo.src,
  MSK: MaerskLogo.src,
  SPL: SpillLogo.src,
  TNT: TantoLogo.src,
  TMS: TemasLogo.src,
  // tambahkan mapping lain sesuai kebutuhan
};

function getCompanyLogo(task: TimelineItem): string | null {
  if (!task.companyCode) return null;
  return COMPANY_LOGO_MAP[task.companyCode.toUpperCase()] ?? null;
}

// ─── Helper: ubah overflow semua ancestor sampai scroll container ─────────────
/**
 * Saat drag dimulai, kita perlu memastikan semua parent element
 * tidak memotong (clip) task yang sedang di-drag.
 * Fungsi ini menyimpan overflow asli dan mengubahnya ke "visible".
 */
function makeAncestorsVisible(
  el: HTMLElement,
  stopEl: HTMLElement | null
): Array<{ el: HTMLElement; overflow: string; zIndex: string }> {
  const modified: Array<{ el: HTMLElement; overflow: string; zIndex: string }> = [];
  let current = el.parentElement;
  while (current && current !== stopEl) {
    const cs = getComputedStyle(current);
    const ov = cs.overflow;
    const oz = cs.zIndex;
    // Simpan & ubah hanya jika overflow bukan visible
    if (ov !== "visible") {
      modified.push({ el: current, overflow: current.style.overflow, zIndex: current.style.zIndex });
      current.style.overflow = "visible";
    }
    current = current.parentElement;
  }
  return modified;
}

function restoreAncestors(modified: Array<{ el: HTMLElement; overflow: string; zIndex: string }>) {
  for (const { el, overflow } of modified) {
    el.style.overflow = overflow;
  }
}

// ─── Overlay helpers ──────────────────────────────────────────────────────────
function showColumnDragOverlay(
  groupId: string,
  leftPx: number,
  widthPx: number,
  newStartMeter: number,
  newEndMeter: number
) {
  const scrollEl = globalTimelineScrollRef.current;
  if (!scrollEl) return;

  let overlayEl = globalColumnOverlayRegistry.get(groupId);
  if (!overlayEl) {
    overlayEl = document.createElement("div");
    overlayEl.style.cssText = `
      position:absolute; top:0; pointer-events:none; z-index:24;
      background:rgba(25,118,210,0.15);
      border-left:2px solid rgba(25,118,210,0.7);
      border-right:2px solid rgba(25,118,210,0.7);
      box-sizing:border-box;
    `;
    const guideLineEl = document.createElement("div");
    guideLineEl.dataset.role = "colGuideLine";
    guideLineEl.style.cssText = `
      position:absolute; top:0; left:50%;
      transform:translateX(-50%);
      width:1px; height:100%;
      border-left:1.5px dashed rgba(25,118,210,0.4);
      pointer-events:none;
    `;
    overlayEl.appendChild(guideLineEl);
    if (scrollEl.style.position !== "relative" && getComputedStyle(scrollEl).position === "static") {
      scrollEl.style.position = "relative";
    }
    scrollEl.appendChild(overlayEl);
    globalColumnOverlayRegistry.set(groupId, overlayEl);
  }

  const totalHeight = scrollEl.scrollHeight;
  overlayEl.style.left   = `${leftPx}px`;
  overlayEl.style.width  = `${widthPx}px`;
  overlayEl.style.height = `${totalHeight}px`;
  overlayEl.style.display = "block";

  const footerLabel = globalFooterMeterRegistry.get(groupId);
  if (footerLabel) {
    footerLabel.startEl.textContent = `${newStartMeter}m`;
    footerLabel.endEl.textContent   = `${newEndMeter}m`;
    footerLabel.startEl.style.display = "block";
    footerLabel.endEl.style.display   = "block";
    footerLabel.containerEl.style.backgroundColor = "rgba(25,118,210,0.08)";
    footerLabel.containerEl.style.borderTop = "2px solid rgba(25,118,210,0.6)";

    const containerRect = footerLabel.containerEl.getBoundingClientRect();
    const scrollRect    = scrollEl.getBoundingClientRect();
    const overlayLeftInViewport  = scrollRect.left + leftPx - scrollEl.scrollLeft;
    const overlayRightInViewport = overlayLeftInViewport + widthPx;
    const relLeft  = overlayLeftInViewport  - containerRect.left;
    const relRight = containerRect.right    - overlayRightInViewport;

    footerLabel.startEl.style.left  = `${relLeft}px`;
    footerLabel.startEl.style.right = "auto";
    footerLabel.endEl.style.right   = `${relRight}px`;
    footerLabel.endEl.style.left    = "auto";
  }
}

function hideColumnDragOverlay(groupId: string) {
  const overlayEl = globalColumnOverlayRegistry.get(groupId);
  if (overlayEl) overlayEl.style.display = "none";
  const footerLabel = globalFooterMeterRegistry.get(groupId);
  if (footerLabel) {
    footerLabel.startEl.style.display = "none";
    footerLabel.endEl.style.display   = "none";
    footerLabel.containerEl.style.backgroundColor = "";
    footerLabel.containerEl.style.borderTop = "";
  }
}

function calcTimeFromPx(
  topCurrentPx: number,
  durationHours: number,
  baseDate: Date,
  totalRowHeightPx: number
): { startLabel: string; endLabel: string } {
  const dayOffset = Math.floor(topCurrentPx / totalRowHeightPx);
  const topWithinDay = ((topCurrentPx % totalRowHeightPx) + totalRowHeightPx) % totalRowHeightPx;
  const startHourOfDay = (topWithinDay / totalRowHeightPx) * 24;
  const resultDate = new Date(baseDate);
  resultDate.setDate(resultDate.getDate() + dayOffset);

  const fmtDateTime = (date: Date, extraHours: number) => {
    const totalMinutes = Math.round((startHourOfDay + extraHours) * 60);
    const dayExtra = Math.floor(totalMinutes / (24 * 60));
    const minutesInDay = totalMinutes % (24 * 60);
    const hours = Math.floor(minutesInDay / 60);
    const mins = minutesInDay % 60;
    const d = new Date(date);
    d.setDate(d.getDate() + dayExtra);
    d.setHours(hours, mins, 0, 0);
    const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
    const dd = days[d.getDay()];
    const hh = d.getHours().toString().padStart(2, "0");
    const mm = d.getMinutes().toString().padStart(2, "0");
    return `${dd} ${d.getDate()} ${hh}:${mm}`;
  };

  return {
    startLabel: fmtDateTime(resultDate, 0),
    endLabel: fmtDateTime(resultDate, durationHours),
  };
}

function showRowDragOverlay(
  dayRowEl: HTMLDivElement,
  topPx: number,
  heightPx: number,
  translateY: number,
  translateX: number,
  durationHours: number,
  baseDate: Date,
  totalRowHeightPx: number
) {
  let overlayEl = globalRowOverlayRegistry.get(dayRowEl);
  if (!overlayEl) {
    overlayEl = document.createElement("div");
    overlayEl.style.cssText = `
      position:absolute; left:0; right:0;
      pointer-events:none; z-index:25;
      background:rgba(25,118,210,0.13);
      border-top:2px solid rgba(25,118,210,0.6);
      border-bottom:2px solid rgba(25,118,210,0.6);
      box-sizing:border-box;
    `;
    const startEl = document.createElement("div");
    startEl.dataset.role = "start";
    startEl.style.cssText = `
      position:absolute; left:4px;
      transform:translateY(-100%);
      font-size:0.65rem; font-weight:bold; color:#1565C0;
      background:white; border-radius:3px 3px 0 0;
      padding:1px 4px; white-space:nowrap; line-height:1.6;
      border:1.5px solid #1976D2; border-bottom:none;
      box-sizing:border-box;
    `;
    const endEl = document.createElement("div");
    endEl.dataset.role = "end";
    endEl.style.cssText = `
      position:absolute; left:4px; bottom:0;
      transform:translateY(100%);
      font-size:0.65rem; font-weight:bold; color:#1565C0;
      background:white; border-radius:0 0 3px 3px;
      padding:1px 4px; white-space:nowrap; line-height:1.6;
      border:1.5px solid #1976D2; border-top:none;
      box-sizing:border-box;
    `;
    overlayEl.appendChild(startEl);
    overlayEl.appendChild(endEl);
    dayRowEl.appendChild(overlayEl);
    globalRowOverlayRegistry.set(dayRowEl, overlayEl);
  }

  const currentTop = topPx + translateY;
  overlayEl.style.top    = `${currentTop}px`;
  overlayEl.style.height = `${heightPx}px`;

  const { startLabel, endLabel } = calcTimeFromPx(currentTop, durationHours, baseDate, totalRowHeightPx);
  const startEl = overlayEl.querySelector('[data-role="start"]') as HTMLDivElement;
  const endEl   = overlayEl.querySelector('[data-role="end"]')   as HTMLDivElement;
  if (startEl) startEl.textContent = startLabel;
  if (endEl)   endEl.textContent   = endLabel;

  overlayEl.style.display = "block";
}

function hideRowDragOverlay(dayRowEl: HTMLDivElement | null) {
  if (!dayRowEl) return;
  const overlayEl = globalRowOverlayRegistry.get(dayRowEl);
  if (overlayEl) overlayEl.style.display = "none";
}

// ─── UnallocatedTask ──────────────────────────────────────────────────────────
const UnallocatedTask = React.memo(({
  task,
  topPx,
  getStatusColor,
  onTaskClick,
}: {
  task: TimelineItem;
  topPx: number;
  heightPx: number;
  getStatusColor: (s: string) => string;
  getDayAbbreviation: (d: Date) => string;
  onTaskClick: (e: React.MouseEvent, task: TimelineItem) => void;
}) => {
  const statusColor = getStatusColor(task.status);
  const totalHeight = task.gangNumbers.length * ROW_HEIGHT - 4;

  return (
    <Box
      onClick={(e) => onTaskClick(e, task)}
      sx={{
        position: "absolute",
        left: "3px",
        right: "3px",
        top: `${topPx + 2}px`,
        height: `${totalHeight}px`,
        zIndex: 10,
        cursor: "pointer",
        borderRadius: "2px",
        overflow: "hidden",
        display: "flex",
        flexDirection: "row",
        bgcolor: "white",
        border: `1px solid ${statusColor}88`,
        boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
        transition: "box-shadow 0.12s",
        "&:hover": { boxShadow: `0 2px 6px ${statusColor}55`, border: `1px solid ${statusColor}` },
      }}
    >
      <Box sx={{ width: "4px", minWidth: "4px", bgcolor: statusColor, flexShrink: 0 }} />
      <Box sx={{
        width: "14px", minWidth: "14px",
        bgcolor: `${statusColor}22`,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "space-around",
        flexShrink: 0, py: "2px",
      }}>
        {task.gangNumbers.map((gangNum, idx) => (
          <Typography key={idx} sx={{ fontSize: "0.52rem", fontWeight: 700, color: statusColor, lineHeight: 1 }}>
            {gangNum}
          </Typography>
        ))}
      </Box>
      <Box sx={{ flex: 1, px: "3px", display: "flex", alignItems: "center", minWidth: 0, overflow: "hidden" }}>
        <Typography sx={{
          fontSize: "0.52rem",
          fontWeight: 600,
          color: "#1a1a2e",
          lineHeight: 1,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}>
          {task.vesName}
        </Typography>
      </Box>
    </Box>
  );
});
UnallocatedTask.displayName = "UnallocatedTask";

// ─── PopupContainer ───────────────────────────────────────────────────────────
interface PopupContainerRef {
  open: (task: TimelineItem) => void;
  close: () => void;
}

interface PopupContainerProps {
  getStatusColor: (s: string) => string;
  getDayAbbreviation: (d: Date) => string;
  onAddStop: (task: TimelineItem) => void;
  onAllocate: (task: TimelineItem) => void;
  onCancelStop: (task: TimelineItem) => void;
}

const PopupContainer = React.forwardRef(
  (props: PopupContainerProps, ref: React.Ref<PopupContainerRef>) => {
    const { getStatusColor, getDayAbbreviation, onAddStop, onAllocate, onCancelStop } = props;

    const [state, setState] = useState<{ visible: boolean; task: TimelineItem | null }>({
      visible: false,
      task: null,
    });

    React.useImperativeHandle(ref, () => ({
      open: (task: TimelineItem) => setState({ visible: true, task }),
      close: () => setState({ visible: false, task: null }),
    }));

    const handleClose = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setState({ visible: false, task: null });
    }, []);

    const handleAddStop = useCallback((task: TimelineItem) => {
      onAddStop(task);
      setState({ visible: false, task: null });
    }, [onAddStop]);

    const handleAllocate = useCallback((task: TimelineItem) => {
      onAllocate(task);
      setState({ visible: false, task: null });
    }, [onAllocate]);

    const handleCancelStop = useCallback((task: TimelineItem) => {
      onCancelStop(task);
      setState({ visible: false, task: null });
    }, [onCancelStop]);

    const isUnallocated = state.task?.kdTo === "UA";

    return (
      <>
        <VesselDetailPopupPage
          visible={state.visible}
          x={60}
          y={80}
          task={state.task}
          onClose={handleClose}
          getStatusColor={getStatusColor}
          getDayAbbreviation={getDayAbbreviation}
          onAddStop={isUnallocated ? handleAllocate : handleAddStop}
          onCancelStop={handleCancelStop}
          isUnallocated={isUnallocated}
        />
        <VesselTooltipPopupPage visible={state.visible} task={state.task} />
      </>
    );
  }
);
PopupContainer.displayName = "PopupContainer";

// ─── DraggableTask ────────────────────────────────────────────────────────────
const DraggableTask = React.memo(
  ({
    task,
    leftPercent,
    widthPercent,
    topPx,
    heightPx,
    buffer7mPercent,
    containerWidthRef,
    dayRowRef,
    groupId,
    minMeter,
    totalMeterRange,
    containerHeightPx,
    getStatusColor,
    getDayAbbreviation,
    onTaskClick,
    onDragEnd,
    onDoubleClick,
    displayConfig,   // ← prop baru
  }: {
    task: TimelineItem;
    leftPercent: number;
    widthPercent: number;
    topPx: number;
    heightPx: number;
    buffer7mPercent: number;
    containerWidthRef: React.RefObject<HTMLDivElement>;
    dayRowRef: React.RefObject<HTMLDivElement>;
    groupId: string;
    minMeter: number;
    totalMeterRange: number;
    containerHeightPx: number;
    getStatusColor: (s: string) => string;
    getDayAbbreviation: (d: Date) => string;
    onTaskClick: (e: React.MouseEvent, task: TimelineItem) => void;
    onDragEnd: (id: string, dx: number, dy: number) => void;
    onDoubleClick: (task: TimelineItem) => void;
    displayConfig: TaskDisplayConfig;  // ← prop baru
  }) => {
    const taskStart = new Date(task.reqStartTs);
    const taskEnd   = new Date(task.reqEndTs);
    const durationHours = (heightPx / ROW_HEIGHT) * HOURS_PER_ROW;
 
    const translateX = useRef(0);
    const translateY = useRef(0);
    const wrapperRef      = useRef<HTMLDivElement>(null);
    const mainBoxRef      = useRef<HTMLDivElement>(null);
    const contentBoxRef   = useRef<HTMLDivElement>(null);
    const leftShadowRef   = useRef<HTMLDivElement>(null);
    const rightShadowRef  = useRef<HTMLDivElement>(null);
 
    const isDragging       = useRef(false);
    const hasMoved         = useRef(false);
    const startClientX     = useRef(0);
    const startClientY     = useRef(0);
    const baseTranslateX   = useRef(0);
    const baseTranslateY   = useRef(0);
    const rafPending       = useRef(false);
    const pendingX         = useRef(0);
    const pendingY         = useRef(0);
    const collisionStateRef = useRef<CollisionState>("none");
    const modifiedAncestorsRef = useRef<Array<{ el: HTMLElement; overflow: string; zIndex: string }>>([]);
 
    const totalLeftPercent  = leftPercent - buffer7mPercent;
    const totalWidthPercent = widthPercent + buffer7mPercent * 2;
    const bufferFraction    = buffer7mPercent / totalWidthPercent;
 
    useEffect(() => {
      if (
        wrapperRef.current && mainBoxRef.current &&
        contentBoxRef.current && leftShadowRef.current && rightShadowRef.current
      ) {
        globalTaskRegistry.set(task.id, {
          wrapperEl:    wrapperRef.current,
          mainEl:       mainBoxRef.current,
          contentEl:    contentBoxRef.current,
          leftShadowEl: leftShadowRef.current,
          rightShadowEl:rightShadowRef.current,
          buffer7mFraction: bufferFraction,
        });
      }
      return () => { globalTaskRegistry.delete(task.id); };
    }, [task.id, bufferFraction]);
 
    const applyTransform = useCallback((x: number, y: number) => {
      if (wrapperRef.current) wrapperRef.current.style.transform = `translate(${x}px,${y}px)`;
    }, []);
 
    const applyCollisionStyle = useCallback((state: CollisionState) => {
      if (collisionStateRef.current === state) return;
      collisionStateRef.current = state;
      const main    = mainBoxRef.current;
      const content = contentBoxRef.current;
      if (!main || !content) return;
      const isSelected = globalSelectedTaskId.current === task.id;
      if (state === "body") {
        content.style.backgroundColor = "#FFCDD2";
        main.style.borderColor = "#D32F2F";
        main.style.borderWidth = "2px";
      } else if (state === "shadow") {
        content.style.backgroundColor = "#FFE0B2";
        main.style.borderColor = "#F57C00";
        main.style.borderWidth = "2px";
      } else {
        content.style.backgroundColor = isSelected ? "#EDE7F6" : "#FFFFFF";
        main.style.borderColor = isSelected ? TODAY_COLOR : "#CCCCCC";
        main.style.borderWidth = isSelected ? "2px" : "1px";
      }
    }, [task.id]);
 
    const detectCollision = useCallback(() => {
      const myEntry = globalTaskRegistry.get(task.id);
      if (!myEntry) return;
      const myWrapperRect = myEntry.wrapperEl.getBoundingClientRect();
      const myMainRect    = myEntry.mainEl.getBoundingClientRect();
 
      const rectsOverlap = (l1:number,r1:number,t1:number,b1:number,l2:number,r2:number,t2:number,b2:number) =>
        !(r1<=l2||l1>=r2||b1<=t2||t1>=b2);
 
      const collisionMap = new Map<string, CollisionState>();
 
      for (const [otherId, otherEntry] of globalTaskRegistry) {
        if (otherId === task.id) continue;
        const otherWrapperRect = otherEntry.wrapperEl.getBoundingClientRect();
        const otherMainRect    = otherEntry.mainEl.getBoundingClientRect();
        const shadowOverlap    = rectsOverlap(
          myWrapperRect.left, myWrapperRect.right, myWrapperRect.top, myWrapperRect.bottom,
          otherWrapperRect.left, otherWrapperRect.right, otherWrapperRect.top, otherWrapperRect.bottom
        );
        if (!shadowOverlap) { collisionMap.set(otherId, "none"); continue; }
        const bodyOverlap = rectsOverlap(
          myMainRect.left, myMainRect.right, myMainRect.top, myMainRect.bottom,
          otherMainRect.left, otherMainRect.right, otherMainRect.top, otherMainRect.bottom
        );
        collisionMap.set(otherId, bodyOverlap ? "body" : "shadow");
      }
 
      for (const [otherId, state] of collisionMap) {
        const otherEntry = globalTaskRegistry.get(otherId);
        if (!otherEntry) continue;
        const isSelected = globalSelectedTaskId.current === otherId;
        if (state === "body") {
          otherEntry.contentEl.style.backgroundColor = "#FFCDD2";
          otherEntry.mainEl.style.borderColor = "#D32F2F";
          otherEntry.mainEl.style.borderWidth = "2px";
        } else if (state === "shadow") {
          otherEntry.contentEl.style.backgroundColor = "#FFE0B2";
          otherEntry.mainEl.style.borderColor = "#F57C00";
          otherEntry.mainEl.style.borderWidth = "2px";
        } else {
          otherEntry.contentEl.style.backgroundColor = isSelected ? "#EDE7F6" : "#FFFFFF";
          otherEntry.mainEl.style.borderColor = isSelected ? TODAY_COLOR : "#CCCCCC";
          otherEntry.mainEl.style.borderWidth = isSelected ? "2px" : "1px";
        }
      }
    }, [task.id]);
 
    const clampX = useCallback((rawX: number) => {
      const cw = containerWidthRef.current?.getBoundingClientRect().width ?? 0;
      if (cw === 0) return rawX;
      const taskLeftPx  = (leftPercent  / 100) * cw;
      const taskWidthPx = (widthPercent / 100) * cw;
      const bufferPx    = (buffer7mPercent / 100) * cw;
      return Math.max(-taskLeftPx + bufferPx, Math.min(rawX, cw - taskLeftPx - taskWidthPx - bufferPx));
    }, [leftPercent, widthPercent, buffer7mPercent, containerWidthRef]);
 
    const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      isDragging.current    = true;
      hasMoved.current      = false;
      startClientX.current  = e.clientX;
      startClientY.current  = e.clientY;
      baseTranslateX.current = translateX.current;
      baseTranslateY.current = translateY.current;
      if (wrapperRef.current) {
        wrapperRef.current.style.zIndex = "9999";
        modifiedAncestorsRef.current = makeAncestorsVisible(wrapperRef.current, globalTimelineScrollRef.current);
      }
    }, []);
 
    const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging.current) return;
      const rawDx = e.clientX - startClientX.current;
      const rawDy = e.clientY - startClientY.current;
      if (!hasMoved.current && Math.abs(rawDx) < 3 && Math.abs(rawDy) < 3) return;
      hasMoved.current = true;
      e.preventDefault();
      pendingX.current = clampX(baseTranslateX.current + rawDx);
      pendingY.current = baseTranslateY.current + rawDy;
      if (!rafPending.current) {
        rafPending.current = true;
        requestAnimationFrame(() => {
          rafPending.current   = false;
          translateX.current   = pendingX.current;
          translateY.current   = pendingY.current;
          applyTransform(pendingX.current, pendingY.current);
          detectCollision();
 
          const rowEl       = dayRowRef.current;
          const containerEl = containerWidthRef.current;
          const scrollEl    = globalTimelineScrollRef.current;
 
          if (rowEl) showRowDragOverlay(rowEl, topPx, heightPx, translateY.current, translateX.current, durationHours, taskStart, ROW_HEIGHT * MAX_ROWS);
 
          if (containerEl && scrollEl) {
            const scrollRect    = scrollEl.getBoundingClientRect();
            const containerRect = containerEl.getBoundingClientRect();
            const colLeftInScroll   = containerRect.left - scrollRect.left + scrollEl.scrollLeft;
            const colWidthPx        = containerRect.width;
            const taskLeftPxInCol   = (leftPercent / 100) * colWidthPx + translateX.current;
            const taskWidthPxInCol  = (widthPercent / 100) * colWidthPx;
            const meterPerPx        = totalMeterRange / colWidthPx;
            const newStart = Math.round(minMeter + taskLeftPxInCol * meterPerPx);
            const newEnd   = Math.round(newStart + task.vesselLength);
            showColumnDragOverlay(groupId, colLeftInScroll + taskLeftPxInCol, taskWidthPxInCol, newStart, newEnd);
          }
        });
      }
    }, [clampX, applyTransform, detectCollision, dayRowRef, containerWidthRef, topPx, heightPx, durationHours, minMeter, totalMeterRange, leftPercent, widthPercent, buffer7mPercent, containerHeightPx, groupId]);
 
    const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging.current) return;
      isDragging.current = false;
      restoreAncestors(modifiedAncestorsRef.current);
      modifiedAncestorsRef.current = [];
      const isSelected = globalSelectedTaskId.current === task.id;
      if (wrapperRef.current) wrapperRef.current.style.zIndex = isSelected ? "20" : "10";
      hideRowDragOverlay(dayRowRef.current);
      hideColumnDragOverlay(groupId);
      for (const [otherId, otherEntry] of globalTaskRegistry) {
        if (otherId === task.id) continue;
        const isOtherSelected = globalSelectedTaskId.current === otherId;
        otherEntry.contentEl.style.backgroundColor = isOtherSelected ? "#EDE7F6" : "#FFFFFF";
        otherEntry.mainEl.style.borderColor = isOtherSelected ? TODAY_COLOR : "#CCCCCC";
        otherEntry.mainEl.style.borderWidth = isOtherSelected ? "2px" : "1px";
      }
      if (hasMoved.current) onDragEnd(task.id, translateX.current, translateY.current);
    }, [onDragEnd, task.id, dayRowRef, groupId]);
 
    const onPointerCancel = useCallback(() => {
      if (!isDragging.current) return;
      isDragging.current = false;
      restoreAncestors(modifiedAncestorsRef.current);
      modifiedAncestorsRef.current = [];
      const isSelected = globalSelectedTaskId.current === task.id;
      if (wrapperRef.current) wrapperRef.current.style.zIndex = isSelected ? "20" : "10";
      hideRowDragOverlay(dayRowRef.current);
      hideColumnDragOverlay(groupId);
    }, [task.id, dayRowRef, groupId]);
 
    const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
 
    const handleClick = useCallback((e: React.MouseEvent) => {
      if (hasMoved.current) { e.stopPropagation(); return; }
      if (clickTimerRef.current) { clearTimeout(clickTimerRef.current); clickTimerRef.current = null; }
      clickTimerRef.current = setTimeout(() => { clickTimerRef.current = null; onTaskClick(e, task); }, 150);
    }, [onTaskClick, task]);
 
    const handleDoubleClick = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      if (clickTimerRef.current) { clearTimeout(clickTimerRef.current); clickTimerRef.current = null; }
      onDoubleClick(task);
    }, [onDoubleClick, task]);
 
    useEffect(() => {
      return () => {
        if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
        if (modifiedAncestorsRef.current.length > 0) { restoreAncestors(modifiedAncestorsRef.current); modifiedAncestorsRef.current = []; }
      };
    }, []);
 
    // ── Derived values untuk render ────────────────────────────────────────
    const statusColor = getStatusColor(task.status);
    const logoSrc     = getCompanyLogo(task);
 
    // Apakah row cukup untuk menampilkan baris ke-N
    const row1 = heightPx >= ROW_HEIGHT;        // selalu true (minimal 1 row)
    const row2 = heightPx >= ROW_HEIGHT * 2;
    const row3 = heightPx >= ROW_HEIGHT * 3;
    const row4 = heightPx >= ROW_HEIGHT * 4;
 
    return (
      <Box
        ref={wrapperRef}
        sx={{
          position: "absolute",
          left: `${totalLeftPercent}%`,
          width: `${totalWidthPercent}%`,
          top: `${topPx}px`,
          height: `${heightPx}px`,
          zIndex: 10,
          willChange: "transform",
          transform: "translate(0px,0px)",
          userSelect: "none",
          overflow: "visible",
        }}
      >
        <Box ref={leftShadowRef}  sx={{ position:"absolute", left:0, width:`${bufferFraction*100}%`, top:0, height:"100%", backgroundColor:"#BDBDBD", borderRadius:"4px 0 0 4px", pointerEvents:"none", opacity:0.7 }}/>
        <Box ref={rightShadowRef} sx={{ position:"absolute", right:0, width:`${bufferFraction*100}%`, top:0, height:"100%", backgroundColor:"#BDBDBD", borderRadius:"0 4px 4px 0", pointerEvents:"none", opacity:0.7 }}/>
 
        <Box
          ref={mainBoxRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
          sx={{
            position: "absolute",
            left: `${bufferFraction*100}%`,
            right: `${bufferFraction*100}%`,
            top: 0, height: "100%", overflow: "hidden",
            cursor: "grab", touchAction: "none",
            boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
            display: "flex", flexDirection: "row",
            "&:hover": { boxShadow: "0 4px 8px rgba(0,0,0,0.2)" },
            "&:active": { cursor: "grabbing" },
          }}
        >
          {/* ── Gang strip (FIXED — tidak terpengaruh displayConfig) ── */}
          <Box sx={{
            width: "16px", minWidth: "16px", height: "100%",
            backgroundColor: statusColor,
            position: "relative", flexShrink: 0,
          }}>
            {task.gangNumbers.map((g, idx) => (
              <Box key={idx} sx={{
                position: "absolute",
                top: `${idx * ROW_HEIGHT}px`,
                left: 0, width: "100%", height: `${ROW_HEIGHT}px`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Typography sx={{ fontSize: "0.65rem", fontWeight: "bold", color: "white", lineHeight: 1 }}>{g}</Typography>
              </Box>
            ))}
          </Box>
 
          {/* ── Company logo (FIXED — tidak terpengaruh displayConfig) ── */}
          <Box sx={{
            position: "absolute",
            top: "3px", right: "3px",
            width: heightPx <= ROW_HEIGHT ? "20px" : "28px",
            height: heightPx <= ROW_HEIGHT ? "20px" : "28px",
            borderRadius: "3px", overflow: "hidden",
            flexShrink: 0,
            border: "1px solid rgba(0,0,0,0.12)",
            boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
            zIndex: 2,
          }}>
            {logoSrc ? (
              <Box
                component="img"
                src={logoSrc}
                alt={task.company ?? task.vesName}
                sx={{ width:"100%", height:"100%", objectFit:"cover", display:"block", pointerEvents:"none", p:"2px", bgcolor:"white" }}
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  const t = e.currentTarget;
                  t.style.display = "none";
                  if (t.parentElement) t.parentElement.style.background = statusColor + "33";
                }}
              />
            ) : (
              <Box sx={{ width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center", bgcolor: statusColor+"22", pointerEvents:"none" }}>
                <Typography sx={{ fontSize:"0.5rem", fontWeight:700, color:statusColor, lineHeight:1, textAlign:"center", userSelect:"none" }}>
                  {(task.companyCode ?? task.vesName.slice(0,3)).toUpperCase()}
                </Typography>
              </Box>
            )}
          </Box>
 
          {/* ── Content area (dikontrol displayConfig) ── */}
          <Box
            ref={contentBoxRef}
            sx={{
              flex: 1,
              display: "flex", flexDirection: "column",
              minWidth: 0, minHeight: 0,
              padding: "4px 6px",
              overflow: "hidden",
              backgroundColor: "#FFFFFF",
              position: "relative",
              gap: "2px",
            }}
          >
            {/* Vessel name */}
            {displayConfig.vesName && (
              <Typography
                variant="caption"
                sx={{
                  fontWeight: "bold",
                  fontSize: heightPx <= ROW_HEIGHT ? "0.68rem" : "0.7rem",
                  lineHeight: 1.2, color: "#000",
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  display: "block",
                  pr: "30px",  // ruang untuk logo
                }}
              >
                {task.vesName}
              </Typography>
            )}
 
            {/* Status badge + service code (row 1+) */}
            {(displayConfig.status || displayConfig.serviceCode || displayConfig.serviceName) && (
              <Box sx={{ display: "flex", gap: "3px", flexWrap: "wrap", alignItems: "center" }}>
                {displayConfig.status && (
                  <Box sx={{ fontSize: "0.52rem", px: "4px", py: "1px", borderRadius: "3px", bgcolor: "#BBDEFB", color: "#1565C0", fontWeight: 600, lineHeight: 1.4, whiteSpace: "nowrap" }}>
                    {task.status}
                  </Box>
                )}
                {displayConfig.serviceCode && task.serviceCode && (
                  <Box sx={{ fontSize: "0.52rem", px: "4px", py: "1px", borderRadius: "3px", bgcolor: "#EDE7F6", color: "#4527A0", fontWeight: 600, lineHeight: 1.4, whiteSpace: "nowrap" }}>
                    {task.serviceCode}
                  </Box>
                )}
                {displayConfig.serviceName && task.serviceName && (
                  <Box sx={{ fontSize: "0.52rem", px: "4px", py: "1px", borderRadius: "3px", bgcolor: "#E8F5E9", color: "#2E7D32", fontWeight: 600, lineHeight: 1.4, whiteSpace: "nowrap" }}>
                    {task.serviceName}
                  </Box>
                )}
                {displayConfig.direction && task.direction && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    Dir: {task.direction}
                  </Typography>
                )}
                {(displayConfig.voyageIn || displayConfig.voyageOut) && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    {displayConfig.voyageIn  && task.voyageIn  && `In: ${task.voyageIn}`}
                    {displayConfig.voyageIn && displayConfig.voyageOut && task.voyageIn && task.voyageOut && "  "}
                    {displayConfig.voyageOut && task.voyageOut && `Out: ${task.voyageOut}`}
                  </Typography>
                )}
                {displayConfig.depth && task.depth != null && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    Depth: {task.depth} m
                  </Typography>
                )}
                {displayConfig.bmphPlanned && task.bmphPlanned != null && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    BMPH Plan: {task.bmphPlanned}
                  </Typography>
                )}
                {displayConfig.cmph && task.cmph != null && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    CMPH: {task.cmph}
                  </Typography>
                )}
                {displayConfig.craneLift && task.craneLift != null && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    Crane lift: {task.craneLift}
                  </Typography>
                )}
              </Box>
            )}
 
            {/* Arrival time (row 2+) */}
            {displayConfig.arrivalTime && row2 && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <Typography sx={{ fontSize: "0.6rem", lineHeight: 1 }}>⚓</Typography>
                <Typography variant="caption" sx={{ fontSize: "0.6rem", color: "#000", lineHeight: 1 }}>
                  {getDayAbbreviation(taskStart)} {taskStart.getHours().toString().padStart(2,"0")}:{taskStart.getMinutes().toString().padStart(2,"0")}
                </Typography>
              </Box>
            )}
 
            {/* Departure time (row 3+) */}
            {displayConfig.departureTime && row3 && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <Typography sx={{ fontSize: "0.6rem", lineHeight: 1 }}>⚓</Typography>
                <Typography variant="caption" sx={{ fontSize: "0.6rem", color: "#000", lineHeight: 1 }}>
                  {getDayAbbreviation(taskEnd)} {taskEnd.getHours().toString().padStart(2,"0")}:{taskEnd.getMinutes().toString().padStart(2,"0")}
                </Typography>
              </Box>
            )}
 
            {/* Port code (row 3+) */}
            {displayConfig.portCode && row3 && task.portCode && (
              <Typography variant="caption" sx={{ fontSize: "0.6rem", color: "#888", lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "block" }}>
                {task.portCode}
              </Typography>
            )}
 
            {/* Moves & extra (row 4) */}
            {row4 && (
              <>
                {(displayConfig.moves || displayConfig.movesPlanned) && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    {displayConfig.moves && task.moves != null && `${task.moves}`}
                    {displayConfig.moves && displayConfig.movesPlanned && task.movesPlanned != null && " / "}
                    {displayConfig.movesPlanned && task.movesPlanned != null && `${task.movesPlanned}`}
                    {(displayConfig.moves || displayConfig.movesPlanned) && " moves"}
                  </Typography>
                )}
                {displayConfig.draft && (task.arrivalDraft != null || task.departureDraft != null) && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    {task.arrivalDraft ?? "—"} / {task.departureDraft ?? "—"} m
                  </Typography>
                )}
                {displayConfig.bmph && task.bmph != null && (
                  <Typography variant="caption" sx={{ fontSize: "0.58rem", color: "#555", lineHeight: 1.2, display: "block" }}>
                    BMPH {task.bmph}
                  </Typography>
                )}
              </>
            )}
          </Box>
        </Box>
      </Box>
    );
  }
);
DraggableTask.displayName = "DraggableTask";

// ─── calcGangBPerRow ──────────────────────────────────────────────────────────
function calcGangBPerRow(tasks: TimelineItem[]): number[] {
  const totals = new Array<number>(MAX_ROWS).fill(0);
  for (const task of tasks) {
    const taskStart = new Date(task.reqStartTs);
    const startHour = taskStart.getHours() + taskStart.getMinutes() / 60;
    const startRow = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
    for (let offset = 0; offset < task.gangNumbers.length; offset++) {
      const row = startRow + offset;
      if (row < MAX_ROWS) totals[row] += task.gangNumbers[offset];
    }
  }
  return totals;
}

// ─── UAColumn ─────────────────────────────────────────────────────────────────
const UAColumn = React.memo(({
  uaTasks,
  getStatusColor,
  getDayAbbreviation,
  onTaskClick,
}: {
  uaTasks: TimelineItem[];
  getStatusColor: (s: string) => string;
  getDayAbbreviation: (d: Date) => string;
  onTaskClick: (e: React.MouseEvent, task: TimelineItem) => void;
}) => {
  const layoutTasks = useMemo(() => uaTasks.map((task) => {
    const taskStart = new Date(task.reqStartTs);
    const startHour = taskStart.getHours() + taskStart.getMinutes() / 60;
    const startRow = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
    const topPx = startRow * ROW_HEIGHT;
    const maxRows = MAX_ROWS - startRow;
    const clampedGangCount = Math.min(task.gangNumbers.length, maxRows);
    const heightPx = clampedGangCount * ROW_HEIGHT;
    return { task, topPx, heightPx };
  }), [uaTasks]);

  return (
    <Box sx={{
      width: `${UA_COL_WIDTH}px`,
      minWidth: `${UA_COL_WIDTH}px`,
      flexShrink: 0,
      borderRight: "2px solid #aaaaaa",
      position: "relative",
      height: `${ROW_HEIGHT * MAX_ROWS}px`,
      boxSizing: "border-box",
      bgcolor: "transparent",
      transition: "background-color 0.3s",
      // ── FIX: visible agar task UA tidak terpotong ─────────────────────────
      overflow: "visible",
    }}>
      {Array.from({ length: MAX_ROWS }, (_, i) => (
        <Box key={i} sx={{
          height: `${ROW_HEIGHT}px`,
          boxSizing: "border-box",
          borderBottom: i < MAX_ROWS - 1 ? "2px dashed #ddd" : "none",
          backgroundColor: i % 2 === 0 ? "#fafafa" : "white",
        }} />
      ))}
      {layoutTasks.map(({ task, topPx, heightPx }) => (
        <UnallocatedTask
          key={task.id}
          task={task}
          topPx={topPx}
          heightPx={heightPx}
          getStatusColor={getStatusColor}
          getDayAbbreviation={() => ""}
          onTaskClick={onTaskClick}
        />
      ))}
    </Box>
  );
});
UAColumn.displayName = "UAColumn";

// ─── DayRow ───────────────────────────────────────────────────────────────────
interface DayRowProps {
  date: Date;
  dayIndex: number;
  totalDays: number;
  groups: TimelineGroup[];
  selectedGroup: string | null;
  tasks: TimelineItem[];
  unallocatedTasks: TimelineItem[];
  getStatusColor: (s: string) => string;
  getDayAbbreviation: (d: Date) => string;
  formatDayDate: (d: Date) => string;
  isToday: (d: Date) => boolean;
  getGangAValue: (i: number) => string;
  getU4Value: (i: number) => string | null;
  getN4Value: (i: number) => string | null;
  handleTaskClick: (e: React.MouseEvent, task: TimelineItem) => void;
  handleDragEnd: (id: string, dx: number, dy: number) => void;
  onTaskDoubleClick: (task: TimelineItem) => void;
  displayConfig: TaskDisplayConfig;
}

const DayRow = React.memo(
  ({
    date, dayIndex, totalDays, groups, selectedGroup, tasks, unallocatedTasks,
    getStatusColor, getDayAbbreviation, formatDayDate, isToday,
    getGangAValue, getU4Value, getN4Value,
    handleTaskClick, handleDragEnd, onTaskDoubleClick, displayConfig,
  }: DayRowProps) => {
    const isTodayDate = isToday(date);
    const dayLabel = formatDayDate(date);

    const visibleGroups = useMemo(
      () => groups.filter((g) => selectedGroup === null || g.id === selectedGroup),
      [groups, selectedGroup]
    );

    const groupElRefs = useRef<Map<string, HTMLDivElement>>(new Map());
    const setGroupRef = useCallback(
      (id: string) => (el: HTMLDivElement | null) => {
        if (el) groupElRefs.current.set(id, el);
        else groupElRefs.current.delete(id);
      }, []
    );

    const dayRowRef = useRef<HTMLDivElement>(null);
    const gangBPerRow = useMemo(() => calcGangBPerRow(tasks), [tasks]);

    const getContainerRef = useCallback(
      (groupId: string): React.RefObject<HTMLDivElement> => ({
        get current() { return groupElRefs.current.get(groupId) ?? null; },
      } as React.RefObject<HTMLDivElement>),
      []
    );

    return (
      <Box ref={dayRowRef} sx={{
        display: "flex",
        height: `${ROW_HEIGHT * MAX_ROWS}px`,
        minHeight: `${ROW_HEIGHT * MAX_ROWS}px`,
        boxSizing: "border-box",
        borderBottom: dayIndex < totalDays - 1 ? "2px solid #777777" : "1px solid #f0f0f0",
        backgroundColor: isTodayDate ? TODAY_BG : "transparent",
        position: "relative",
        // ── FIX UTAMA: overflow visible agar task tidak terpotong antar hari ─
        overflow: "visible",
        // Perlu isolation agar z-index stacking tidak bocor ke row lain
        // KECUALI saat drag (dihandle dinamis di DraggableTask)
        "&::before": isTodayDate ? {
          content: '""', position: "absolute", left: 0, top: 0, bottom: 0,
          width: "4px",
          backgroundColor: TODAY_COLOR,
          zIndex: 1,
        } : {},
      }}>
        {/* Date label */}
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
          // ── FIX: jangan clip date label ──────────────────────────────────
          overflow: "visible",
          flexShrink: 0,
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

        {/* Gang labels */}
        <Box sx={{
          width: "80px",
          flexShrink: 0,
          borderRight: "2px solid #aaaaaa",
          position: "relative",
          boxSizing: "border-box",
          // ── FIX: visible ─────────────────────────────────────────────────
          overflow: "visible",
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
            position: "relative",
            height: `${ROW_HEIGHT * MAX_ROWS}px`,
            boxSizing: "border-box",
          }}>
            <Box sx={{ position: "absolute", left: 0, width: "50%", height: "100%" }}>
              {Array.from({ length: 3 }, (_, i) => (
                <Box key={i} sx={{
                  height: `${(ROW_HEIGHT * MAX_ROWS) / 3}px`,
                  boxSizing: "border-box",
                  backgroundColor: "#e0e0e0",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.7rem" }}>{getGangAValue(i)}</Typography>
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
                    <Typography variant="caption" sx={{ fontWeight: "bold", color: val === 0 ? "#ccc" : "#555", fontSize: "0.6rem" }}>{val}</Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>

        {/* Berth columns */}
        <Box sx={{
          flex: 1,
          display: "flex",
          borderRight: "2px solid #aaaaaa",
          overflow: "visible",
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
          {visibleGroups.map((group) => {
            const dayTasks = tasks.filter((t) => t.kdTo === group.id);
            const meterMarkings = group.meterMarkings;
            const minMeter = meterMarkings[0];
            const maxMeter = meterMarkings[meterMarkings.length - 1];
            const totalMeterRange = maxMeter - minMeter;
            const buffer7mPercent = (7 / totalMeterRange) * 100;

            const layoutTasks = dayTasks.map((task) => {
              const taskStart = new Date(task.reqStartTs);
              const startHour = taskStart.getHours() + taskStart.getMinutes() / 60;
              const startRow = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
              const topPx = startRow * ROW_HEIGHT;
              const maxRows = MAX_ROWS - startRow;
              const clampedGangCount = Math.min(task.gangNumbers.length, maxRows);
              const heightPx = clampedGangCount * ROW_HEIGHT;
              const actualStart = ((task.startMeter - minMeter) / totalMeterRange) * 100;
              const actualWidth = (task.vesselLength / totalMeterRange) * 100;
              let adjLeft = actualStart;
              if (adjLeft - buffer7mPercent < 0) adjLeft = buffer7mPercent;
              if (adjLeft + actualWidth + buffer7mPercent > 100) adjLeft = 100 - actualWidth - buffer7mPercent;
              adjLeft = Math.max(buffer7mPercent, Math.min(adjLeft, 100 - actualWidth - buffer7mPercent));

              return {
                task: { ...task, gangNumbers: task.gangNumbers.slice(0, clampedGangCount) },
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
                  // ── FIX: visible agar task bisa keluar batas kolom berth ──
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
                  <DraggableTask
                    key={task.id}
                    task={task}
                    leftPercent={leftPercent}
                    widthPercent={widthPercent}
                    topPx={topPx}
                    heightPx={heightPx}
                    buffer7mPercent={buffer7mPercent}
                    containerWidthRef={getContainerRef(group.id)}
                    dayRowRef={dayRowRef}
                    groupId={group.id}
                    minMeter={minMeter}
                    totalMeterRange={totalMeterRange}
                    containerHeightPx={ROW_HEIGHT * MAX_ROWS}
                    getStatusColor={getStatusColor}
                    getDayAbbreviation={getDayAbbreviation}
                    onTaskClick={handleTaskClick}
                    onDragEnd={handleDragEnd}
                    onDoubleClick={onTaskDoubleClick}
                    displayConfig={displayConfig}
                  />
                ))}
              </Box>
            );
          })}
        </Box>

        {/* UA Column */}
        <Box sx={{
          flexShrink: 0,
          boxSizing: "border-box",
          position: "relative",
          // ── FIX: visible ─────────────────────────────────────────────────
          overflow: "visible",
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
          <UAColumn
            uaTasks={unallocatedTasks}
            getStatusColor={getStatusColor}
            getDayAbbreviation={getDayAbbreviation}
            onTaskClick={handleTaskClick}
          />
        </Box>

        {/* N4 column */}
        <Box sx={{
          width: "35px",
          flexShrink: 0,
          borderRight: "2px solid #aaaaaa",
          boxSizing: "border-box",
          position: "relative",
          // ── FIX: visible ─────────────────────────────────────────────────
          overflow: "visible",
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
    prev.unallocatedTasks === next.unallocatedTasks &&
    prev.groups === next.groups &&
    prev.selectedGroup === next.selectedGroup &&
    prev.date.getTime() === next.date.getTime() &&
    prev.displayConfig === next.displayConfig
);
DayRow.displayName = "DayRow";

// ─── HeaderBerthBox ───────────────────────────────────────────────────────────
const HeaderBerthBox = React.memo(({ group }: { group: TimelineGroup }) => {
  const { t } = useTranslation("common");
  const containerRef = useRef<HTMLDivElement>(null);
  const startLabelRef = useRef<HTMLDivElement>(null);
  const endLabelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const containerEl = containerRef.current;
    const startEl = startLabelRef.current;
    const endEl = endLabelRef.current;
    if (containerEl && startEl && endEl) {
      globalFooterMeterRegistry.set(group.id, { startEl, endEl, containerEl });
    }
    return () => { globalFooterMeterRegistry.delete(group.id); };
  }, [group.id]);

  return (
    <Box
      ref={containerRef}
      sx={{
        flex: 1, borderRight: "1px solid #ddd", p: 0.5,
        display: "flex", flexDirection: "column",
        justifyContent: "space-between", alignItems: "center",
        "&:last-child": { borderRight: "none" },
        position: "relative",
        transition: "background-color 0.15s, border-top 0.15s",
      }}
    >
      <div ref={startLabelRef as React.RefObject<HTMLDivElement>} style={{ display: "none", position: "absolute", top: 0, left: 0, transform: "translateY(-100%)", fontSize: "0.6rem", fontWeight: "bold", color: "#1565C0", backgroundColor: "white", borderRadius: "3px 3px 0 0", padding: "1px 4px", whiteSpace: "nowrap", lineHeight: 1.6, border: "1.5px solid #1976D2", borderBottom: "none", zIndex: 30, fontFamily: "inherit" }} />
      <div ref={endLabelRef as React.RefObject<HTMLDivElement>} style={{ display: "none", position: "absolute", top: 0, right: 0, transform: "translateY(-100%)", fontSize: "0.6rem", fontWeight: "bold", color: "#1565C0", backgroundColor: "white", borderRadius: "3px 3px 0 0", padding: "1px 4px", whiteSpace: "nowrap", lineHeight: 1.6, border: "1.5px solid #1976D2", borderBottom: "none", zIndex: 30, fontFamily: "inherit" }} />

      <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.7rem", mb: 0.5 }}>{t(group.title)}</Typography>
      <Box sx={{ position: "relative", width: "100%", flex: 1, overflow: "hidden" }}>
        {(group.meterMarkings || []).map((meter, idx) => {
          const minMeter = group.meterMarkings[0];
          const maxMeter = group.meterMarkings[group.meterMarkings.length - 1];
          const totalRange = maxMeter - minMeter;
          const leftPct = ((meter - minMeter) / totalRange) * 100;
          const isFirst = idx === 0;
          const isLast  = idx === group.meterMarkings.length - 1;
          const transform = isFirst ? "translateY(-50%)" : isLast ? "translate(-100%, -50%)" : "translate(-50%, -50%)";
          return (
            <Box key={idx} sx={{ position: "absolute", left: `${leftPct}%`, top: "50%", transform, display: "flex", flexDirection: "column", alignItems: isFirst ? "flex-start" : isLast ? "flex-end" : "center", gap: 0.3 }}>
              <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.65rem", color: "text.secondary", whiteSpace: "nowrap" }}>{meter}</Typography>
              <Box sx={{ width: "4px", height: "4px", backgroundColor: "text.secondary", borderRadius: "50%" }} />
            </Box>
          );
        })}
      </Box>
    </Box>
  );
});
HeaderBerthBox.displayName = "HeaderBerthBox";

// ─── Main ─────────────────────────────────────────────────────────────────────
const GraphManageBerthTop: React.FC<GraphManageBerthProps> = ({ viewMode, displayConfig: externalConfig }) => {
  const { t } = useTranslation("common");
  const [tasks, setTasks] = useState<TimelineItem[]>([]);
  const [unallocatedTasks, setUnallocatedTasks] = useState<TimelineItem[]>([]);
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [selectedGroup] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState(-1);
  const [scrollTop, setScrollTop] = useState(0);
  const [detailPopupOpen, setDetailPopupOpen] = useState(false);
  const [detailPopupTask, setDetailPopupTask] = useState<TimelineItem | null>(null);
  const [suggestionOpen, setSuggestionOpen] = useState(false);

  const displayConfig = externalConfig ?? DEFAULT_TASK_DISPLAY_CONFIG;

  const nowLineRef = useRef<HTMLDivElement>(null);
  const nowTimeLabelRef = useRef<HTMLSpanElement>(null);
  const nowRafRef = useRef<number | null>(null);

  const calcNowLineTop = useCallback((): number => {
    if (dateRange.length === 0) return -1;
    const now = new Date();
    const idx = dateRange.findIndex((d) => d.toDateString() === now.toDateString());
    if (idx === -1) return -1;
    const hourFrac =
      (now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600) /
      (MAX_ROWS * HOURS_PER_ROW);
    return idx * ROW_HEIGHT_TOTAL + hourFrac * ROW_HEIGHT_TOTAL;
  }, [dateRange]);

  useEffect(() => {
    if (dateRange.length === 0) return;

    const updateNowLine = () => {
      const topPx = calcNowLineTop();
      const el = nowLineRef.current;
      const labelEl = nowTimeLabelRef.current;
      const scrollEl = timelineRef.current;
      if (!el || !scrollEl) return;
      if (topPx < 0) { el.style.display = "none"; return; }

      const now = new Date();
      const timeLabel = `${now.getHours().toString().padStart(2, "0")}:${now
        .getMinutes()
        .toString()
        .padStart(2, "0")}`;
      if (labelEl) labelEl.textContent = timeLabel;

      el.style.display = "block";
      el.style.top = `${topPx - scrollEl.scrollTop}px`;
    };

    updateNowLine();
    const interval = setInterval(updateNowLine, 60_000);
    const scrollEl = timelineRef.current;
    const onScroll = () => {
      if (nowRafRef.current) return;
      nowRafRef.current = requestAnimationFrame(() => {
        nowRafRef.current = null;
        updateNowLine();
      });
    };
    scrollEl?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearInterval(interval);
      scrollEl?.removeEventListener("scroll", onScroll);
    };
  }, [dateRange, calcNowLineTop]);

  const arrivingCount = useMemo(
    () => tasks.filter((t) => t.status === "Arriving").length,
    [tasks]
  );

  const handleTaskDoubleClick = useCallback((task: TimelineItem) => {
    setDetailPopupTask(task);
    setDetailPopupOpen(true);
  }, []);

  const handleDetailPopupClose = useCallback(() => {
    setDetailPopupOpen(false);
  }, []);

  const popupRef = useRef<PopupContainerRef>(null);
  const prevSelectedIdRef = useRef<string | null>(null);
  const popupOpenRef = useRef(false);
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    globalTimelineScrollRef.current = timelineRef.current;
  });

  const dockMeterData: { [key: string]: number[] } = {
    "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
    "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
    "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
    "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
  };

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const t of tasks) {
      const key = new Date(t.reqStartTs).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return map;
  }, [tasks]);

  const uaTasksByDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>();
    for (const t of unallocatedTasks) {
      const key = new Date(t.reqStartTs).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return map;
  }, [unallocatedTasks]);

  const clearSelectedDOM = useCallback(() => {
    if (prevSelectedIdRef.current) {
      const entry = globalTaskRegistry.get(prevSelectedIdRef.current);
      if (entry) {
        entry.contentEl.style.backgroundColor = "#FFFFFF";
        entry.mainEl.style.border = "1px solid #CCCCCC";
        entry.mainEl.style.boxShadow = "0 1px 2px rgba(0,0,0,0.1)";
        entry.wrapperEl.style.zIndex = "10";
      }
      prevSelectedIdRef.current = null;
      globalSelectedTaskId.current = null;
    }
  }, []);

  const handleTaskClick = useCallback((event: React.MouseEvent, task: TimelineItem) => {
    event.stopPropagation();
    const isSameTask = prevSelectedIdRef.current === task.id && popupOpenRef.current;
    clearSelectedDOM();
    if (isSameTask) {
      popupOpenRef.current = false;
      popupRef.current?.close();
    } else {
      const entry = globalTaskRegistry.get(task.id);
      if (entry) {
        entry.contentEl.style.backgroundColor = "#EDE7F6";
        entry.mainEl.style.border = `2px solid ${TODAY_COLOR}`;
        entry.mainEl.style.boxShadow = `0 4px 12px ${TODAY_COLOR}4D`;
        entry.wrapperEl.style.zIndex = "20";
      }
      prevSelectedIdRef.current = task.id;
      globalSelectedTaskId.current = task.id;
      popupOpenRef.current = true;
      popupRef.current?.open(task);
    }
  }, [clearSelectedDOM]);

  const handleAddStopRef = useRef<(task: TimelineItem) => void>(() => {});
  const handleAllocateRef = useRef<(task: TimelineItem) => void>(() => {});
  const handleCancelStopRef = useRef<(task: TimelineItem) => void>(() => {});

  useEffect(() => {
    handleAddStopRef.current = (task: TimelineItem) => {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setUnallocatedTasks((prev) => {
        if (prev.some((t) => t.id === task.id)) return prev;
        return [...prev, { ...task, kdTo: "UA", _originalKdTo: task.kdTo } as any];
      });
      clearSelectedDOM();
      popupOpenRef.current = false;
    };
    handleAllocateRef.current = (task: TimelineItem) => {
      const originalKdTo = (task as any)._originalKdTo ?? task.portCode;
      setUnallocatedTasks((prev) => prev.filter((t) => t.id !== task.id));
      setTasks((prev) => {
        if (prev.some((t) => t.id === task.id)) return prev;
        return [...prev, { ...task, kdTo: originalKdTo }];
      });
      clearSelectedDOM();
      popupOpenRef.current = false;
    };
    handleCancelStopRef.current = (task: TimelineItem) => {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setUnallocatedTasks((prev) => prev.filter((t) => t.id !== task.id));
      clearSelectedDOM();
      popupOpenRef.current = false;
    };
  });

  const stableAddStop = useCallback((task: TimelineItem) => handleAddStopRef.current(task), []);
  const stableAllocate = useCallback((task: TimelineItem) => handleAllocateRef.current(task), []);
  const stableCancelStop = useCallback((task: TimelineItem) => handleCancelStopRef.current(task), []);

  const handleOutsideClick = useCallback(() => {
    if (!popupOpenRef.current) return;
    clearSelectedDOM();
    popupOpenRef.current = false;
    popupRef.current?.close();
  }, [clearSelectedDOM]);

  const handleDragEnd = useCallback((id: string, dx: number, dy: number) => {
    console.log(`Task ${id} final position: dx=${dx.toFixed(1)} dy=${dy.toFixed(1)}`);
  }, []);

  const formatDayDate = useCallback((date: Date) => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }, []);

  const isToday = useCallback((date: Date) => date.toDateString() === new Date().toDateString(), []);
  const getDayAbbreviation = useCallback((date: Date) => ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][date.getDay()], []);

  const getStatusColor = useCallback((status: string) => {
    const colors: { [key: string]: string } = {
      // ── 5 status baru ──────────────────────────────
      "Arriving":   "#F59E0B",   // Amber    — kapal mendekat
      "Berthing":   "#1976D2",   // Biru tua — proses sandar
      "Working":    "#2E7D32",   // Hijau    — bongkar muat aktif
      "Staying":    "#7B5EA7",   // Ungu     — idle / menunggu
      "Departing":  "#E65100",   // Orange   — proses lepas

      // ── Legacy fallback (jika data lama masih pakai status lama) ──
      "Not Planned": "#757575",
      "Deployed":    "#8D5524",
      "Planning":    "#F57C00",
      "Planned":     "#1976D2",
      "Realized":    "#388E3C",
    };
    return colors[status] || "#757575";
  }, []);

  const getGangAValue = useCallback((i: number) => ["06", "12", "18"][i] || "", []);
  const getU4Value = useCallback((_: number): string | null => null, []);
  const getN4Value = useCallback((_: number): string | null => null, []);

  const generateDateRange = useCallback(() => {
    const dates: Date[] = [];
    const today = new Date();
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

  const uaCount = unallocatedTasks.length;

  const visibleGroups = useMemo(
    () => groups.filter((g) => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup]
  );

  const visibleStart = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT_TOTAL) - OVERSCAN);
  const visibleEnd = Math.min(
    dateRange.length,
    Math.ceil((scrollTop + window.innerHeight) / ROW_HEIGHT_TOTAL) + OVERSCAN
  );

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  if (isLoading) {
    return <Loading showLoading={true} />;
  }

  return (
    <Box onClick={handleOutsideClick} sx={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* ── Compact Inline Strip ── */}
      <Box sx={{
        display: "flex",
        alignItems: "center",
        height: "36px",
        mb: 1,
        border: "1px solid",
        borderColor: "divider",
        borderRadius: "8px",
        overflow: "hidden",
        backgroundColor: "background.paper",
        flexShrink: 0,
      }}>
        {/* Legend dots */}
        <Box sx={{
          display: "flex", alignItems: "center", gap: "6px",
          px: "12px", height: "100%",
          borderRight: "0.5px solid", borderColor: "divider",
          flexShrink: 0,
        }}>
          {[
            { color: "#F59E0B", label: "Arriving" },
            { color: "#1976D2", label: "Berthing" },
            { color: "#2E7D32", label: "Working" },
            { color: "#7B5EA7", label: "Staying" },
            { color: "#E65100", label: "Departing" },
          ].map(({ color, label }) => (
            <Box key={label} sx={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color, flexShrink: 0 }} />
              <Typography sx={{ fontSize: "0.68rem", color: "text.secondary", lineHeight: 1 }}>
                {t(label)}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Status chips */}
        <Box sx={{
          display: "flex", alignItems: "center", gap: "6px",
          px: "12px", height: "100%",
          borderRight: "0.5px solid", borderColor: "divider",
          flexShrink: 0,
        }}>
          {[
            {
              label: "{{count}} Arriving",
              count: tasks.filter(t => t.status === "Arriving").length,
              bg: "#FEF3C7", color: "#92400E",
            },
            {
              label: "{{count}} Working",
              count: tasks.filter(t => t.status === "Working").length,
              bg: "#DBEAFE", color: "#1E3A8A",
            },
            {
              label: "{{count}} Departing",
              count: tasks.filter(t => t.status === "Departing").length,
              bg: "#FEE2E2", color: "#7F1D1D",
            },
          ].map(({ label, count, bg, color }) => (
            <Box key={label} sx={{
              fontSize: "0.68rem", fontWeight: 600,
              px: "8px", py: "2px",
              borderRadius: "20px",
              bgcolor: bg, color,
              lineHeight: 1.5,
              whiteSpace: "nowrap",
            }}>
              {t(label, { count })}
            </Box>
          ))}
        </Box>

        {/* Berth Suggest button */}
        <Box
          onClick={() => setSuggestionOpen(true)}
          sx={{
            marginLeft: "auto",
            height: "100%",
            px: "16px",
            display: "flex", alignItems: "center", gap: "7px",
            background: "#6C3FC5",
            cursor: "pointer",
            borderRadius: "0 7px 7px 0",
            flexShrink: 0,
            "&:hover": { background: "#5a34a3" },
          }}
        >
          <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#FCD34D", flexShrink: 0 }} />
          <Typography sx={{ fontSize: "0.72rem", fontWeight: 600, color: "white", lineHeight: 1 }}>
            {t("Berth Suggest")}
          </Typography>
          {arrivingCount > 0 && (
            <Box sx={{
              fontSize: "0.65rem", fontWeight: 700,
              px: "6px", py: "1px",
              borderRadius: "10px",
              bgcolor: "rgba(255,255,255,0.22)",
              color: "white",
              lineHeight: 1.5,
            }}>
              {arrivingCount}
            </Box>
          )}
        </Box>
      </Box>
      
      <Paper sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden", maxHeight: "calc(100vh - 160px)" }}>
        {/* Header */}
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
          <Box sx={{ width: '30px', flexShrink: 0, boxSizing: "border-box" }} />

          {/* Header — Gang header */}
          <Box sx={{
            width: "80px",
            flexShrink: 0,
            borderRight: "2px solid #aaaaaa",
            borderLeft: "2px solid #aaaaaa",
            display: "flex", flexDirection: "column",
            boxSizing: "border-box",
          }}>
            <Box sx={{ borderBottom: "2px solid #aaaaaa", p: 1, flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>{t("Gangs")}</Box>
            <Box sx={{ display: "flex", flex: 1 }}>
              <Box sx={{ flex: 1, p: 0.5, borderRight: "2px solid #aaaaaa", display: "flex", alignItems: "center", justifyContent: "center" }}>{t("Hrs")}</Box>
              <Box sx={{ flex: 1, p: 0.5, display: "flex", alignItems: "center", justifyContent: "center" }}>{t("B")}</Box>
            </Box>
          </Box>

          {/* Header — Berth meter labels */}
          <Box sx={{ flex: 1, display: "flex", borderRight: "2px solid #aaaaaa" }}>
            {visibleGroups.map((group) => (
              <HeaderBerthBox key={group.id} group={group} />
            ))}
          </Box>

          {/* Header — UA */}
          <Box sx={{
            width: `${UA_COL_WIDTH}px`,
            minWidth: `${UA_COL_WIDTH}px`,
            flexShrink: 0,
            borderRight: "2px solid #aaaaaa",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            bgcolor: "#f5f5f5",
            boxSizing: "border-box",
            transition: "background-color 0.3s",
          }}>
            <Typography sx={{ fontSize: "0.8rem", fontWeight: 700 }}>UA</Typography>
            <Typography sx={{ fontSize: "0.65rem", fontWeight: 600 }}>{uaCount}</Typography>
          </Box>

          {/* Header — N4 */}
          <Box sx={{
            width: "35px",
            flexShrink: 0,
            borderRight: "2px solid #aaaaaa",
            p: 1,
            display: "flex", alignItems: "center", justifyContent: "center",
            boxSizing: "border-box",
          }}>N4</Box>

          {/* Header — Scroll spacer */}
          <Box sx={{ flexShrink: 0, boxSizing: "border-box" }} />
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

          {/* ── Now line ── */}
          <Box
            ref={nowLineRef}
            sx={{
              position: "sticky",
              left: 0,
              right: 0,
              height: "0px",
              zIndex: 55,
              pointerEvents: "none",
              display: "none",
            }}
          >
            {/* Garis putus-putus */}
            <Box sx={{
              position: "absolute",
              left: "112px",
              right: "0px",
              top: "-1px",
              height: "2px",
              backgroundImage: "repeating-linear-gradient(to right, #E53935 0px, #E53935 8px, transparent 8px, transparent 16px)",
              backgroundSize: "16px 2px",
              zIndex: 55,
            }} />
            {/* Label waktu di kanan */}
            <Box
              component="span"
              ref={nowTimeLabelRef}
              sx={{
                position: "absolute",
                right: "4px",
                top: "-11px",
                fontSize: "0.6rem",
                fontWeight: "bold",
                color: "#E53935",
                backgroundColor: "white",
                border: "1px solid #E53935",
                borderRadius: "3px",
                padding: "1px 4px",
                whiteSpace: "nowrap",
                lineHeight: 1.6,
                zIndex: 56,
              }}
            />
          </Box>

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
              unallocatedTasks={uaTasksByDate.get(date.toDateString()) ?? EMPTY_TASKS}
              getStatusColor={getStatusColor}
              getDayAbbreviation={getDayAbbreviation}
              formatDayDate={formatDayDate}
              isToday={isToday}
              getGangAValue={getGangAValue}
              getU4Value={getU4Value}
              getN4Value={getN4Value}
              handleTaskClick={handleTaskClick}
              handleDragEnd={handleDragEnd}
              onTaskDoubleClick={handleTaskDoubleClick}
              displayConfig={displayConfig}
            />
          ))}

          {/* Spacer bawah */}
          <Box sx={{ height: (dateRange.length - visibleEnd) * ROW_HEIGHT_TOTAL }} />
        </Box>
      </Paper>

      <PopupContainer
        ref={popupRef}
        getStatusColor={getStatusColor}
        getDayAbbreviation={getDayAbbreviation}
        onAddStop={stableAddStop}
        onAllocate={stableAllocate}
        onCancelStop={stableCancelStop}
      />

      <DetailGraphPopupPage
        open={detailPopupOpen}
        onClose={handleDetailPopupClose}
        task={detailPopupTask}
        initialTab="berth"
      />
      <BerthSuggestionModal
        open={suggestionOpen}
        onClose={() => setSuggestionOpen(false)}
        groups={groups}
        tasks={tasks}
        onAccept={(vesselId, berthId) => {
          // Opsional: update task kdTo ke berthId yang diterima
          setTasks((prev) =>
            prev.map((t) =>
              t.id === vesselId ? { ...t, kdTo: berthId, status: "Berthing" } : t
            )
          );
        }}
        onReject={(vesselId) => {
          // Opsional: bisa log atau biarkan planner atur manual
          console.log(`Saran ditolak untuk vessel ${vesselId}`);
        }}
      />
    </Box>
  );
};

export default GraphManageBerthTop;