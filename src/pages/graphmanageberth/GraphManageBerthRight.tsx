import { Box, Paper, Typography } from "@mui/material";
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
import BerthSuggestionModal, { BerthSuggestionButton } from "../berthsuggest/BerthSuggest";
import StatusLegend from "../stautuslegend/StatusLegend";
import datadummy from "../../../datadummy.json";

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
  topShadowEl: HTMLDivElement | null;
  bottomShadowEl: HTMLDivElement | null;
}

// ─── Global DOM registries ─────────────────────────────────────────────────────
const globalTaskRegistry = new Map<string, TaskDOMEntry>();
const globalSelectedTaskId = { current: null as string | null };
const EMPTY_TASKS: TimelineItem[] = [];

// ─── Layout constants ─────────────────────────────────────────────────────────
const ROW_HEIGHT = 36;
const HOURS_PER_ROW = 6;
const MAX_ROWS = 4;
const COL_WIDTH = ROW_HEIGHT * MAX_ROWS; // 144px per hari
const OVERSCAN = 3;
const SIDEBAR_WIDTH = 110;

// ─── Warna aktif hari ini ─────────────────────────────────────────────────────
const TODAY_COLOR = "#6C3FC5";
const TODAY_BG = "#EDE7F6";

// ─── Company logo map ─────────────────────────────────────────────────────────
const COMPANY_LOGO_MAP: Record<string, string> = {
  MRT: MeratusLogo.src,
  CTP: CtpLogo.src,
  MSK: MaerskLogo.src,
  SPL: SpillLogo.src,
  TNT: TantoLogo.src,
  TMS: TemasLogo.src,
};

function getCompanyLogo(task: TimelineItem): string | null {
  if (!task.companyCode) return null;
  return COMPANY_LOGO_MAP[task.companyCode.toUpperCase()] ?? null;
}

// ─── Overlay registries ───────────────────────────────────────────────────────
const globalColTimeOverlayRegistry = new Map<string, HTMLDivElement>();
const globalRowMeterOverlayRegistry = new Map<string, HTMLDivElement>();

interface SidebarMeterLabel {
  startEl: HTMLDivElement;
  endEl: HTMLDivElement;
  containerEl: HTMLDivElement;
}
const globalSidebarMeterRegistry = new Map<string, SidebarMeterLabel>();

// ─── Refs untuk scroll ───────────────────────────────────────────────────────
const globalBerthContainerRef = { current: null as HTMLDivElement | null };
const globalTimelineBodyRef = { current: null as HTMLDivElement | null };

// ─── Registry semua elemen yang perlu di-translate saat scroll ────────────────
const globalScrollTrackRegistry = new Map<string, HTMLElement>();

// ─── showColTimeOverlay ───────────────────────────────────────────────────────
function showColTimeOverlay(
  taskId: string,
  leftPx: number,
  widthPx: number,
  startLabel: string,
  endLabel: string
) {
  const tl = globalTimelineBodyRef.current;
  if (!tl) return;

  let el = globalColTimeOverlayRegistry.get(taskId);
  if (!el) {
    el = document.createElement("div");
    el.style.cssText = `
      position:absolute; top:0; pointer-events:none; z-index:25;
      background:rgba(25,118,210,0.13);
      border-left:2px solid rgba(25,118,210,0.6);
      border-right:2px solid rgba(25,118,210,0.6);
      box-sizing:border-box;
    `;
    const sEl = document.createElement("div");
    sEl.dataset.role = "start";
    sEl.style.cssText = `
      position:absolute; top:4px; left:0;
      transform:translateX(-100%);
      font-size:0.65rem; font-weight:bold; color:#1565C0;
      background:white; border-radius:3px 0 0 3px;
      padding:1px 4px; white-space:nowrap; line-height:1.6;
      border:1.5px solid #1976D2; border-right:none;
      box-sizing:border-box;
    `;
    const eEl = document.createElement("div");
    eEl.dataset.role = "end";
    eEl.style.cssText = `
      position:absolute; top:4px; right:0;
      transform:translateX(100%);
      font-size:0.65rem; font-weight:bold; color:#1565C0;
      background:white; border-radius:0 3px 3px 0;
      padding:1px 4px; white-space:nowrap; line-height:1.6;
      border:1.5px solid #1976D2; border-left:none;
      box-sizing:border-box;
    `;
    el.appendChild(sEl);
    el.appendChild(eEl);
    if (getComputedStyle(tl).position === "static") tl.style.position = "relative";
    tl.appendChild(el);
    globalColTimeOverlayRegistry.set(taskId, el);
  }

  el.style.left = `${leftPx}px`;
  el.style.width = `${widthPx}px`;
  el.style.height = `${tl.scrollHeight}px`;
  el.style.display = "block";

  const sEl = el.querySelector('[data-role="start"]') as HTMLDivElement;
  const eEl = el.querySelector('[data-role="end"]') as HTMLDivElement;
  if (sEl) sEl.textContent = startLabel;
  if (eEl) eEl.textContent = endLabel;
}

function hideColTimeOverlay(taskId: string) {
  const el = globalColTimeOverlayRegistry.get(taskId);
  if (el) el.style.display = "none";
}

// ─── showRowMeterOverlay ──────────────────────────────────────────────────────
function showRowMeterOverlay(
  groupId: string,
  topPx: number,
  heightPx: number,
  newStartMeter: number,
  newEndMeter: number
) {
  const bc = globalBerthContainerRef.current;
  if (!bc) return;

  let el = globalRowMeterOverlayRegistry.get(groupId);
  if (!el) {
    el = document.createElement("div");
    el.style.cssText = `
      position:absolute; left:0; right:0;
      pointer-events:none; z-index:24;
      background:rgba(25,118,210,0.15);
      border-top:2px solid rgba(25,118,210,0.7);
      border-bottom:2px solid rgba(25,118,210,0.7);
      box-sizing:border-box;
    `;
    const guideEl = document.createElement("div");
    guideEl.style.cssText = `
      position:absolute; left:0; right:0; top:50%;
      transform:translateY(-50%);
      height:1px; border-top:1.5px dashed rgba(25,118,210,0.4);
      pointer-events:none;
    `;
    el.appendChild(guideEl);
    if (getComputedStyle(bc).position === "static") bc.style.position = "relative";
    bc.appendChild(el);
    globalRowMeterOverlayRegistry.set(groupId, el);
  }

  el.style.top = `${topPx}px`;
  el.style.height = `${heightPx}px`;
  el.style.display = "block";

  const label = globalSidebarMeterRegistry.get(groupId);
  if (label) {
    const { startEl, endEl, containerEl } = label;
    startEl.textContent = `${newStartMeter}m`;
    endEl.textContent = `${newEndMeter}m`;
    startEl.style.display = "block";
    endEl.style.display = "block";
    containerEl.style.backgroundColor = "rgba(25,118,210,0.08)";
    containerEl.style.borderLeft = "2px solid rgba(25,118,210,0.6)";

    const cRect = containerEl.getBoundingClientRect();
    const bcRect = bc.getBoundingClientRect();
    const overlayTopInVP = bcRect.top + topPx;
    const overlayBottomInVP = overlayTopInVP + heightPx;
    const relTop = overlayTopInVP - cRect.top;
    const relBottom = cRect.bottom - overlayBottomInVP;

    startEl.style.top = `${Math.max(0, relTop)}px`;
    startEl.style.bottom = "auto";
    endEl.style.bottom = `${Math.max(0, relBottom)}px`;
    endEl.style.top = "auto";
  }
}

function hideRowMeterOverlay(groupId: string) {
  const el = globalRowMeterOverlayRegistry.get(groupId);
  if (el) el.style.display = "none";

  const label = globalSidebarMeterRegistry.get(groupId);
  if (label) {
    label.startEl.style.display = "none";
    label.endEl.style.display = "none";
    label.containerEl.style.backgroundColor = "";
    label.containerEl.style.borderLeft = "";
  }
}

