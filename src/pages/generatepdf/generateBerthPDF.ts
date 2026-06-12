import jsPDF from "jspdf";
import { PrintConfig } from "../printberth/PrintBerth";
import datadummy from "../../../datadummy.json";

// ─── Color Palette ────────────────────────────────────────────────────────────
const C = {
  primary:   [44, 46, 51]    as [number, number, number],
  secondary: [38, 40, 48]    as [number, number, number],
  light:     [136, 139, 148] as [number, number, number],
  white:     [232, 233, 236] as [number, number, number],
  black:     [30, 30, 30]    as [number, number, number],
  accent:    [107, 124, 255] as [number, number, number],
};

// ─── Dock Meter Data (sama persis GraphManageBerth) ───────────────────────────
const dockMeterData: { [key: string]: number[] } = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
  "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
};

const SUB_ROW_LABELS = ["00:00", "06:00", "12:00", "18:00"];

// ─── TimelineItem Interface ───────────────────────────────────────────────────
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

// ─── Data source: identik dengan GraphManageBerth ────────────────────────────
// Cast langsung karena struktur datadummy sudah match dengan TimelineItem
const DEFAULT_TASKS: TimelineItem[] = datadummy as TimelineItem[];

// ─── Warna stripe per status (sama dengan getStatusColor GraphManageBerth) ────
function getStripeColor(status: string): [number, number, number] {
  const map: Record<string, [number, number, number]> = {
    "Arriving":    [245, 158, 11],
    "Berthing":    [25,  118, 210],
    "Working":     [46,  125, 50],
    "Staying":     [123, 94,  167],
    "Departing":   [230, 81,  0],
    // Legacy fallback
    "Planned":     [75,  90,  222],
    "Deployed":    [56,  142, 60],
    "Not Planned": [245, 124, 0],
    "Realized":    [21,  101, 192],
    "Planning":    [106, 27,  154],
  };
  return map[status] ?? [80, 80, 80];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDayLabel(date: Date): { line1: string; line2: string } {
  const days   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return {
    line1: days[date.getDay()],
    line2: `${date.getDate()} ${months[date.getMonth()]}`,
  };
}

function formatDateShort(date: Date): string {
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${months[date.getMonth()]} ${hh}:${mm}`;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

// ─── Gap detection ────────────────────────────────────────────────────────────
interface GapPair {
  leftTask:   TimelineItem;
  rightTask:  TimelineItem;
  gapMeters:  number;
  leftBoxX:   number;
  leftBoxY:   number;
  leftBoxW:   number;
  leftBoxH:   number;
  rightBoxX:  number;
  rightBoxY:  number;
  rightBoxW:  number;
  rightBoxH:  number;
}

function detectAdjacentPairs(
  berthTasks: TimelineItem[]
): Pick<GapPair, "leftTask" | "rightTask" | "gapMeters">[] {
  const pairs: Pick<GapPair, "leftTask" | "rightTask" | "gapMeters">[] = [];
  const sorted = [...berthTasks].sort((a, b) => a.startMeter - b.startMeter);

  for (let i = 0; i < sorted.length - 1; i++) {
    const left  = sorted[i];
    const right = sorted[i + 1];
    const gap   = right.startMeter - (left.startMeter + left.vesselLength);
    if (gap <= 0) continue;

    const lsMs = new Date(left.reqStartTs).getTime();
    const leMs = new Date(left.reqEndTs).getTime();
    const rsMs = new Date(right.reqStartTs).getTime();
    const reMs = new Date(right.reqEndTs).getTime();
    if (lsMs >= reMs || rsMs >= leMs) continue;

    pairs.push({ leftTask: left, rightTask: right, gapMeters: Math.round(gap) });
  }
  return pairs;
}

function drawGapIndicator(doc: jsPDF, pair: GapPair): void {
  const {
    gapMeters,
    leftBoxX, leftBoxY, leftBoxW, leftBoxH,
    rightBoxX, rightBoxY, rightBoxW, rightBoxH,
  } = pair;

  const xLeft  = leftBoxX  + leftBoxW;
  const xRight = rightBoxX;
  const gapW   = xRight - xLeft;
  if (gapW < 3) return;

  const overlapTop    = Math.max(leftBoxY, rightBoxY);
  const overlapBottom = Math.min(leftBoxY + leftBoxH, rightBoxY + rightBoxH);
  const arrowY        = overlapBottom > overlapTop
    ? overlapTop + (overlapBottom - overlapTop) / 2
    : (leftBoxY + leftBoxH / 2 + rightBoxY + rightBoxH / 2) / 2;

  const centerX  = xLeft + gapW / 2;
  const labelY   = arrowY - 2.5;
  const ARR_CLR: [number, number, number] = [30, 30, 30];
  const HEAD_LEN = Math.min(1.5, gapW * 0.15);
  const HEAD_H   = 0.8;
  const TICK_H   = 1.8;

  doc.setDrawColor(...ARR_CLR);
  doc.setLineWidth(0.32);
  doc.line(xLeft, arrowY, xRight, arrowY);

  doc.setFillColor(...ARR_CLR);
  doc.triangle(xLeft, arrowY, xLeft + HEAD_LEN, arrowY - HEAD_H, xLeft + HEAD_LEN, arrowY + HEAD_H, "F");
  doc.triangle(xRight, arrowY, xRight - HEAD_LEN, arrowY - HEAD_H, xRight - HEAD_LEN, arrowY + HEAD_H, "F");

  doc.setLineWidth(0.28);
  doc.line(xLeft,  arrowY - TICK_H / 2, xLeft,  arrowY + TICK_H / 2);
  doc.line(xRight, arrowY - TICK_H / 2, xRight, arrowY + TICK_H / 2);

  const label  = `${gapMeters} m`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  const labelW = doc.getTextWidth(label) + 1.8;
  const labelH = 3.0;

  doc.setFillColor(255, 255, 255);
  doc.rect(centerX - labelW / 2, labelY - labelH + 0.6, labelW, labelH, "F");

  doc.setTextColor(...ARR_CLR);
  doc.text(label, centerX, labelY, { align: "center" });
}

// ════════════════════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ════════════════════════════════════════════════════════════════════════════════
/**
 * generateBerthPDF
 *
 * @param config  - PrintConfig (fromDate, fromTime, toDate, toTime, berths?)
 * @param tasks   - Opsional. Jika tidak diberikan, menggunakan datadummy.json
 *                  (sama persis dengan GraphManageBerth).
 *                  Anda bisa meneruskan state tasks live dari GraphManageBerth:
 *                    generateBerthPDF(config, graphTasks)
 */
export function generateBerthPDF(
  config: PrintConfig,
  tasks: TimelineItem[] = DEFAULT_TASKS
): void {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W   = doc.internal.pageSize.getWidth();
  const H   = doc.internal.pageSize.getHeight();

  // ── Layout constants ─────────────────────────────────────────────────────
  const MARGIN       = 10;
  const HEADER_H     = 22;
  const SUB_H        = 8;
  const COL_HEADER_H = 12;
  const DAY_LABEL_W  = 12;
  const ROW_H        = 40;
  const FOOTER_H     = 10;
  const SUB_ROW_H    = ROW_H / 4;
  const NAME_ROW_H   = 5;
  const METER_ROW_H  = COL_HEADER_H - NAME_ROW_H;

  const endDate = config.toDate
    ? (() => { const [m, d, y] = config.toDate.split("/").map(Number); return new Date(y, m - 1, d); })()
    : new Date();

  const berths: string[] = (config as any).berths?.slice(0, 4) ?? Object.keys(dockMeterData);

  const contentW = W - MARGIN * 2;
  const graphX   = MARGIN + DAY_LABEL_W;
  const graphW   = contentW - DAY_LABEL_W;
  const COL_W    = graphW / berths.length;

  const startDate = config.fromDate
    ? (() => { const [m, d, y] = config.fromDate.split("/").map(Number); return new Date(y, m - 1, d); })()
    : new Date();

  const msPerDay = 1000 * 60 * 60 * 24;
  const NUM_DAYS = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / msPerDay) + 1);

  const dayStarts: number[] = Array.from({ length: NUM_DAYS }, (_, i) => {
    const d = addDays(startDate, i);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  // ── HELPER: page header ───────────────────────────────────────────────────
  function drawPageHeader(startY: number): number {
    doc.setFillColor(...C.primary);
    doc.rect(0, startY, W, HEADER_H, "F");

    doc.setFillColor(...C.accent);
    doc.rect(MARGIN, startY + 6, 2.5, 10, "F");

    doc.setFillColor(...C.secondary);
    doc.rect(0, startY + HEADER_H, W, 0.8, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...C.white);
    doc.text("Terminal 1  |  Terminal Berthing", MARGIN + 4.5, startY + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text("Berth Graph  ·  Actual Visits", MARGIN + 4.8, startY + 15);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...C.white);
    doc.text("EAGLE", W - MARGIN, startY + 9, { align: "right" });

    doc.setDrawColor(...C.accent);
    doc.setLineWidth(0.5);
    doc.line(W - MARGIN - 38, startY + 11, W - MARGIN, startY + 11);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text("Window Berthing", W - MARGIN, startY + 15.5, { align: "right" });

    // Sub-header
    const subY = startY + HEADER_H + 0.8;
    doc.setFillColor(...C.secondary);
    doc.rect(0, subY, W, SUB_H, "F");
    doc.setDrawColor(60, 63, 70);
    doc.setLineWidth(0.3);
    doc.line(0, subY + SUB_H, W, subY + SUB_H);

    const infoItems = [
      { label: "MODE", val: config.mode === "actual-table" ? "Actual Table" : "Actual Graph" },
      { label: "FROM", val: `${config.fromDate}  ${config.fromTime}` },
      { label: "TO",   val: `${config.toDate}  ${config.toTime}` },
    ];
    let infoX   = MARGIN;
    const infoY = subY + 4.5;
    infoItems.forEach((item, i) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(...C.light);
      doc.text(item.label, infoX, infoY);
      const lw = doc.getTextWidth(item.label);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...C.white);
      doc.text(item.val, infoX + lw + 2, infoY);
      const vw = doc.getTextWidth(item.val);
      infoX += lw + 2 + vw;
      if (i < infoItems.length - 1) {
        const divX = infoX + 5;
        doc.setDrawColor(60, 63, 70);
        doc.setLineWidth(0.3);
        doc.line(divX, subY + 2, divX, subY + SUB_H - 2);
        infoX = divX + 5;
      }
    });

    return subY + SUB_H;
  }

  // ── HELPER: berth column header ───────────────────────────────────────────
  function drawColHeader(topY: number): void {
    doc.setFillColor(...C.primary);
    doc.rect(MARGIN, topY, DAY_LABEL_W, COL_HEADER_H, "F");

    berths.forEach((berth, bi) => {
      const cx     = graphX + bi * COL_W;
      const meters = dockMeterData[berth] ?? [];

      doc.setFillColor(...C.primary);
      doc.rect(cx, topY, COL_W, NAME_ROW_H, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(...C.white);
      doc.text(berth, cx + COL_W / 2, topY + NAME_ROW_H / 2 + 2, { align: "center" });

      doc.setFillColor(...C.primary);
      doc.rect(cx, topY + NAME_ROW_H, COL_W, METER_ROW_H, "F");
      if (meters.length > 0) {
        const slotW  = COL_W / meters.length;
        const meterY = topY + NAME_ROW_H + METER_ROW_H / 2 + 1;
        meters.forEach((m, mi) => {
          const mx = cx + mi * slotW + slotW / 2;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(5.5);
          doc.setTextColor(...C.light);
          doc.text(String(m), mx, meterY, { align: "center" });
          doc.setFillColor(...C.light);
          doc.circle(mx, meterY + 2, 0.6, "F");
        });
      }
    });

    berths.forEach((_, bi) => {
      if (bi === 0) return;
      const cx = graphX + bi * COL_W;
      doc.setDrawColor(...C.secondary);
      doc.setLineWidth(0.2);
      doc.line(cx, topY, cx, topY + COL_HEADER_H);
    });
    doc.setDrawColor(...C.secondary);
    doc.setLineWidth(0.3);
    doc.line(graphX + graphW, topY, graphX + graphW, topY + COL_HEADER_H);
  }

  // ── HELPER: satu baris hari ───────────────────────────────────────────────
  function drawDayRow(rowY: number, dayIndex: number): void {
    const dayDate        = addDays(startDate, dayIndex);
    const { line1, line2 } = formatDayLabel(dayDate);

    // Day label background
    doc.setFillColor(...(dayIndex % 2 === 0 ? C.primary : [70, 70, 70] as [number, number, number]));
    doc.rect(MARGIN, rowY, DAY_LABEL_W, ROW_H, "F");

    const fullLabel    = `${line1}, ${line2}`;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...C.white);
    const textW        = doc.getTextWidth(fullLabel);
    const fontHeightMm = 6.5 * 0.352778 * 0.6;
    doc.text(fullLabel, MARGIN + DAY_LABEL_W / 2 - 3 + fontHeightMm / 2, rowY + ROW_H / 2 + textW / 2, { angle: 90 });

    // Graph area background
    doc.setFillColor(...C.white);
    doc.rect(graphX, rowY, graphW, ROW_H, "F");

    // Berth vertical dividers
    berths.forEach((_, bi) => {
      if (bi === 0) return;
      const lx = graphX + bi * COL_W;
      doc.setDrawColor(...C.light);
      doc.setLineWidth(0.3);
      doc.line(lx, rowY, lx, rowY + ROW_H);
    });

    // Sub-row dashed lines (6-hour)
    SUB_ROW_LABELS.forEach((_, si) => {
      if (si === 0) return;
      const subY = rowY + si * SUB_ROW_H;
      doc.setDrawColor(...C.light);
      doc.setLineWidth(0.15);
      doc.setLineDashPattern([0.8, 0.8], 0);
      doc.line(graphX, subY, graphX + graphW, subY);
      doc.setLineDashPattern([], 0);
    });

    const dayStartMs       = dayStarts[dayIndex];
    const STRIPE_W         = 2.2;
    const HOURS_PER_SUBROW = 6;

    berths.forEach((berth, bi) => {
      const colX       = graphX + bi * COL_W;
      const meters     = dockMeterData[berth] ?? [0, 100];
      const minMeter   = meters[0];
      const maxMeter   = meters[meters.length - 1];
      const meterRange = maxMeter - minMeter;
      const buffer7mPct = (7 / meterRange) * 100;

      const berthTasks = tasks.filter((t) => {
        if (t.kdTo !== berth) return false;
        const taskDay = new Date(t.reqStartTs);
        taskDay.setHours(0, 0, 0, 0);
        return taskDay.getTime() === dayStartMs;
      });

      const taskBoxMap = new Map<string, { boxX: number; boxY: number; boxW: number; boxH: number }>();

      berthTasks.forEach((task) => {
        const taskStartDate  = new Date(task.reqStartTs);
        const taskEndDate    = new Date(task.reqEndTs);

        // Meter → X position (sama logika dengan GraphManageBerth)
        const actualStartPct = ((task.startMeter - minMeter) / meterRange) * 100;
        const actualWidthPct = (task.vesselLength / meterRange) * 100;
        let adjLeftPct       = actualStartPct;
        if (adjLeftPct - buffer7mPct < 0) adjLeftPct = buffer7mPct;
        if (adjLeftPct + actualWidthPct + buffer7mPct > 100) adjLeftPct = 100 - actualWidthPct - buffer7mPct;
        adjLeftPct = Math.max(buffer7mPct, Math.min(adjLeftPct, 100 - actualWidthPct - buffer7mPct));

        const boxX = colX + (adjLeftPct / 100) * COL_W;
        const boxW = Math.max(4, (actualWidthPct / 100) * COL_W);

        // Time → Y position (slot 6-jam, sama dengan GraphManageBerth)
        const startHour    = taskStartDate.getHours() + taskStartDate.getMinutes() / 60;
        const startSubRow  = Math.min(Math.floor(startHour / HOURS_PER_SUBROW), 3);
        const maxSubRows   = 4 - startSubRow;
        const clampedGangs = Math.min(task.gangNumbers.length, maxSubRows);
        const boxY         = rowY + startSubRow * SUB_ROW_H;
        const boxH         = Math.max(3, clampedGangs * SUB_ROW_H - 0.8);

        taskBoxMap.set(task.id, { boxX, boxY, boxW, boxH });

        // ── Kotak vessel ──────────────────────────────────────────────────
        doc.setFillColor(...C.white);
        doc.roundedRect(boxX, boxY, boxW, boxH, 0.6, 0.6, "F");

        // Stripe kiri berwarna sesuai status (sama dengan GraphManageBerth)
        const stripeClr = getStripeColor(task.status);
        doc.setFillColor(...stripeClr);
        doc.roundedRect(boxX, boxY, STRIPE_W, boxH, 0.6, 0.6, "F");

        doc.setDrawColor(190, 190, 190);
        doc.setLineWidth(0.18);
        doc.roundedRect(boxX, boxY, boxW, boxH, 0.6, 0.6, "S");

        // ── Teks dalam kotak vessel ───────────────────────────────────────
        const textX  = boxX + STRIPE_W + 1.8;
        const maxTW  = boxW - STRIPE_W - 2.2;
        let   textYp = boxY + 4.5;
        if (maxTW < 2) return;

        // Baris 1: Nama vessel
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(...C.black);
        doc.text(task.vesName, textX, textYp);
        textYp += 4.5;

        // Baris 2: Waktu (jika cukup tinggi)
        if (boxH > 10 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6);
          doc.setTextColor(90, 90, 90);
          doc.text(
            `${formatDateShort(taskStartDate)} - ${formatDateShort(taskEndDate)}`,
            textX, textYp
          );
          textYp += 4.0;
        }

        // Baris 3: Berth (jika cukup tinggi)
        if (boxH > 18 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6);
          doc.setTextColor(100, 100, 100);
          doc.text(task.kdTo, textX, textYp);
          textYp += 4.0;
        }

        // Baris 4: Port code (jika cukup tinggi)
        if (boxH > 26 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6);
          doc.setTextColor(100, 100, 100);
          doc.text(task.portCode, textX, textYp);
        }
      });

      // Gap indicators antar vessel bersebelahan
      if (berthTasks.length >= 2) {
        const gapPairs = detectAdjacentPairs(berthTasks);
        gapPairs.forEach((basePair) => {
          const leftBox  = taskBoxMap.get(basePair.leftTask.id);
          const rightBox = taskBoxMap.get(basePair.rightTask.id);
          if (!leftBox || !rightBox) return;
          drawGapIndicator(doc, {
            ...basePair,
            leftBoxX:  leftBox.boxX,  leftBoxY:  leftBox.boxY,
            leftBoxW:  leftBox.boxW,  leftBoxH:  leftBox.boxH,
            rightBoxX: rightBox.boxX, rightBoxY: rightBox.boxY,
            rightBoxW: rightBox.boxW, rightBoxH: rightBox.boxH,
          });
        });
      }
    });

    // Border hari
    doc.setDrawColor(...C.secondary);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, rowY, MARGIN, rowY + ROW_H);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, rowY + ROW_H, graphX + graphW, rowY + ROW_H);
    doc.line(MARGIN, rowY, graphX + graphW, rowY);
    doc.setLineWidth(0.3);
    doc.line(graphX + graphW, rowY, graphX + graphW, rowY + ROW_H);
  }

  // ── HELPER: footer ────────────────────────────────────────────────────────
  function drawFooter(): void {
    const fy = H - FOOTER_H;
    doc.setFillColor(...C.white);
    doc.rect(0, fy, W, FOOTER_H, "F");
    doc.setFillColor(...C.primary);
    doc.rect(0, fy, W, 0.8, "F");
    const now = new Date();
    doc.setFont("helvetica", "italic");
    doc.setFontSize(6.5);
    doc.setTextColor(...C.secondary);
    doc.text(
      `Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`,
      W - MARGIN, H - 4.5, { align: "right" }
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER — halaman Berth Graph dengan auto page-break
  // ════════════════════════════════════════════════════════════════════════════
  doc.setFillColor(...C.white);
  doc.rect(0, 0, W, H, "F");

  let afterHeader = drawPageHeader(0);
  let GRAPH_TOP   = afterHeader + 10;
  drawColHeader(GRAPH_TOP);

  let currentY   = GRAPH_TOP + COL_HEADER_H;
  let pageRowTop = GRAPH_TOP;
  const maxY     = H - FOOTER_H - 2;

  for (let d = 0; d < NUM_DAYS; d++) {
    if (currentY + ROW_H > maxY) {
      const usedH = currentY - pageRowTop;
      doc.setDrawColor(...C.secondary);
      doc.setLineWidth(0.4);
      doc.rect(MARGIN, pageRowTop, DAY_LABEL_W + graphW, usedH, "S");
      doc.setLineWidth(0.5);
      doc.line(graphX, pageRowTop, graphX, pageRowTop + usedH);
      doc.line(MARGIN, pageRowTop + COL_HEADER_H, graphX + graphW, pageRowTop + COL_HEADER_H);

      drawFooter();
      doc.addPage();
      doc.setFillColor(...C.white);
      doc.rect(0, 0, W, H, "F");

      afterHeader = drawPageHeader(0);
      GRAPH_TOP   = afterHeader + 10;
      drawColHeader(GRAPH_TOP);
      currentY   = GRAPH_TOP + COL_HEADER_H;
      pageRowTop = GRAPH_TOP;
    }

    drawDayRow(currentY, d);
    currentY += ROW_H;
  }

  const usedH = currentY - pageRowTop;
  doc.setDrawColor(...C.secondary);
  doc.setLineWidth(0.4);
  doc.rect(MARGIN, pageRowTop, DAY_LABEL_W + graphW, usedH, "S");
  doc.setLineWidth(0.5);
  doc.line(graphX, pageRowTop, graphX, pageRowTop + usedH);
  doc.line(MARGIN, pageRowTop + COL_HEADER_H, graphX + graphW, pageRowTop + COL_HEADER_H);
  drawFooter();

  // ════════════════════════════════════════════════════════════════════════════
  // HALAMAN TAMBAHAN: Tabel detail vessel
  // ════════════════════════════════════════════════════════════════════════════
  const validDaySet  = new Set(dayStarts);
  const tasksInRange = tasks.filter((t) => {
    const taskDay = new Date(t.reqStartTs);
    taskDay.setHours(0, 0, 0, 0);
    return validDaySet.has(taskDay.getTime());
  });

  if (tasksInRange.length > 0) {
    doc.addPage();
    doc.setFillColor(...C.white);
    doc.rect(0, 0, W, H, "F");

    const tableAfterHeader = drawPageHeader(0);
    const TABLE_TOP = tableAfterHeader + 16;
    const TITLE_Y   = TABLE_TOP - 10;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...C.black);
    doc.text("VESSEL DETAIL LIST", MARGIN, TITLE_Y + 4);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...C.secondary);
    doc.text(`Total: ${tasksInRange.length} vessels`, W - MARGIN - 2, TITLE_Y + 4, { align: "right" });
    doc.setDrawColor(...C.secondary);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, TITLE_Y + 5.5, W - MARGIN, TITLE_Y + 5.5);

    const ROW_TH = 5.5;
    const ROW_TD = 5.0;
    const COLS = [
      { label: "#",          w: 5  },
      { label: "Vessel Name",w: 38 },
      { label: "Time",       w: 44 },
      { label: "Berth",      w: 28 },
      { label: "Port Code",  w: 28 },
      { label: "Status",     w: 20 },
      { label: "Dir",        w: 10 },
      { label: "Moves",      w: 16 },
      { label: "Depth",      w: 16 },
      { label: "BMPH",       w: 16 },
      { label: "Draft A/D",  w: 22 },
      { label: "Crane",      w: 14 },
    ];
    const totalColW  = COLS.reduce((s, c) => s + c.w, 0);
    const scale      = (W - MARGIN * 2) / totalColW;
    const scaledCols = COLS.map((c) => ({ ...c, w: c.w * scale }));

    const drawTableHeader = (ty: number) => {
      doc.setFillColor(...C.primary);
      doc.rect(MARGIN, ty, W - MARGIN * 2, ROW_TH, "F");
      let cx = MARGIN;
      scaledCols.forEach((col) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6);
        doc.setTextColor(...C.white);
        doc.text(col.label, cx + col.w / 2, ty + ROW_TH - 1.5, { align: "center" });
        cx += col.w;
      });
    };

    const sortedTasks = [...tasksInRange].sort(
      (a, b) => new Date(a.reqStartTs).getTime() - new Date(b.reqStartTs).getTime()
    );

    const fmtShort = (iso: string) => {
      const d = new Date(iso);
      const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      return `${d.getDate()} ${months[d.getMonth()]} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
    };

    drawTableHeader(TABLE_TOP);
    let rowY        = TABLE_TOP + ROW_TH;
    const maxTableY = H - FOOTER_H - 4;

    sortedTasks.forEach((task, idx) => {
      if (rowY + ROW_TD > maxTableY) {
        doc.setDrawColor(...C.secondary);
        doc.setLineWidth(0.3);
        doc.rect(MARGIN, TABLE_TOP, W - MARGIN * 2, rowY - TABLE_TOP, "S");
        drawFooter();

        doc.addPage();
        doc.setFillColor(...C.white);
        doc.rect(0, 0, W, H, "F");
        const contAfterHeader = drawPageHeader(0);
        const contTableTop    = contAfterHeader + 6;
        drawTableHeader(contTableTop);
        rowY = contTableTop + ROW_TH;
      }

      const bg = idx % 2 === 0 ? 245 : 255;
      doc.setFillColor(bg, bg, bg);
      doc.rect(MARGIN, rowY, W - MARGIN * 2, ROW_TD, "F");

      // Stripe warna status di sisi kiri baris tabel
      const stripeClr = getStripeColor(task.status);
      doc.setFillColor(...stripeClr);
      doc.rect(MARGIN, rowY, 1.5, ROW_TD, "F");

      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.1);
      doc.line(MARGIN, rowY + ROW_TD, W - MARGIN, rowY + ROW_TD);

      doc.setDrawColor(...C.light);
      doc.setLineWidth(0.1);
      let sepX = MARGIN;
      scaledCols.forEach((col) => {
        sepX += col.w;
        doc.line(sepX, rowY, sepX, rowY + ROW_TD);
      });

      const draftStr = task.arrivalDraft != null && task.departureDraft != null
        ? `${task.arrivalDraft} / ${task.departureDraft}` : "-";

      const cells = [
        String(idx + 1),
        task.vesName,
        `${fmtShort(task.reqStartTs)} - ${fmtShort(task.reqEndTs)}`,
        task.kdTo,
        task.portCode,
        task.status,
        task.direction    ?? "-",
        task.moves        != null ? String(task.moves)        : "-",
        task.depth        != null ? String(task.depth)        : "-",
        task.bmph         != null ? task.bmph.toFixed(1)      : "-",
        draftStr,
        task.craneLift    != null ? task.craneLift.toFixed(1) : "-",
      ];

      let cx = MARGIN;
      const textY = rowY + ROW_TD - 1.5;
      cells.forEach((cell, ci) => {
        const col     = scaledCols[ci];
        const isIndex = ci === 0;
        const isName  = ci === 1;
        doc.setFont("helvetica", isName ? "bold" : "normal");
        doc.setFontSize(isName ? 6 : 5.5);
        doc.setTextColor(...C.black);
        doc.text(cell, isIndex ? cx + col.w / 2 : cx + 1.5, textY, { align: isIndex ? "center" : "left" });
        cx += col.w;
      });

      rowY += ROW_TD;
    });

    doc.setDrawColor(...C.secondary);
    doc.setLineWidth(0.3);
    doc.rect(MARGIN, TABLE_TOP, W - MARGIN * 2, rowY - TABLE_TOP, "S");
    drawFooter();

    // ════════════════════════════════════════════════════════════════════════
    // TABEL GAP JARAK ANTAR KAPAL BERSEBELAHAN
    // ════════════════════════════════════════════════════════════════════════
    interface GapRow {
      berth: string; date: string;
      leftVessel: string; rightVessel: string;
      gapMeters: number; leftEnd: number; rightStart: number;
    }

    const gapRows: GapRow[] = [];
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

    berths.forEach((berth) => {
      dayStarts.forEach((dayStartMs) => {
        const berthDayTasks = tasksInRange.filter((t) => {
          if (t.kdTo !== berth) return false;
          const td = new Date(t.reqStartTs);
          td.setHours(0, 0, 0, 0);
          return td.getTime() === dayStartMs;
        });

        if (berthDayTasks.length < 2) return;

        const sorted  = [...berthDayTasks].sort((a, b) => a.startMeter - b.startMeter);
        const dayDate = new Date(dayStartMs);
        const dateStr = `${dayDate.getDate()} ${months[dayDate.getMonth()]} ${dayDate.getFullYear()}`;

        for (let i = 0; i < sorted.length - 1; i++) {
          const left  = sorted[i];
          const right = sorted[i + 1];
          const gap   = right.startMeter - (left.startMeter + left.vesselLength);
          if (gap <= 0) continue;

          const lsMs = new Date(left.reqStartTs).getTime();
          const leMs = new Date(left.reqEndTs).getTime();
          const rsMs = new Date(right.reqStartTs).getTime();
          const reMs = new Date(right.reqEndTs).getTime();
          if (lsMs >= reMs || rsMs >= leMs) continue;

          gapRows.push({
            berth, date: dateStr,
            leftVessel:  left.vesName,  rightVessel: right.vesName,
            gapMeters:   Math.round(gap),
            leftEnd:     left.startMeter + left.vesselLength,
            rightStart:  right.startMeter,
          });
        }
      });
    });

    if (gapRows.length > 0) {
      const spaceNeeded   = 14 + gapRows.length * 5.5 + 10;
      const currentBottom = rowY + 4;
      const pageBottom    = H - FOOTER_H - 4;
      let gapTableTop: number;

      if (currentBottom + spaceNeeded > pageBottom) {
        doc.addPage();
        doc.setFillColor(...C.white);
        doc.rect(0, 0, W, H, "F");
        const gapPageHeader = drawPageHeader(0);
        gapTableTop = gapPageHeader + 16;
      } else {
        gapTableTop = currentBottom + 18;
      }

      const GAP_TITLE_Y = gapTableTop - 10;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...C.black);
      doc.text("VESSEL GAP / DISTANCE BETWEEN ADJACENT VESSELS", MARGIN, GAP_TITLE_Y + 4);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...C.secondary);
      doc.text(`Total: ${gapRows.length} pairs`, W - MARGIN - 2, GAP_TITLE_Y + 4, { align: "right" });
      doc.setDrawColor(...C.secondary);
      doc.setLineWidth(0.3);
      doc.line(MARGIN, GAP_TITLE_Y + 5.5, W - MARGIN, GAP_TITLE_Y + 5.5);

      const GAP_TABLE_TOP = gapTableTop;
      const G_ROW_TH = 5.5;
      const G_ROW_TD = 5.5;
      const G_COLS = [
        { label: "#",              w: 5  },
        { label: "Date",           w: 22 },
        { label: "Berth",          w: 28 },
        { label: "Vessel (Left)",  w: 45 },
        { label: "End Meter (m)",  w: 22 },
        { label: "Gap Distance",   w: 26 },
        { label: "Start Meter (m)",w: 22 },
        { label: "Vessel (Right)", w: 45 },
      ];
      const gTotalW = G_COLS.reduce((s, c) => s + c.w, 0);
      const gScale  = (W - MARGIN * 2) / gTotalW;
      const gScaled = G_COLS.map((c) => ({ ...c, w: c.w * gScale }));

      const drawGapTableHeader = (ty: number) => {
        doc.setFillColor(...C.primary);
        doc.rect(MARGIN, ty, W - MARGIN * 2, G_ROW_TH, "F");
        let cx = MARGIN;
        gScaled.forEach((col) => {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(6);
          doc.setTextColor(...C.white);
          doc.text(col.label, cx + col.w / 2, ty + G_ROW_TH - 1.5, { align: "center" });
          cx += col.w;
        });
      };

      drawGapTableHeader(GAP_TABLE_TOP);
      let gRowY     = GAP_TABLE_TOP + G_ROW_TH;
      const maxGapY = H - FOOTER_H - 4;

      gapRows.forEach((gr, idx) => {
        if (gRowY + G_ROW_TD > maxGapY) {
          doc.setDrawColor(...C.secondary);
          doc.setLineWidth(0.3);
          doc.rect(MARGIN, GAP_TABLE_TOP, W - MARGIN * 2, gRowY - GAP_TABLE_TOP, "S");
          drawFooter();

          doc.addPage();
          doc.setFillColor(...C.white);
          doc.rect(0, 0, W, H, "F");
          const contH   = drawPageHeader(0);
          const contTop = contH + 6;
          drawGapTableHeader(contTop);
          gRowY = contTop + G_ROW_TH;
        }

        const bg = idx % 2 === 1 ? 255 : 245;
        doc.setFillColor(bg, bg, bg);
        doc.rect(MARGIN, gRowY, W - MARGIN * 2, G_ROW_TD, "F");

        // Highlight kolom Gap Distance
        const gapColIdx = 5;
        let gapColX = MARGIN;
        for (let ci = 0; ci < gapColIdx; ci++) gapColX += gScaled[ci].w;
        doc.setFillColor(230, 240, 255);
        doc.rect(gapColX, gRowY, gScaled[gapColIdx].w, G_ROW_TD, "F");

        doc.setDrawColor(220, 220, 220);
        doc.setLineWidth(0.1);
        doc.line(MARGIN, gRowY + G_ROW_TD, W - MARGIN, gRowY + G_ROW_TD);
        doc.setDrawColor(...C.light);
        doc.setLineWidth(0.1);
        let sepX = MARGIN;
        gScaled.forEach((col) => {
          sepX += col.w;
          doc.line(sepX, gRowY, sepX, gRowY + G_ROW_TD);
        });

        const gCells = [
          String(idx + 1), gr.date, gr.berth,
          gr.leftVessel, String(gr.leftEnd),
          `${gr.gapMeters} m`,
          String(gr.rightStart), gr.rightVessel,
        ];

        let cx = MARGIN;
        const textY = gRowY + G_ROW_TD - 1.5;
        gCells.forEach((cell, ci) => {
          const col      = gScaled[ci];
          const isIdx    = ci === 0;
          const isGap    = ci === 5;
          const isVessel = ci === 3 || ci === 7;
          const isMeter  = ci === 4 || ci === 6;

          doc.setFont("helvetica", isVessel || isGap ? "bold" : "normal");
          doc.setFontSize(isVessel ? 6 : 5.5);
          doc.setTextColor(...C.black);

          if (isIdx || isGap || isMeter) {
            doc.text(cell, cx + col.w / 2, textY, { align: "center" });
          } else {
            doc.text(cell, cx + 1.5, textY, { align: "left" });
          }
          cx += col.w;
        });

        gRowY += G_ROW_TD;
      });

      doc.setDrawColor(...C.secondary);
      doc.setLineWidth(0.3);
      doc.rect(MARGIN, GAP_TABLE_TOP, W - MARGIN * 2, gRowY - GAP_TABLE_TOP, "S");
      drawFooter();
    }
  }

  // ── Output: buka di tab baru ──────────────────────────────────────────────
  const pdfBlob = doc.output("blob");
  const url     = URL.createObjectURL(pdfBlob);
  const win     = window.open(url, "_blank");
  if (win) win.addEventListener("load", () => win.focus());
}