// ─── calcDateLabel ────────────────────────────────────────────────────────────
function calcDateLabel(
  leftPxInTimeline: number,
  widthPx: number,
  dateRange: Date[]
): { startLabel: string; endLabel: string } {
  const fmt = (date: Date, hourInDay: number): string => {
    const d = new Date(date);
    const h = Math.floor(hourInDay) % 24;
    const m = Math.round((hourInDay % 1) * 60);
    d.setHours(h, m, 0, 0);
    const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
    return `${days[d.getDay()]} ${d.getDate()} ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  };

  const dayStart = Math.floor(leftPxInTimeline / COL_WIDTH);
  const dayEnd = Math.floor((leftPxInTimeline + widthPx - 1) / COL_WIDTH);
  const fracStart = (leftPxInTimeline % COL_WIDTH) / COL_WIDTH;
  const fracEnd = ((leftPxInTimeline + widthPx) % COL_WIDTH) / COL_WIDTH;
  const clamp = (i: number) => Math.max(0, Math.min(i, dateRange.length - 1));

  return {
    startLabel: fmt(dateRange[clamp(dayStart)], fracStart * MAX_ROWS * HOURS_PER_ROW),
    endLabel: fmt(dateRange[clamp(dayEnd)], fracEnd * MAX_ROWS * HOURS_PER_ROW),
  };
}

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
    const handleClose = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setState({ visible: false, task: null });
      },
      []
    );
    const handleAddStop = useCallback(
      (t: TimelineItem) => {
        onAddStop(t);
        setState({ visible: false, task: null });
      },
      [onAddStop]
    );
    const handleAllocate = useCallback(
      (t: TimelineItem) => {
        onAllocate(t);
        setState({ visible: false, task: null });
      },
      [onAllocate]
    );
    const handleCancelStop = useCallback(
      (t: TimelineItem) => {
        onCancelStop(t);
        setState({ visible: false, task: null });
      },
      [onCancelStop]
    );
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

// ─── DraggableTask ─────────────────────────────────────────────────────────────
const DraggableTask = React.memo(
  ({
    task,
    position,
    buffer7mPercent,
    berthContainerRef,
    groupId,
    minMeter,
    totalMeterRange,
    dateRange,
    getStatusColor,
    getDayAbbreviation,
    onTaskClick,
    onDragEnd,
    onDoubleClick,
    groupRowRef,
    scrollLeftRef,
    displayConfig,
  }: {
    task: TimelineItem;
    position: { top: number; height: number; left: number; width: number };
    buffer7mPercent: number;
    berthContainerRef: React.RefObject<HTMLDivElement>;
    groupId: string;
    minMeter: number;
    totalMeterRange: number;
    dateRange: Date[];
    getStatusColor: (s: string) => string;
    getDayAbbreviation: (d: Date) => string;
    onTaskClick: (e: React.MouseEvent, task: TimelineItem) => void;
    onDragEnd: (id: string, dx: number, dy: number) => void;
    onDoubleClick: (task: TimelineItem) => void;
    groupRowRef: HTMLDivElement | null;
    scrollLeftRef: React.RefObject<number>;
    displayConfig: TaskDisplayConfig;
  }) => {
    const taskStart = new Date(task.reqStartTs);
    const taskEnd = new Date(task.reqEndTs);
    const widthPx = position.width;
    const totalTopPct = Math.max(0, position.top - buffer7mPercent);
    const totalHeightPct = position.height + buffer7mPercent * 2;
    const bufferFrac = buffer7mPercent / totalHeightPct;
    const widthSlots = Math.round(widthPx / ROW_HEIGHT);

    const logoSrc = getCompanyLogo(task);
    const statusColor = getStatusColor(task.status);
    const row2 = widthSlots >= 2;
    const row3 = widthSlots >= 3;
    const row4 = widthSlots >= 4;

    const translateX = useRef(0);
    const translateY = useRef(0);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const mainBoxRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const topShadRef = useRef<HTMLDivElement>(null);
    const botShadRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);
    const hasMoved = useRef(false);
    const startCX = useRef(0);
    const startCY = useRef(0);
    const baseTX = useRef(0);
    const baseTY = useRef(0);
    const rafPending = useRef(false);
    const pendingX = useRef(0);
    const pendingY = useRef(0);
    const collState = useRef<CollisionState>("none");
    const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      if (wrapperRef.current && mainBoxRef.current && contentRef.current) {
        globalTaskRegistry.set(task.id, {
          wrapperEl: wrapperRef.current,
          mainEl: mainBoxRef.current,
          contentEl: contentRef.current,
          topShadowEl: topShadRef.current,
          bottomShadowEl: botShadRef.current,
        });
      }
      return () => {
        globalTaskRegistry.delete(task.id);
      };
    }, [task.id]);

    useEffect(() => {
      return () => {
        if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
      };
    }, []);

    const applyTransform = useCallback((x: number, y: number) => {
      if (wrapperRef.current)
        wrapperRef.current.style.transform = `translate(${x}px,${y}px)`;
    }, []);

    const applyCollisionStyle = useCallback(
      (state: CollisionState) => {
        if (collState.current === state) return;
        collState.current = state;
        const main = mainBoxRef.current;
        const content = contentRef.current;
        if (!main || !content) return;
        const isSel = globalSelectedTaskId.current === task.id;
        if (state === "body") {
          content.style.backgroundColor = "#FFCDD2";
          main.style.borderColor = "#D32F2F";
          main.style.borderWidth = "2px";
        } else if (state === "shadow") {
          content.style.backgroundColor = "#FFE0B2";
          main.style.borderColor = "#F57C00";
          main.style.borderWidth = "2px";
        } else {
          content.style.backgroundColor = isSel ? "#EDE7F6" : "#FFFFFF";
          main.style.borderColor = isSel ? TODAY_COLOR : "#CCCCCC";
          main.style.borderWidth = isSel ? "2px" : "1px";
        }
      },
      [task.id]
    );

    const detectCollision = useCallback(() => {
      const my = globalTaskRegistry.get(task.id);
      if (!my) return;
      const myWR = my.wrapperEl.getBoundingClientRect();
      const myMR = my.mainEl.getBoundingClientRect();
      const ov = (
        l1: number, r1: number, t1: number, b1: number,
        l2: number, r2: number, t2: number, b2: number
      ) => !(r1 <= l2 || l1 >= r2 || b1 <= t2 || t1 >= b2);

      const cmap = new Map<string, CollisionState>();
      for (const [oid, oe] of globalTaskRegistry) {
        if (oid === task.id) continue;
        const oWR = oe.wrapperEl.getBoundingClientRect();
        const oMR = oe.mainEl.getBoundingClientRect();
        const shad = ov(myWR.left, myWR.right, myWR.top, myWR.bottom, oWR.left, oWR.right, oWR.top, oWR.bottom);
        if (!shad) { cmap.set(oid, "none"); continue; }
        cmap.set(
          oid,
          ov(myMR.left, myMR.right, myMR.top, myMR.bottom, oMR.left, oMR.right, oMR.top, oMR.bottom)
            ? "body"
            : "shadow"
        );
      }
      for (const [oid, state] of cmap) {
        const oe = globalTaskRegistry.get(oid);
        if (!oe) continue;
        const isSel = globalSelectedTaskId.current === oid;
        if (state === "body") {
          oe.contentEl.style.backgroundColor = "#FFCDD2";
          oe.mainEl.style.borderColor = "#D32F2F";
          oe.mainEl.style.borderWidth = "2px";
        } else if (state === "shadow") {
          oe.contentEl.style.backgroundColor = "#FFE0B2";
          oe.mainEl.style.borderColor = "#F57C00";
          oe.mainEl.style.borderWidth = "2px";
        } else {
          oe.contentEl.style.backgroundColor = isSel ? "#EDE7F6" : "#FFFFFF";
          oe.mainEl.style.borderColor = isSel ? TODAY_COLOR : "#CCCCCC";
          oe.mainEl.style.borderWidth = isSel ? "2px" : "1px";
        }
      }
      let ss: CollisionState = "none";
      for (const [, s] of cmap) {
        if (s === "body") { ss = "body"; break; }
        else if (s === "shadow") ss = "shadow";
      }
      applyCollisionStyle(ss);
    }, [task.id, applyCollisionStyle]);

    const clampX = useCallback(
      (raw: number) => {
        const totalWidth = dateRange.length * COL_WIDTH;
        const minDx = -position.left;
        const maxDx = totalWidth - position.left - widthPx;
        return Math.max(minDx, Math.min(raw, maxDx));
      },
      [position.left, widthPx, dateRange.length]
    );

    const clampY = useCallback(
      (raw: number) => {
        const gr = groupRowRef;
        const wr = wrapperRef.current;
        if (!gr || !wr) return raw;
        const grRect = gr.getBoundingClientRect();
        const wrRect = wr.getBoundingClientRect();
        const currentTopInGR = wrRect.top - grRect.top - translateY.current;
        const minDy = -currentTopInGR;
        const maxDy = grRect.height - currentTopInGR - wrRect.height;
        return Math.max(minDy, Math.min(raw, maxDy));
      },
      [groupRowRef]
    );

    const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      isDragging.current = true;
      hasMoved.current = false;
      startCX.current = e.clientX;
      startCY.current = e.clientY;
      baseTX.current = translateX.current;
      baseTY.current = translateY.current;
      if (wrapperRef.current) wrapperRef.current.style.zIndex = "30";
    }, []);

    const onPointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging.current) return;
        const dx = e.clientX - startCX.current;
        const dy = e.clientY - startCY.current;
        if (!hasMoved.current && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
        hasMoved.current = true;
        e.preventDefault();
        pendingX.current = clampX(baseTX.current + dx);
        pendingY.current = clampY(baseTY.current + dy);
        if (!rafPending.current) {
          rafPending.current = true;
          requestAnimationFrame(() => {
            rafPending.current = false;
            translateX.current = pendingX.current;
            translateY.current = pendingY.current;
            applyTransform(pendingX.current, pendingY.current);
            detectCollision();

            const tb = globalTimelineBodyRef.current;
            const bc = globalBerthContainerRef.current;

            if (tb) {
              const wrapperEl = globalTaskRegistry.get(task.id)?.wrapperEl;
              if (wrapperEl) {
                const tbRect = tb.getBoundingClientRect();
                const wrRect = wrapperEl.getBoundingClientRect();
                const leftInBody = wrRect.left - tbRect.left;
                const { startLabel, endLabel } = calcDateLabel(leftInBody, widthPx, dateRange);
                showColTimeOverlay(task.id, leftInBody, widthPx, startLabel, endLabel);
              }
            }

            if (bc) {
              const wrapperEl = globalTaskRegistry.get(task.id)?.wrapperEl;
              if (wrapperEl) {
                const bcRect = bc.getBoundingClientRect();
                const wrRect = wrapperEl.getBoundingClientRect();
                const topInBC = wrRect.top - bcRect.top;
                const heightPxVal = wrRect.height;
                const numGroups = Math.max(bc.children.length, 1);
                const rowH = bcRect.height / numGroups;
                const rowIndex = Math.max(0, Math.floor(topInBC / rowH));
                const topInRow = topInBC - rowIndex * rowH;
                const meterPerPx = totalMeterRange / rowH;
                const newStart = Math.round(minMeter + topInRow * meterPerPx);
                const newEnd = Math.round(newStart + task.vesselLength);
                showRowMeterOverlay(groupId, topInBC, heightPxVal, newStart, newEnd);
              }
            }
          });
        }
      },
      [clampX, clampY, applyTransform, detectCollision, widthPx, dateRange, groupId, minMeter, totalMeterRange, task.id, task.vesselLength]
    );

    const onPointerUp = useCallback(
      (_e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging.current) return;
        isDragging.current = false;
        const isSel = globalSelectedTaskId.current === task.id;
        if (wrapperRef.current) wrapperRef.current.style.zIndex = isSel ? "20" : "10";

        hideColTimeOverlay(task.id);
        hideRowMeterOverlay(groupId);

        for (const [oid, oe] of globalTaskRegistry) {
          if (oid === task.id) continue;
          const isOS = globalSelectedTaskId.current === oid;
          oe.contentEl.style.backgroundColor = isOS ? "#EDE7F6" : "#FFFFFF";
          oe.mainEl.style.borderColor = isOS ? TODAY_COLOR : "#CCCCCC";
          oe.mainEl.style.borderWidth = isOS ? "2px" : "1px";
        }
        if (hasMoved.current) onDragEnd(task.id, translateX.current, translateY.current);
      },
      [task.id, groupId, onDragEnd]
    );

    const handleClick = useCallback(
      (e: React.MouseEvent) => {
        if (hasMoved.current) { e.stopPropagation(); return; }
        if (clickTimerRef.current) { clearTimeout(clickTimerRef.current); clickTimerRef.current = null; }
        clickTimerRef.current = setTimeout(() => {
          clickTimerRef.current = null;
          onTaskClick(e, task);
        }, 150);
      },
      [onTaskClick, task]
    );

    const handleDoubleClick = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (clickTimerRef.current) { clearTimeout(clickTimerRef.current); clickTimerRef.current = null; }
        onDoubleClick(task);
      },
      [onDoubleClick, task]
    );

    return (
      <Box
        ref={wrapperRef}
        sx={{
          position: "absolute",
          left: `${position.left}px`,
          width: `${widthPx}px`,
          top: `${totalTopPct}%`,
          height: `${totalHeightPct}%`,
          zIndex: 10,
          willChange: "transform",
          transform: "translate(0px,0px)",
          userSelect: "none",
          pointerEvents: "none",
        }}
      >
        {/* Shadow atas */}
        <Box
          ref={topShadRef}
          sx={{
            position: "absolute", top: 0, left: 0, right: 0,
            height: `${bufferFrac * 100}%`,
            backgroundColor: "#BDBDBD",
            borderRadius: "4px 4px 0 0",
            pointerEvents: "none", opacity: 0.7, zIndex: 5,
          }}
        />
        {/* Shadow bawah */}
        <Box
          ref={botShadRef}
          sx={{
            position: "absolute", bottom: 0, left: 0, right: 0,
            height: `${bufferFrac * 100}%`,
            backgroundColor: "#BDBDBD",
            borderRadius: "0 0 4px 4px",
            pointerEvents: "none", opacity: 0.7, zIndex: 5,
          }}
        />

        {/* Main box */}
        <Box
          ref={mainBoxRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
          sx={{
            position: "absolute",
            top: `${bufferFrac * 100}%`,
            bottom: `${bufferFrac * 100}%`,
            left: 0, right: 0,
            border: "1px solid #CCCCCC",
            borderRadius: "2px",
            overflow: "hidden",
            cursor: "grab",
            touchAction: "none",
            boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
            display: "flex",
            flexDirection: "column",
            zIndex: 10,
            pointerEvents: "auto",
            "&:hover": { boxShadow: "0 4px 8px rgba(0,0,0,0.2)" },
            "&:active": { cursor: "grabbing" },
          }}
        >
          {/* ── Gang strip horizontal (fixed) ── */}
          <Box
            sx={{
              height: "16px", minHeight: "16px", width: "100%",
              backgroundColor: statusColor,
              display: "flex", flexDirection: "row",
              position: "relative", flexShrink: 0,
            }}
          >
            {task.gangNumbers.map((g, idx) => (
              <Box
                key={idx}
                sx={{
                  position: "absolute",
                  left: `${idx * ROW_HEIGHT}px`,
                  width: `${ROW_HEIGHT}px`, height: "100%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                <Typography sx={{ fontSize: "0.65rem", fontWeight: "bold", color: "white", lineHeight: 1 }}>
                  {g}
                </Typography>
              </Box>
            ))}
          </Box>

          {/* ── Logo perusahaan pojok kanan bawah (fixed) ── */}
          <Box
            sx={{
              position: "absolute",
              bottom: "3px", right: "3px",
              width: widthSlots <= 1 ? "20px" : "28px",
              height: widthSlots <= 1 ? "20px" : "28px",
              borderRadius: "3px", overflow: "hidden",
              border: "1px solid rgba(0,0,0,0.12)",
              boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
              zIndex: 2,
            }}
          >
            {logoSrc ? (
              <Box
                component="img"
                src={logoSrc}
                alt={task.company ?? task.vesName}
                sx={{
                  width: "100%", height: "100%", objectFit: "cover",
                  display: "block", pointerEvents: "none",
                  p: "2px", bgcolor: "white",
                }}
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  const t = e.currentTarget;
                  t.style.display = "none";
                  if (t.parentElement) t.parentElement.style.background = statusColor + "33";
                }}
              />
            ) : (
              <Box
                sx={{
                  width: "100%", height: "100%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  bgcolor: statusColor + "22", pointerEvents: "none",
                }}
              >
                <Typography sx={{ fontSize: "0.5rem", fontWeight: 700, color: statusColor, lineHeight: 1, textAlign: "center", userSelect: "none" }}>
                  {(task.companyCode ?? task.vesName.slice(0, 3)).toUpperCase()}
                </Typography>
              </Box>
            )}
          </Box>

          {/* ── Content area (dikontrol displayConfig) ── */}
          <Box
            ref={contentRef}
            sx={{
              flex: 1, display: "flex", flexDirection: "column",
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
                  fontSize: widthSlots <= 1 ? "0.68rem" : "0.7rem",
                  lineHeight: 1.2, color: "#000",
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  display: "block",
                  pr: "30px",
                }}
              >
                {task.vesName}
              </Typography>
            )}

            {/* Status badge + service code + service name */}
            {(displayConfig.status || displayConfig.serviceCode || displayConfig.serviceName) && (
              <Box sx={{ display: "flex", gap: "3px", flexWrap: "wrap", alignItems: "center" }}>
                {displayConfig.status && (
                  <Box sx={{
                    fontSize: "0.52rem", px: "4px", py: "1px",
                    borderRadius: "3px", bgcolor: "#BBDEFB",
                    color: "#1565C0", fontWeight: 600, lineHeight: 1.4, whiteSpace: "nowrap",
                  }}>
                    {task.status}
                  </Box>
                )}
                {displayConfig.serviceCode && task.serviceCode && (
                  <Box sx={{
                    fontSize: "0.52rem", px: "4px", py: "1px",
                    borderRadius: "3px", bgcolor: "#EDE7F6",
                    color: "#4527A0", fontWeight: 600, lineHeight: 1.4, whiteSpace: "nowrap",
                  }}>
                    {task.serviceCode}
                  </Box>
                )}
                {displayConfig.serviceName && task.serviceName && (
                  <Box sx={{
                    fontSize: "0.52rem", px: "4px", py: "1px",
                    borderRadius: "3px", bgcolor: "#E8F5E9",
                    color: "#2E7D32", fontWeight: 600, lineHeight: 1.4, whiteSpace: "nowrap",
                  }}>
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
                    {displayConfig.voyageIn && task.voyageIn && `In: ${task.voyageIn}`}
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

            {/* Arrival time (slot 2+) */}
            {displayConfig.arrivalTime && row2 && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <Typography sx={{ fontSize: "0.6rem", lineHeight: 1 }}>⚓</Typography>
                <Typography variant="caption" sx={{ fontSize: "0.6rem", color: "#000", lineHeight: 1 }}>
                  {getDayAbbreviation(taskStart)}{" "}
                  {taskStart.getHours().toString().padStart(2, "0")}:
                  {taskStart.getMinutes().toString().padStart(2, "0")}
                </Typography>
              </Box>
            )}

            {/* Departure time (slot 3+) */}
            {displayConfig.departureTime && row3 && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <Typography sx={{ fontSize: "0.6rem", lineHeight: 1 }}>⚓</Typography>
                <Typography variant="caption" sx={{ fontSize: "0.6rem", color: "#000", lineHeight: 1 }}>
                  {getDayAbbreviation(taskEnd)}{" "}
                  {taskEnd.getHours().toString().padStart(2, "0")}:
                  {taskEnd.getMinutes().toString().padStart(2, "0")}
                </Typography>
              </Box>
            )}

            {/* Port code (slot 3+) */}
            {displayConfig.portCode && row3 && task.portCode && (
              <Typography variant="caption" sx={{
                fontSize: "0.6rem", color: "#888", lineHeight: 1.2,
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "block",
              }}>
                {task.portCode}
              </Typography>
            )}

            {/* Moves & extra (slot 4+) */}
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

// ─── SidebarMeterRow ──────────────────────────────────────────────────────────
const SidebarMeterRow = React.memo(({ group }: { group: TimelineGroup }) => {
  const { t } = useTranslation("common");
  const containerRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = containerRef.current;
    const s = startRef.current;
    const e = endRef.current;
    if (c && s && e) {
      globalSidebarMeterRegistry.set(group.id, { startEl: s, endEl: e, containerEl: c });
    }
    return () => { globalSidebarMeterRegistry.delete(group.id); };
  }, [group.id]);

  return (
    <Box
      ref={containerRef}
      sx={{
        width: "100%", height: "100%",
        display: "flex", flexDirection: "row",
        justifyContent: "space-between",
        position: "relative",
        transition: "background-color 0.15s, border-left 0.15s",
        backgroundColor: "#f5f5f5",
      }}
    >
      <div
        ref={startRef as React.RefObject<HTMLDivElement>}
        style={{
          display: "none", position: "absolute", left: 0, right: 0,
          fontSize: "0.6rem", fontWeight: "bold", color: "#1565C0",
          backgroundColor: "white", borderRadius: "3px 3px 0 0",
          padding: "1px 4px", whiteSpace: "nowrap", lineHeight: 1.6,
          border: "1.5px solid #1976D2", borderBottom: "none",
          zIndex: 30, textAlign: "center", pointerEvents: "none", fontFamily: "inherit",
        }}
      />
      <div
        ref={endRef as React.RefObject<HTMLDivElement>}
        style={{
          display: "none", position: "absolute", left: 0, right: 0,
          fontSize: "0.6rem", fontWeight: "bold", color: "#1565C0",
          backgroundColor: "white", borderRadius: "0 0 3px 3px",
          padding: "1px 4px", whiteSpace: "nowrap", lineHeight: 1.6,
          border: "1.5px solid #1976D2", borderTop: "none",
          zIndex: 30, textAlign: "center", pointerEvents: "none", fontFamily: "inherit",
        }}
      />
      <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "center", px: 1, gap: 4 }}>
        {(group.meterMarkings || []).map((meter, idx) => (
          <Box key={idx} sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
            <Box sx={{ width: "4px", height: "4px", backgroundColor: "text.secondary", borderRadius: "50%" }} />
            <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.65rem", color: "text.secondary", whiteSpace: "nowrap" }}>
              {meter}
            </Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minWidth: "36px", height: "80%", position: "relative", ml: 1 }}>
        <Typography
          variant="caption"
          sx={{
            fontWeight: "bold", fontSize: "0.7rem",
            transform: "rotate(90deg)", whiteSpace: "nowrap",
            position: "absolute", transformOrigin: "center center",
          }}
        >
          {t(group.title)}
        </Typography>
      </Box>
    </Box>
  );
});
SidebarMeterRow.displayName = "SidebarMeterRow";

// ─── calcGangBPerCol ──────────────────────────────────────────────────────────
function calcGangBPerCol(tasks: TimelineItem[]): number[] {
  const totals = new Array<number>(MAX_ROWS).fill(0);
  for (const task of tasks) {
    const startHour =
      new Date(task.reqStartTs).getHours() + new Date(task.reqStartTs).getMinutes() / 60;
    const startSlot = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
    for (let offset = 0; offset < task.gangNumbers.length; offset++) {
      const slot = startSlot + offset;
      if (slot < MAX_ROWS) totals[slot] += task.gangNumbers[offset];
    }
  }
  return totals;
}

// ─── Main Component ───────────────────────────────────────────────────────────
const GraphManageBerthRight: React.FC<GraphManageBerthProps> = ({ viewMode, displayConfig: externalConfig }) => {
  const { t } = useTranslation("common");
  const [tasks, setTasks] = useState<TimelineItem[]>([]);
  const [unallocatedTasks, setUnallocatedTasks] = useState<TimelineItem[]>([]);
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [selectedGroup] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState<Date[]>([]);
  const [todayIndex, setTodayIndex] = useState<number>(-1);
  const [detailPopupOpen, setDetailPopupOpen] = useState(false);
  const [detailPopupTask, setDetailPopupTask] = useState<TimelineItem | null>(null);
  const [suggestionOpen, setSuggestionOpen] = useState(false);

  const displayConfig = externalConfig ?? DEFAULT_TASK_DISPLAY_CONFIG;

  const scrollLeftRef = useRef<number>(0);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });

  const popupRef = useRef<PopupContainerRef>(null);
  const prevSelectedIdRef = useRef<string | null>(null);
  const popupOpenRef = useRef(false);
  const scrollbarRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const berthContainerRef = useRef<HTMLDivElement>(null);
  const timelineBodyRef = useRef<HTMLDivElement>(null);

  const scrollTrackEls = useRef<HTMLElement[]>([]);
  const scrollRafRef = useRef<number | null>(null);
  const stickyDateRef = useRef<HTMLDivElement>(null);
  const stickyGangsRef = useRef<HTMLDivElement>(null);

  const nowLineRef = useRef<HTMLDivElement>(null);
  const nowRafRef = useRef<number | null>(null);
  const nowTimeLabelRef = useRef<HTMLSpanElement>(null);

  const calcNowLineLeft = useCallback((): number => {
    const now = new Date();
    const todayDateStr = now.toDateString();
    const idx = dateRange.findIndex((d) => d.toDateString() === todayDateStr);
    if (idx === -1) return -1;
    const hourFrac = (now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600) / (MAX_ROWS * HOURS_PER_ROW);
    return idx * COL_WIDTH + hourFrac * COL_WIDTH;
  }, [dateRange]);

  useEffect(() => {
    if (dateRange.length === 0) return;

    const updateNowLine = () => {
      const leftPx = calcNowLineLeft();
      const el = nowLineRef.current;
      const timelineBody = timelineBodyRef.current;
      const scrollbar = scrollbarRef.current;
      if (!el || !timelineBody || !scrollbar) return;
      if (leftPx < 0) { el.style.display = "none"; return; }

      const now = new Date();
      const timeLabel = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
      if (nowTimeLabelRef.current) nowTimeLabelRef.current.textContent = timeLabel;

      // Hitung tinggi: dari atas timelineBody sampai atas scrollbar
      const bodyRect = timelineBody.getBoundingClientRect();
      const scrollRect = scrollbar.getBoundingClientRect();
      const lineHeight = scrollRect.top - bodyRect.top;

      el.style.display = "block";
      el.style.left = `${leftPx - scrollLeftRef.current}px`;
      el.style.height = `${lineHeight}px`;
      el.style.bottom = "auto";
    };

    updateNowLine();
    const interval = setInterval(updateNowLine, 60_000);

    // Update posisi saat scroll juga
    const scrollEl = scrollbarRef.current;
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
  }, [dateRange, calcNowLineLeft]);

  // ── Hitung arrivingCount untuk badge BerthSuggestion ──
  const arrivingCount = useMemo(
    () => tasks.filter((t) => t.status === "Arriving").length,
    [tasks]
  );

  // ── Handler double-click buka detail popup ──
  const handleTaskDoubleClick = useCallback((task: TimelineItem) => {
    setDetailPopupTask(task);
    setDetailPopupOpen(true);
  }, []);

  const handleDetailPopupClose = useCallback(() => {
    setDetailPopupOpen(false);
  }, []);

  useEffect(() => {
    const findScrollParent = (el: HTMLElement | null): HTMLElement | Window => {
      if (!el) return window;
      const style = getComputedStyle(el);
      if (/(auto|scroll)/.test(style.overflow + style.overflowY)) return el;
      return findScrollParent(el.parentElement);
    };

    const container = containerRef.current;
    if (!container) return;

    const scrollParent = findScrollParent(container.parentElement);

    let containerOffsetTop = 0;
    const recalcOffset = () => {
      if (scrollParent === window) {
        let el: HTMLElement | null = container;
        let top = 0;
        while (el) { top += el.offsetTop; el = el.offsetParent as HTMLElement | null; }
        containerOffsetTop = top;
      } else {
        containerOffsetTop = container.offsetTop;
      }
    };
    recalcOffset();
    window.addEventListener("resize", recalcOffset, { passive: true });

    const onVerticalScroll = () => {
      const scrollTop =
        scrollParent === window
          ? window.scrollY
          : (scrollParent as HTMLElement).scrollTop;

      const dateEl = stickyDateRef.current;
      const gangsEl = stickyGangsRef.current;
      if (!dateEl || !gangsEl) return;

      const relScroll = Math.max(0, scrollTop - containerOffsetTop);
      dateEl.style.transform = `translateY(${relScroll}px)`;
      gangsEl.style.transform = `translateY(${relScroll}px)`;
      gangsEl.style.boxShadow = relScroll > 0 ? "0 2px 8px rgba(0,0,0,0.12)" : "";
    };

    scrollParent.addEventListener("scroll", onVerticalScroll, { passive: true });
    return () => {
      scrollParent.removeEventListener("scroll", onVerticalScroll);
      window.removeEventListener("resize", recalcOffset);
    };
  }, [isLoading]);

  useEffect(() => {
    globalBerthContainerRef.current = berthContainerRef.current;
    globalTimelineBodyRef.current = timelineBodyRef.current;
  });

  const groupRowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const setGroupRowRef = useCallback(
    (groupId: string) => (el: HTMLDivElement | null) => {
      if (el) groupRowRefs.current.set(groupId, el);
      else groupRowRefs.current.delete(groupId);
    },
    []
  );

  const registerScrollTrack = useCallback((el: HTMLElement | null, key: string) => {
    if (el) {
      globalScrollTrackRegistry.set(key, el);
    } else {
      globalScrollTrackRegistry.delete(key);
    }
    scrollTrackEls.current = Array.from(globalScrollTrackRegistry.values());
  }, []);

  const dockMeterData: { [key: string]: number[] } = {
    "Berth East #1": [4, 40, 76, 112, 148, 184, 220, 256, 305],
    "Berth West #2": [5, 37, 69, 101, 133, 165, 197, 229, 260],
    "Berth North #3": [3, 34, 65, 96, 127, 158, 189, 220, 250],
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
      const e = globalTaskRegistry.get(prevSelectedIdRef.current);
      if (e) {
        e.contentEl.style.backgroundColor = "#FFFFFF";
        e.mainEl.style.border = "1px solid #CCCCCC";
        e.mainEl.style.boxShadow = "0 1px 2px rgba(0,0,0,0.1)";
        e.wrapperEl.style.zIndex = "10";
      }
      prevSelectedIdRef.current = null;
      globalSelectedTaskId.current = null;
    }
  }, []);

  const handleTaskClick = useCallback(
    (event: React.MouseEvent, task: TimelineItem) => {
      event.stopPropagation();
      const isSame = prevSelectedIdRef.current === task.id && popupOpenRef.current;
      clearSelectedDOM();
      if (isSame) {
        popupOpenRef.current = false;
        popupRef.current?.close();
      } else {
        const e = globalTaskRegistry.get(task.id);
        if (e) {
          e.contentEl.style.backgroundColor = "#EDE7F6";
          e.mainEl.style.border = `2px solid ${TODAY_COLOR}`;
          e.mainEl.style.boxShadow = `0 4px 12px ${TODAY_COLOR}4D`;
          e.wrapperEl.style.zIndex = "20";
        }
        prevSelectedIdRef.current = task.id;
        globalSelectedTaskId.current = task.id;
        popupOpenRef.current = true;
        popupRef.current?.open(task);
      }
    },
    [clearSelectedDOM]
  );

  const addStopRef = useRef<(t: TimelineItem) => void>(() => {});
  const allocRef = useRef<(t: TimelineItem) => void>(() => {});
  const cancelRef = useRef<(t: TimelineItem) => void>(() => {});

  useEffect(() => {
    addStopRef.current = (task: TimelineItem) => {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setUnallocatedTasks((prev) =>
        prev.some((t) => t.id === task.id)
          ? prev
          : [...prev, { ...task, kdTo: "UA", _originalKdTo: task.kdTo } as any]
      );
      clearSelectedDOM();
      popupOpenRef.current = false;
    };
    allocRef.current = (task: TimelineItem) => {
      const orig = (task as any)._originalKdTo ?? task.portCode;
      setUnallocatedTasks((prev) => prev.filter((t) => t.id !== task.id));
      setTasks((prev) =>
        prev.some((t) => t.id === task.id) ? prev : [...prev, { ...task, kdTo: orig }]
      );
      clearSelectedDOM();
      popupOpenRef.current = false;
    };
    cancelRef.current = (task: TimelineItem) => {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setUnallocatedTasks((prev) => prev.filter((t) => t.id !== task.id));
      clearSelectedDOM();
      popupOpenRef.current = false;
    };
  });

  const stableAddStop = useCallback((t: TimelineItem) => addStopRef.current(t), []);
  const stableAllocate = useCallback((t: TimelineItem) => allocRef.current(t), []);
  const stableCancel = useCallback((t: TimelineItem) => cancelRef.current(t), []);

  const handleOutsideClick = useCallback(() => {
    if (!popupOpenRef.current) return;
    clearSelectedDOM();
    popupOpenRef.current = false;
    popupRef.current?.close();
  }, [clearSelectedDOM]);

  const handleDragEnd = useCallback((id: string, dx: number, dy: number) => {
    console.log(`Task ${id} dragged: dx=${dx.toFixed(1)} dy=${dy.toFixed(1)}`);
  }, []);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const sl = e.currentTarget.scrollLeft;
      scrollLeftRef.current = sl;

      if (scrollRafRef.current !== null) return;
      scrollRafRef.current = requestAnimationFrame(() => {
        scrollRafRef.current = null;
        const tx = `translateX(-${scrollLeftRef.current}px)`;

        for (const el of scrollTrackEls.current) {
          el.style.transform = tx;
        }

        const newStart = Math.max(0, Math.floor(scrollLeftRef.current / COL_WIDTH) - OVERSCAN);
        const newEnd = Math.min(
          dateRange.length,
          Math.ceil(
            (scrollLeftRef.current + (scrollbarRef.current?.clientWidth ?? window.innerWidth)) / COL_WIDTH
          ) + OVERSCAN
        );

        setVisibleRange((prev) => {
          if (Math.abs(prev.start - newStart) >= 1 || Math.abs(prev.end - newEnd) >= 1) {
            return { start: newStart, end: newEnd };
          }
          return prev;
        });
      });
    },
    [dateRange.length]
  );

  const formatDayDate = useCallback((date: Date): string => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }, []);

  const isToday = useCallback((date: Date) => date.toDateString() === new Date().toDateString(), []);
  const getDayAbbrev = useCallback((date: Date) => ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][date.getDay()], []);
  const getGangAValue = useCallback((i: number) => ["06", "12", "18"][i] || "", []);
  const getU4Value = useCallback((_: number): string | null => null, []);
  const getN4Value = useCallback((_: number): string | null => null, []);

  const getStatusColor = useCallback((status: string): string => {
    const colors: { [key: string]: string } = {
      // ── 5 status baru ──
      "Arriving":    "#F59E0B",
      "Berthing":    "#1976D2",
      "Working":     "#2E7D32",
      "Staying":     "#7B5EA7",
      "Departing":   "#E65100",
      // ── Legacy fallback ──
      "Not Planned": "#757575",
      "Deployed":    "#8D5524",
      "Planning":    "#F57C00",
      "Planned":     "#1976D2",
      "Realized":    "#388E3C",
    };
    return colors[status] || "#757575";
  }, []);

  const generateDateRange = useCallback(() => {
    const yr = new Date().getFullYear();
    const dates: Date[] = []; const today = new Date();
    const start = new Date(yr-1, 0, 1); const end = new Date(yr+1, 11, 31);
    let todayIdx = -1;
    // Descending: terbaru (end) di index 0, terlama (start) di index terakhir
    for (let d = new Date(end); d >= start; d.setDate(d.getDate()-1)) {
      const curr = new Date(d); dates.push(curr);
      if (curr.toDateString() === today.toDateString()) todayIdx = dates.length - 1;
    }
    setDateRange(dates); setTodayIndex(todayIdx);
  }, []);

 useEffect(() => {
    if (!isLoading && todayIndex !== -1 && scrollbarRef.current) {
      setTimeout(() => {
        const containerWidth = scrollbarRef.current!.clientWidth;
        scrollbarRef.current?.scrollTo({
          left: todayIndex * COL_WIDTH - (containerWidth / 23),
          behavior: 'smooth',
        });
      }, 100);
    }
  }, [isLoading, todayIndex]);

  useEffect(() => {
    if (dateRange.length > 0) {
      const initEnd = Math.min(
        dateRange.length,
        Math.ceil(window.innerWidth / COL_WIDTH) + OVERSCAN
      );
      setVisibleRange({ start: 0, end: initEnd });
    }
  }, [dateRange.length]);

  useEffect(() => {
    const mockTasks = datadummy as TimelineItem[];

    const groupCounts = mockTasks.reduce((acc, t) => {
      acc[t.kdTo] = (acc[t.kdTo] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    const allDockNames = [
      ...new Set([...Object.keys(dockMeterData), ...mockTasks.map((t) => t.kdTo)]),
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
    () => groups.filter((g) => selectedGroup === null || g.id === selectedGroup),
    [groups, selectedGroup]
  );

  const visibleStart = visibleRange.start;
  const visibleEnd = visibleRange.end;
  const uaCount = unallocatedTasks.length;

  if (isLoading) return <Loading showLoading={true} />;

  const calcTaskPos = (task: TimelineItem, group: TimelineGroup) => {
    const mm = group.meterMarkings;
    if (mm.length < 2) return null;
    const minM = mm[0];
    const maxM = mm[mm.length - 1];
    const range = maxM - minM;
    const buf7 = (7 / range) * 100;
    let adjTop = ((task.startMeter - minM) / range) * 100;
    const actualH = (task.vesselLength / range) * 100;
    if (adjTop - buf7 < 0) adjTop = buf7;
    if (adjTop + actualH + buf7 > 100) adjTop = 100 - actualH - buf7;
    adjTop = Math.max(buf7, Math.min(adjTop, 100 - actualH - buf7));
    const startHour =
      new Date(task.reqStartTs).getHours() + new Date(task.reqStartTs).getMinutes() / 60;
    const startSlot = Math.min(Math.floor(startHour / HOURS_PER_ROW), MAX_ROWS - 1);
    const maxSlots = MAX_ROWS - startSlot;
    const clamped = Math.min(task.gangNumbers.length, maxSlots);
    return {
      position: { top: adjTop, height: actualH, left: startSlot * ROW_HEIGHT, width: clamped * ROW_HEIGHT },
      buf7,
      minM,
      range,
      clampedGangNumbers: task.gangNumbers.slice(0, clamped),
    };
  };

  const totalTimelineWidth = dateRange.length * COL_WIDTH;
  const txInitial = `translateX(-${scrollLeftRef.current}px)`;

  const makeTrackRef = (key: string) => (el: HTMLElement | null) => {
    registerScrollTrack(el, key);
  };

  return (
    <Box
      ref={containerRef}
      onClick={handleOutsideClick}
      sx={{ p: 2, height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}
    >
      {/* ── Toolbar: BerthSuggestion + StatusLegend ─────────────────────── */}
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

      <Paper sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
        <Box
          ref={timelineBodyRef}
          sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden", position: "relative" }}
        >
          {/* ── Garis waktu saat ini (now line) ───────────────────────── */}
          <Box
            ref={nowLineRef}
            sx={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: "0px",
              zIndex: 55,
              pointerEvents: "none",
              display: "none",
            }}
          >
            {/* Garis putus-putus */}
            <Box sx={{
              position: "absolute",
              top: "116px",
              bottom: "0px",
              left: 0,
              width: "2px",
              backgroundImage: "repeating-linear-gradient(to bottom, #E53935 0px, #E53935 8px, transparent 8px, transparent 16px)",
              backgroundSize: "2px 16px",
              zIndex: 55,
            }} />
            {/* Label waktu di bawah, pojok kanan garis */}
            <Box
              component="span"
              ref={nowTimeLabelRef}
              sx={{
                position: "absolute",
                top: "120px",
                left: "4px",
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

          {/* ── Baris 1: Header Date ─────────────────────────────────────── */}
          <Box
            ref={stickyDateRef}
            sx={{
              display: "flex", flexShrink: 0, height: "30px",
              position: "relative", zIndex: 60,
              backgroundColor: "white",
            }}
          >
            <Box sx={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
              <Box
                ref={(el) => makeTrackRef("header-date")(el as HTMLElement | null)}
                sx={{ display: "flex", width: `${totalTimelineWidth}px`, height: "100%", transform: txInitial, willChange: "transform" }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const realIdx = visibleStart + i;
                  const isTodayDate = isToday(date);
                  return (
                    <React.Fragment key={realIdx}>
                      {i === 0 && <Box sx={{ minWidth: `${visibleStart * COL_WIDTH}px`, flexShrink: 0 }} />}
                      <Box sx={{
                        minWidth: `${COL_WIDTH}px`, width: `${COL_WIDTH}px`, flexShrink: 0,
                        borderTop: isTodayDate ? `4px solid ${TODAY_COLOR}` : "4px solid transparent",
                        borderRight: "2px solid #777777",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        backgroundColor: isTodayDate ? TODAY_BG : (realIdx % 2 === 0 ? "#fafafa" : "white"),
                        position: "relative",
                      }}>
                        {isTodayDate && (
                          <Box sx={{
                            position: "absolute", top: "4px", left: "4px",
                            width: "8px", height: "8px",
                            backgroundColor: TODAY_COLOR, borderRadius: "50%",
                          }} />
                        )}
                        <Typography variant="caption" sx={{
                          fontWeight: "bold", fontSize: "0.75rem",
                          color: isTodayDate ? TODAY_COLOR : "inherit",
                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", px: 1,
                        }}>
                          {formatDayDate(date)}
                        </Typography>
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && (
                        <Box sx={{ minWidth: `${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink: 0 }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>
             <Box sx={{
              width: `${SIDEBAR_WIDTH}px`, flexShrink: 0,
              borderLeft: "2px solid #aaaaaa",
              backgroundColor: "#f5f5f5",
              fontWeight: "bold",
              boxSizing: "border-box",
            }} />
          </Box>

          {/* ── Baris 2: Header Gangs ────────────────────────────────────── */}
          <Box
            ref={stickyGangsRef}
            sx={{
              display: "flex", flexShrink: 0, height: "84px",
              boxSizing: "border-box",
              borderBottom: "2px solid #aaaaaa",
              borderTop: "2px solid #aaaaaa",
              position: "relative", zIndex: 60,
              backgroundColor: "white",
            }}
          >
            <Box sx={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
              <Box
                ref={(el) => makeTrackRef("header-gangs")(el as HTMLElement | null)}
                sx={{ display: "flex", width: `${totalTimelineWidth}px`, height: "100%", transform: txInitial, willChange: "transform" }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const idx = visibleStart + i;
                  const isTodayDate = isToday(date);
                  const gangBCols = calcGangBPerCol(tasksByDate.get(date.toDateString()) ?? EMPTY_TASKS);
                  return (
                    <React.Fragment key={idx}>
                      {i === 0 && <Box sx={{ minWidth: `${visibleStart * COL_WIDTH}px`, flexShrink: 0 }} />}
                      <Box sx={{
                        minWidth: `${COL_WIDTH}px`, width: `${COL_WIDTH}px`, flexShrink: 0,
                        borderRight: "2px solid #777777",
                        display: "flex", flexDirection: "column",
                        backgroundColor: isTodayDate ? TODAY_BG : "transparent",
                      }}>
                        <Box sx={{ height: "40px", display: "flex", borderBottom: "2px solid #aaaaaa" }}>
                          {Array.from({ length: 3 }, (_, si) => (
                            <Box key={si} sx={{
                              flex: 1, backgroundColor: "#e0e0e0",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              borderRight: si < 2 ? "1px solid #cccccc" : "none",
                            }}>
                              <Typography variant="caption" sx={{ fontWeight: "bold", fontSize: "0.7rem" }}>
                                {getGangAValue(si)}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                        <Box sx={{ height: "40px", display: "flex" }}>
                          {Array.from({ length: MAX_ROWS }, (_, si) => (
                            <Box key={si} sx={{
                              width: `${ROW_HEIGHT}px`, height: "100%",
                              backgroundColor: si % 2 === 0 ? "#fafafa" : "white",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              borderRight: si < MAX_ROWS - 1 ? "2px dashed #dddddd" : "none",
                            }}>
                              <Typography variant="caption" sx={{
                                fontWeight: "bold",
                                color: gangBCols[si] === 0 ? "#ccc" : "#555",
                                fontSize: "0.6rem",
                              }}>
                                {gangBCols[si]}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && (
                        <Box sx={{ minWidth: `${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink: 0 }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>

            <Box sx={{
              width: `${SIDEBAR_WIDTH}px`, flexShrink: 0,
              display: "flex",
              borderLeft: "2px solid #aaaaaa",
              backgroundColor: "#f5f5f5",
              fontWeight: "bold",
              boxSizing: "border-box",
            }}>
              <Box sx={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <Box sx={{ flex: 1, p: 0.5, borderBottom: "2px solid #aaaaaa", display: "flex", alignItems: "center", justifyContent: "center" }}>{t("Hrs")}</Box>
                <Box sx={{ flex: 1, p: 0.5, display: "flex", alignItems: "center", justifyContent: "center" }}>{t("B")}</Box>
              </Box>
              <Box sx={{ borderLeft: "2px solid #aaaaaa", p: 1, flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>{t("Gangs")}</Box>
            </Box>
          </Box>

          {/* ── Berth rows ───────────────────────────────────────────────── */}
          <Box
            ref={berthContainerRef}
            sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative" }}
          >
            {visibleGroups.map((group, gIdx) => (
              <Box
                key={group.id}
                sx={{
                  flex: 1, display: "flex",
                  borderBottom: gIdx < visibleGroups.length - 1 ? "2px solid #777777" : "2px solid #aaaaaa",
                  minHeight: 0,
                }}
              >
                <Box sx={{ flex: 1, overflow: "hidden", minWidth: 0, position: "relative" }}>
                  <Box
                    ref={(el) => {
                      setGroupRowRef(group.id)(el as HTMLDivElement | null);
                      makeTrackRef(`berth-row-${group.id}`)(el as HTMLElement | null);
                    }}
                    sx={{
                      display: "flex",
                      width: `${totalTimelineWidth}px`,
                      height: "100%",
                      transform: txInitial,
                      willChange: "transform",
                      position: "relative",
                    }}
                  >
                    {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                      const realIdx = visibleStart + i;
                      const currentDayStr = date.toDateString();
                      const isTodayDate = isToday(date);
                      const dayTasks = (tasksByDate.get(currentDayStr) ?? EMPTY_TASKS).filter(
                        (t) => t.kdTo === group.id
                      );

                      return (
                        <React.Fragment key={realIdx}>
                          {i === 0 && <Box sx={{ minWidth: `${visibleStart * COL_WIDTH}px`, flexShrink: 0 }} />}
                          <Box sx={{
                            minWidth: `${COL_WIDTH}px`, width: `${COL_WIDTH}px`,
                            position: "relative", borderRight: "2px solid #777777",
                            backgroundColor: isTodayDate ? TODAY_BG : "transparent",
                            display: "flex", flexShrink: 0, overflow: "visible", height: "100%",
                          }}>
                            {Array.from({ length: MAX_ROWS }, (_, si) => (
                              <Box key={si} sx={{
                                width: `${ROW_HEIGHT}px`, height: "100%",
                                borderRight: si < MAX_ROWS - 1 ? "2px dashed #dddddd" : "none",
                                backgroundColor: si % 2 === 0 ? "#fafafa" : "white",
                              }} />
                            ))}
                            {dayTasks.map((task) => {
                              const calc = calcTaskPos(task, group);
                              if (!calc) return null;
                              return (
                                <DraggableTask
                                  key={task.id}
                                  task={{ ...task, gangNumbers: calc.clampedGangNumbers }}
                                  position={calc.position}
                                  buffer7mPercent={calc.buf7}
                                  berthContainerRef={berthContainerRef}
                                  groupId={group.id}
                                  minMeter={calc.minM}
                                  totalMeterRange={calc.range}
                                  dateRange={dateRange}
                                  getStatusColor={getStatusColor}
                                  getDayAbbreviation={getDayAbbrev}
                                  onTaskClick={handleTaskClick}
                                  onDragEnd={handleDragEnd}
                                  onDoubleClick={handleTaskDoubleClick}
                                  groupRowRef={groupRowRefs.current.get(group.id) ?? null}
                                  scrollLeftRef={scrollLeftRef}
                                  displayConfig={displayConfig}
                                />
                              );
                            })}
                          </Box>
                          {i === visibleEnd - visibleStart - 1 && (
                            <Box sx={{ minWidth: `${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink: 0 }} />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </Box>
                </Box>

                <Box sx={{
                  width: `${SIDEBAR_WIDTH}px`, flexShrink: 0,
                  borderLeft: "2px solid #aaaaaa",
                  position: "relative", overflow: "hidden",
                  boxSizing: "border-box",
                }}>
                  <SidebarMeterRow group={group} />
                </Box>
              </Box>
            ))}
          </Box>

          {/* ── Footer UA ─────────────────────────────────────────────────── */}
          <Box sx={{ display: "flex", height: "35px", flexShrink: 0, borderBottom: "2px solid #aaaaaa" }}>
            <Box sx={{ flex: 1, overflow: "hidden", minWidth: 0, position: "relative" }}>
              <Box
                ref={(el) => makeTrackRef("footer-ua")(el as HTMLElement | null)}
                sx={{ display: "flex", width: `${totalTimelineWidth}px`, height: "100%", transform: txInitial, willChange: "transform" }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const realIdx = visibleStart + i;
                  const isTodayDate = isToday(date);
                  const uaDayTasks = uaTasksByDate.get(date.toDateString()) ?? EMPTY_TASKS;
                  return (
                    <React.Fragment key={realIdx}>
                      {i === 0 && <Box sx={{ minWidth: `${visibleStart * COL_WIDTH}px`, flexShrink: 0 }} />}
                      <Box sx={{
                        minWidth: `${COL_WIDTH}px`, width: `${COL_WIDTH}px`, flexShrink: 0,
                        borderRight: "2px solid #777777",
                        display: "flex", position: "relative",
                        backgroundColor: isTodayDate ? TODAY_BG : "transparent",
                        height: "100%",
                      }}>
                        {Array.from({ length: MAX_ROWS }, (_, si) => (
                          <Box key={si} sx={{
                            width: `${ROW_HEIGHT}px`,
                            borderRight: si < MAX_ROWS - 1 ? "2px dashed #dddddd" : "none",
                            backgroundColor: si % 2 === 0 ? "#fafafa" : "white",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            height: "100%",
                          }}>
                            {getU4Value(si * HOURS_PER_ROW) && (
                              <Typography variant="caption" sx={{ fontSize: "0.5rem", color: "#ccc" }}>
                                {getU4Value(si * HOURS_PER_ROW)}
                              </Typography>
                            )}
                          </Box>
                        ))}
                        {uaDayTasks.map((task) => {
                          const ts = new Date(task.reqStartTs);
                          const startSlot = Math.min(
                            Math.floor((ts.getHours() + ts.getMinutes() / 60) / HOURS_PER_ROW),
                            MAX_ROWS - 1
                          );
                          const clampedG = Math.min(task.gangNumbers.length, MAX_ROWS - startSlot);
                          const lx = startSlot * ROW_HEIGHT;
                          const wx = clampedG * ROW_HEIGHT - 4;
                          const sc = getStatusColor(task.status);
                          return (
                            <Box
                              key={task.id}
                              onClick={(e) => handleTaskClick(e, task)}
                              sx={{
                                position: "absolute",
                                left: `${lx + 2}px`, width: `${wx}px`,
                                top: "2px", bottom: "2px",
                                zIndex: 10, cursor: "pointer",
                                borderRadius: "2px", overflow: "hidden",
                                display: "flex", flexDirection: "row",
                                bgcolor: "white",
                                border: `1px solid ${sc}88`,
                                boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
                                "&:hover": { border: `1px solid ${sc}` },
                              }}
                            >
                              <Box sx={{ width: "4px", minWidth: "4px", bgcolor: sc, flexShrink: 0 }} />
                              <Box sx={{
                                width: "14px", minWidth: "14px", bgcolor: `${sc}22`,
                                display: "flex", flexDirection: "column",
                                alignItems: "center", justifyContent: "space-around",
                                flexShrink: 0, py: "2px",
                              }}>
                                {task.gangNumbers.slice(0, clampedG).map((g, idx) => (
                                  <Typography key={idx} sx={{ fontSize: "0.52rem", fontWeight: 700, color: sc, lineHeight: 1 }}>
                                    {g}
                                  </Typography>
                                ))}
                              </Box>
                              <Box sx={{ flex: 1, px: "3px", display: "flex", alignItems: "center", minWidth: 0, overflow: "hidden" }}>
                                <Typography sx={{ fontSize: "0.52rem", fontWeight: 600, color: "#1a1a2e", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  {task.vesName}
                                </Typography>
                              </Box>
                            </Box>
                          );
                        })}
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && (
                        <Box sx={{ minWidth: `${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink: 0 }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>
            <Box sx={{
              width: `${SIDEBAR_WIDTH}px`, flexShrink: 0,
              borderLeft: "2px solid #aaaaaa",
              backgroundColor: "#f5f5f5",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: "bold", boxSizing: "border-box",
            }}>
              <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <Typography sx={{ fontSize: "0.8rem", fontWeight: 700, lineHeight: 1 }}>UA</Typography>
                <Typography sx={{ fontSize: "0.65rem", fontWeight: 600, lineHeight: 1 }}>{uaCount}</Typography>
              </Box>
            </Box>
          </Box>

          {/* ── Footer N4 ─────────────────────────────────────────────────── */}
          <Box sx={{ display: "flex", height: "35px", flexShrink: 0, borderBottom: "2px solid #aaaaaa" }}>
            <Box sx={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
              <Box
                ref={(el) => makeTrackRef("footer-n4")(el as HTMLElement | null)}
                sx={{ display: "flex", width: `${totalTimelineWidth}px`, height: "100%", transform: txInitial, willChange: "transform" }}
              >
                {dateRange.slice(visibleStart, visibleEnd).map((date, i) => {
                  const realIdx = visibleStart + i;
                  const isTodayDate = isToday(date);
                  return (
                    <React.Fragment key={realIdx}>
                      {i === 0 && <Box sx={{ minWidth: `${visibleStart * COL_WIDTH}px`, flexShrink: 0 }} />}
                      <Box sx={{
                        minWidth: `${COL_WIDTH}px`, width: `${COL_WIDTH}px`, flexShrink: 0,
                        borderRight: "2px solid #777777",
                        display: "flex",
                        backgroundColor: isTodayDate ? TODAY_BG : "transparent",
                        height: "100%",
                      }}>
                        {Array.from({ length: MAX_ROWS }, (_, si) => (
                          <Box key={si} sx={{
                            width: `${ROW_HEIGHT}px`,
                            borderRight: si < MAX_ROWS - 1 ? "2px dashed #dddddd" : "none",
                            backgroundColor: si % 2 === 0 ? "#fafafa" : "white",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            height: "100%",
                          }}>
                            {getN4Value(si * HOURS_PER_ROW) && (
                              <Typography variant="caption" sx={{ fontSize: "0.5rem", color: "#ccc" }}>
                                {getN4Value(si * HOURS_PER_ROW)}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Box>
                      {i === visibleEnd - visibleStart - 1 && (
                        <Box sx={{ minWidth: `${(dateRange.length - visibleEnd) * COL_WIDTH}px`, flexShrink: 0 }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>
            <Box sx={{
              width: `${SIDEBAR_WIDTH}px`, flexShrink: 0,
              borderLeft: "2px solid #aaaaaa",
              backgroundColor: "#f5f5f5",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: "bold", boxSizing: "border-box",
            }}>
              N4
            </Box>
          </Box>

          {/* ── Scrollbar tunggal ─────────────────────────────────────────── */}
          <Box sx={{ display: "flex", flexShrink: 0 }}>
            <Box sx={{ width: `${SIDEBAR_WIDTH}px`, flexShrink: 0 }} />
            <Box
              ref={scrollbarRef}
              onScroll={handleScroll}
              sx={{
                flex: 1,
                overflowX: "auto",
                overflowY: "hidden",
                "&::-webkit-scrollbar": { height: "8px" },
                "&::-webkit-scrollbar-track": { background: "#f1f1f1" },
                "&::-webkit-scrollbar-thumb": { background: "#c1c1c1", borderRadius: "4px" },
                "&::-webkit-scrollbar-thumb:hover": { background: "#a8a8a8" },
              }}
            >
              <Box sx={{ width: `${totalTimelineWidth}px`, height: "1px" }} />
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* ── Popup vessel detail ──────────────────────────────────────────── */}
      <PopupContainer
        ref={popupRef}
        getStatusColor={getStatusColor}
        getDayAbbreviation={getDayAbbrev}
        onAddStop={stableAddStop}
        onAllocate={stableAllocate}
        onCancelStop={stableCancel}
      />

      {/* ── Detail graph popup (double-click) ───────────────────────────── */}
      <DetailGraphPopupPage
        open={detailPopupOpen}
        onClose={handleDetailPopupClose}
        task={detailPopupTask}
        initialTab="berth"
      />

      {/* ── Berth suggestion modal ───────────────────────────────────────── */}
      <BerthSuggestionModal
        open={suggestionOpen}
        onClose={() => setSuggestionOpen(false)}
        groups={groups}
        tasks={tasks}
        onAccept={(vesselId, berthId) => {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === vesselId ? { ...t, kdTo: berthId, status: "Berthing" } : t
            )
          );
        }}
        onReject={(vesselId) => {
          console.log(`Saran ditolak untuk vessel ${vesselId}`);
        }}
      />
    </Box>
  );
};

export default GraphManageBerthRight;