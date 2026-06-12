/**
 * GenerateBerthExcel.ts
 *
 * Menghasilkan file .xlsx dengan layout SEMIRIP PDF (GenerateBerthPDF.ts):
 *
 *   Sheet 1 — "Berth Graph"   : Grid hari × meter berth (Gantt per 6-jam slot)
 *   Sheet 2 — "Vessel Detail" : Tabel vessel identik halaman tabel PDF
 *   Sheet 3 — "Gap Distance"  : Tabel jarak antar kapal bersebelahan
 *
 * ─── PERUBAHAN: Data mock diganti dengan datadummy.json (sama persis GraphManageBerth) ───
 * Install: npm install exceljs
 */

import ExcelJS from "exceljs";
import { PrintConfig } from "../printberth/PrintBerth";
// ▼ Import data dummy yang sama dengan GraphManageBerth
import datadummy from "../../../datadummy.json";

// ─── Types ────────────────────────────────────────────────────────────────────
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

// ─── Palette ─────────────────────────────────────────────────────────────────
const P = {
  primary:   "FF2C2E33",
  secondary: "FF262830",
  light:     "FF888B94",
  white:     "FFE8E9EC",
  pureWhite: "FFFFFFFF",
  black:     "FF1E1E1E",
  accent:    "FF6B7CFF",
  stripe:    "FF505050",
  gapBg:     "FFFFF8DC",
  gapFg:     "FF8B6914",
};

const STATUS_BORDER: Record<string, string> = {
  // Status baru (sesuai GraphManageBerth getStatusColor)
  "Arriving":    "FFF59E0B",
  "Berthing":    "FF1976D2",
  "Working":     "FF2E7D32",
  "Staying":     "FF7B5EA7",
  "Departing":   "FFE65100",
  // Legacy fallback
  "Planned":     "FF6B7CFF",
  "Deployed":    "FF4CAF50",
  "Not Planned": "FFFF9800",
  "Realized":    "FF2196F3",
  "Planning":    "FF9C27B0",
};

/**
 * Warna stripe kiri vessel (sama dengan getStatusColor di GraphManageBerth).
 * Dipakai sebagai border kiri tebal pada cell Excel (simulasi stripe PDF).
 */
const STRIPE_COLOR: Record<string, string> = {
  "Arriving":    "FFF59E0B",
  "Berthing":    "FF1976D2",
  "Working":     "FF2E7D32",
  "Staying":     "FF7B5EA7",
  "Departing":   "FFE65100",
  "Planned":     "FF4B5ADE",
  "Deployed":    "FF388E3C",
  "Not Planned": "FFF57C00",
  "Realized":    "FF1565C0",
  "Planning":    "FF6A1B9A",
};

// ─── Dock meter data (sama persis dengan GraphManageBerth) ───────────────────
const DOCK_METERS: Record<string, number[]> = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37,  69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34,  65,  96, 127, 158, 189, 220, 250],
  "Berth South #4": [6, 38,  70, 102, 134, 166, 198, 230, 270],
};

const BERTH_HDR_COLORS = ["FF1D4ED8", "FF0369A1", "FF0F766E", "FF7C3AED"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS   = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

// ─── Style helpers ────────────────────────────────────────────────────────────
const solid = (argb: string): ExcelJS.Fill =>
  ({ type: "pattern", pattern: "solid", fgColor: { argb } });

const fnt = (
  bold = false, size = 9, color = P.black, italic = false
): Partial<ExcelJS.Font> =>
  ({ name: "Arial", bold, size, color: { argb: color }, italic });

const aln = (
  h: ExcelJS.Alignment["horizontal"] = "left",
  v: ExcelJS.Alignment["vertical"]   = "middle",
  wrap = false,
  rot  = 0
): Partial<ExcelJS.Alignment> =>
  ({ horizontal: h, vertical: v, wrapText: wrap, textRotation: rot });

const sd = (
  style: ExcelJS.BorderStyle = "thin",
  color = "FFB0B0B0"
): Partial<ExcelJS.Border> =>
  ({ style, color: { argb: color } });

const bdrAll = (style: ExcelJS.BorderStyle = "thin", color = "FFB0B0B0"): Partial<ExcelJS.Borders> =>
  ({ top: sd(style, color), bottom: sd(style, color), left: sd(style, color), right: sd(style, color) });

// ─── Date helpers ─────────────────────────────────────────────────────────────
function addDays(d: Date, n: number): Date {
  const r = new Date(d); r.setDate(r.getDate() + n); return r;
}

function fmtDT(dt: Date): string {
  return `${dt.getDate()} ${MONTHS[dt.getMonth()]} ${String(dt.getHours()).padStart(2,"0")}:${String(dt.getMinutes()).padStart(2,"0")}`;
}

function dayLabel(dt: Date): string {
  return `${DAYS[dt.getDay() === 0 ? 6 : dt.getDay() - 1]}, ${dt.getDate()} ${MONTHS[dt.getMonth()]}`;
}

// ─── Meter → column mapping (sama logika dengan GraphManageBerth) ─────────────
function buildMeterBoundaries(meters: number[]): number[] {
  const bounds: number[] = [];
  bounds.push(meters[0] - (meters[1] - meters[0]) / 2);
  for (let i = 0; i < meters.length - 1; i++) {
    bounds.push((meters[i] + meters[i + 1]) / 2);
  }
  bounds.push(meters[meters.length - 1] + (meters[meters.length - 1] - meters[meters.length - 2]) / 2);
  return bounds;
}

function meterToCol(meter: number, bounds: number[]): number {
  for (let i = 0; i < bounds.length - 1; i++) {
    if (meter >= bounds[i] && meter < bounds[i + 1]) return i;
  }
  return bounds.length - 2;
}

function vesselColRange(
  task: TimelineItem,
  berthStartCol: number,
  meters: number[]
): [number, number] {
  const bounds   = buildMeterBoundaries(meters);
  const vesStart = task.startMeter;
  const vesEnd   = task.startMeter + task.vesselLength;
  const startIdx = meterToCol(vesStart, bounds);
  let endIdx     = startIdx;
  for (let i = startIdx; i < meters.length; i++) {
    if (vesEnd > bounds[i]) endIdx = i;
    else break;
  }
  return [
    berthStartCol + startIdx,
    berthStartCol + Math.min(endIdx, meters.length - 1),
  ];
}

/**
 * Slot 6-jam identik dengan GraphManageBerth:
 *   HOURS_PER_ROW = 6, MAX_ROWS = 4
 *   slot 0 = 00-05, slot 1 = 06-11, slot 2 = 12-17, slot 3 = 18-23
 */
function slotRowRange(task: TimelineItem, baseRow: number): [number, number] {
  const ts    = new Date(task.reqStartTs);
  const sh    = ts.getHours() + ts.getMinutes() / 60;
  const sSlot = Math.min(Math.floor(sh / 6), 3);
  const nGangs = Math.min(task.gangNumbers.length, 4 - sSlot);
  const eSlot  = Math.min(sSlot + nGangs - 1, 3);
  return [baseRow + sSlot, baseRow + eSlot];
}

// ─── Safe merge ───────────────────────────────────────────────────────────────
function safeMerge(
  ws: ExcelJS.Worksheet,
  fr: number, fc: number, lr: number, lc: number
): void {
  if (fr === lr && fc === lc) return;
  const toRemove: string[] = [];
  ws.model.merges?.forEach((m: string) => {
    const match = m.match(/([A-Z]+)(\d+):([A-Z]+)(\d+)/);
    if (!match) return;
    const mc1 = ws.getCell(match[1] + match[2]).col;
    const mr1 = parseInt(match[2]);
    const mc2 = ws.getCell(match[3] + match[4]).col;
    const mr2 = parseInt(match[4]);
    if (mr1 <= lr && mr2 >= fr && Number(mc1) <= lc && Number(mc2) >= fc) {
      toRemove.push(m);
    }
  });
  toRemove.forEach(r => { try { ws.unMergeCells(r); } catch (_) { /* ignore */ } });
  try { ws.mergeCells(fr, fc, lr, lc); } catch (_) { /* ignore */ }
}

// ─── Apply vessel cell ─────────────────────────────────────────────────────────
function applyVesselCell(
  ws: ExcelJS.Worksheet,
  fr: number, fc: number, lr: number, lc: number,
  task: TimelineItem
): void {
  const ts    = new Date(task.reqStartTs);
  const te    = new Date(task.reqEndTs);
  const dur   = (te.getTime() - ts.getTime()) / 3_600_000;
  const durH  = Math.floor(dur);
  const durM  = Math.round((dur - durH) * 60);
  const durS  = durM ? `${durH}h ${String(durM).padStart(2,"0")}m` : `${durH}h`;
  const gangs = task.gangNumbers.join("+");
  const nRows = lr - fr + 1;

  // Konten multi-baris — identik logika PDF
  const lines: string[] = [task.vesName, `${fmtDT(ts)} → ${fmtDT(te)}`];
  if (nRows >= 3) lines.push(`${task.portCode}  |  Gangs: ${gangs}  |  ${durS}`);
  if (nRows >= 4) lines.push(`Status: ${task.status}  |  Dir: ${task.direction ?? "-"}`);

  safeMerge(ws, fr, fc, lr, lc);

  const cell      = ws.getCell(fr, fc);
  cell.value      = lines.join("\n");
  cell.font       = fnt(false, 8, P.black);
  cell.fill       = solid(P.pureWhite);
  cell.alignment  = aln("left", "top", true);

  // Stripe kiri berwarna sesuai status (simulasi stripe warna GraphManageBerth)
  const stripeClr = STRIPE_COLOR[task.status] ?? P.stripe;
  cell.border = {
    top:    sd("medium", "FFB0B0B0"),
    bottom: sd("medium", "FFB0B0B0"),
    left:   sd("thick",  stripeClr),
    right:  sd("medium", "FFB0B0B0"),
  };
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 1 — Berth Graph
// ══════════════════════════════════════════════════════════════════════════════
function buildGraphSheet(
  ws: ExcelJS.Worksheet,
  tasks: TimelineItem[],
  berths: string[],
  startDate: Date,
  numDays: number,
  config: PrintConfig
): void {
  ws.properties.showGridLines = false;

  interface BerthLayout { berth: string; startCol: number; meters: number[] }
  const berthLayouts: BerthLayout[] = [];
  let col = 2;
  for (const b of berths) {
    const meters = DOCK_METERS[b] ?? [];
    berthLayouts.push({ berth: b, startCol: col, meters });
    col += meters.length;
  }
  const TC = col - 1;

  // Column widths
  ws.getColumn(1).width = 11;
  for (const bl of berthLayouts) {
    for (let i = 0; i < bl.meters.length; i++) {
      ws.getColumn(bl.startCol + i).width = 4.8;
    }
  }

  // Row 1: Header utama
  ws.getRow(1).height = 26;
  ws.mergeCells(1, 1, 1, TC);
  const r1 = ws.getRow(1).getCell(1);
  r1.value     = "Terminal 1  |  Terminal Berthing";
  r1.font      = fnt(true, 13, P.white);
  r1.fill      = solid(P.primary);
  r1.alignment = aln("left", "middle");

  // Row 2: Sub-header
  ws.getRow(2).height = 14;
  ws.mergeCells(2, 1, 2, TC);
  const r2 = ws.getRow(2).getCell(1);
  r2.value     = `Berth Graph  ·  Actual Visits          FROM: ${config.fromDate} ${config.fromTime}          TO: ${config.toDate} ${config.toTime}`;
  r2.font      = fnt(false, 8, P.light);
  r2.fill      = solid(P.secondary);
  r2.alignment = aln("left", "middle");

  // Row 3: Accent bar
  ws.getRow(3).height = 3;
  ws.mergeCells(3, 1, 3, TC);
  ws.getRow(3).getCell(1).fill = solid(P.accent);

  // Row 4: Berth name headers
  ws.getRow(4).height = 20;
  ws.getRow(4).getCell(1).fill = solid(P.primary);
  berthLayouts.forEach((bl, bi) => {
    const sc = bl.startCol;
    const ec = sc + bl.meters.length - 1;
    if (sc !== ec) ws.mergeCells(4, sc, 4, ec);
    const c     = ws.getRow(4).getCell(sc);
    c.value     = bl.berth;
    c.font      = fnt(true, 10, "FFFFFFFF");
    c.fill      = solid(BERTH_HDR_COLORS[bi % BERTH_HDR_COLORS.length]);
    c.alignment = aln("center", "middle");
    c.border    = { left: sd("medium","FF404060"), right: sd("medium","FF404060"), top: sd("thin","FF505060"), bottom: sd("thin","FF505060") };
  });

  // Row 5: Meter sub-headers
  ws.getRow(5).height = 14;
  const mLbl = ws.getRow(5).getCell(1);
  mLbl.value = "m →"; mLbl.font = fnt(false, 7, P.light); mLbl.fill = solid(P.primary); mLbl.alignment = aln("right","middle");

  for (const bl of berthLayouts) {
    for (let i = 0; i < bl.meters.length; i++) {
      const c     = ws.getRow(5).getCell(bl.startCol + i);
      c.value     = bl.meters[i];
      c.font      = fnt(false, 7, P.light);
      c.fill      = solid(P.secondary);
      c.alignment = aln("center", "middle");
      c.border    = {
        left:   sd(i === 0                    ? "medium" : "dotted", "FF606060"),
        right:  sd(i === bl.meters.length - 1 ? "medium" : "dotted", "FF606060"),
        top:    sd("thin", "FF505050"),
        bottom: sd("thin", "FF505050"),
      };
    }
  }

  ws.views = [{ state: "frozen", xSplit: 1, ySplit: 5, activeCell: "B6", showGridLines: false }];

  // Pre-index tasks by (berth, date)
  const taskIndex = new Map<string, TimelineItem[]>();
  for (const t of tasks) {
    const d = new Date(t.reqStartTs);
    d.setHours(0, 0, 0, 0);
    const key = `${t.kdTo}|${d.getTime()}`;
    if (!taskIndex.has(key)) taskIndex.set(key, []);
    taskIndex.get(key)!.push(t);
  }

  // Day rows
  const SLOT_H = 26;
  let curRow = 6;

  for (let di = 0; di < numDays; di++) {
    const dayDate = new Date(addDays(startDate, di));
    dayDate.setHours(0, 0, 0, 0);
    const isAlt   = di % 2 === 1;
    const dayBg   = isAlt ? "FF464646" : P.primary;
    const baseRow = curRow;

    for (let si = 0; si < 4; si++) ws.getRow(baseRow + si).height = SLOT_H;

    // Label hari (merged 4 sub-rows, rotated)
    ws.mergeCells(baseRow, 1, baseRow + 3, 1);
    const dc     = ws.getRow(baseRow).getCell(1);
    dc.value     = dayLabel(dayDate);
    dc.font      = fnt(true, 9, P.white);
    dc.fill      = solid(dayBg);
    dc.alignment = aln("center", "middle", false, 90);
    dc.border    = { top: sd("medium","FF303030"), bottom: sd("medium","FF303030"), left: sd("medium","FF303030"), right: sd("thin","FF808080") };

    // Background cells
    for (let si = 0; si < 4; si++) {
      const row = baseRow + si;
      for (const bl of berthLayouts) {
        for (let ci = 0; ci < bl.meters.length; ci++) {
          const cellCol = bl.startCol + ci;
          const cell    = ws.getRow(row).getCell(cellCol);
          const bg      = cellCol % 2 === 0 ? "FFFAFAFA" : "FFF2F4F6";
          const isFirst = ci === 0;
          const isLast  = ci === bl.meters.length - 1;
          const isSlot0 = si === 0;
          const isSlot3 = si === 3;
          cell.fill      = solid(bg);
          cell.alignment = aln("left", "top", true);
          cell.border    = {
            left:   sd(isFirst ? "medium" : "dotted", "FFD0D0D0"),
            right:  sd(isLast  ? "medium" : "dotted", "FFD0D0D0"),
            top:    sd(isSlot0 ? "medium" : "dashed",  "FFCCCCCC"),
            bottom: sd(isSlot3 ? "medium" : "dashed",  "FFCCCCCC"),
          };
        }
      }
    }

    // Vessel tasks + gap indicators per berth
    for (const bl of berthLayouts) {
      const key      = `${bl.berth}|${dayDate.getTime()}`;
      const dayTasks = (taskIndex.get(key) ?? []).slice().sort((a, b) => a.startMeter - b.startMeter);

      // Gap indicators
      for (let i = 0; i < dayTasks.length - 1; i++) {
        const lt  = dayTasks[i];
        const rt  = dayTasks[i + 1];
        const gap = rt.startMeter - (lt.startMeter + lt.vesselLength);
        if (gap <= 0) continue;

        const ltStartMs = new Date(lt.reqStartTs).getTime();
        const ltEndMs   = new Date(lt.reqEndTs).getTime();
        const rtStartMs = new Date(rt.reqStartTs).getTime();
        const rtEndMs   = new Date(rt.reqEndTs).getTime();
        if (ltStartMs >= rtEndMs || rtStartMs >= ltEndMs) continue;

        const [, ltLastCol] = vesselColRange(lt, bl.startCol, bl.meters);
        const [rtFirstCol]  = vesselColRange(rt, bl.startCol, bl.meters);
        const gapSpan       = rtFirstCol - ltLastCol - 1;
        if (gapSpan < 1) continue;

        const gapFc = ltLastCol + 1;
        const gapLc = rtFirstCol - 1;

        const [ltFr, ltLr]  = slotRowRange(lt, baseRow);
        const [rtFr, rtLr]  = slotRowRange(rt, baseRow);
        const overlapTop    = Math.max(ltFr, rtFr);
        const overlapBot    = Math.min(ltLr, rtLr);
        const gapRow        = overlapTop <= overlapBot
          ? Math.floor((overlapTop + overlapBot) / 2)
          : Math.floor((ltFr + ltLr + rtFr + rtLr) / 4);

        safeMerge(ws, gapRow, gapFc, gapRow, gapLc);
        const gapCell = ws.getRow(gapRow).getCell(gapFc);
        gapCell.value = {
          richText: [
            { font: { name:"Arial", bold:true, size:7.5, color:{ argb:"FF1E1E1E" } }, text: "\u25C4 " },
            { font: { name:"Arial", bold:true, size:8,   color:{ argb:"FF1A1A2E" } }, text: `${Math.round(gap)} m` },
            { font: { name:"Arial", bold:true, size:7.5, color:{ argb:"FF1E1E1E" } }, text: " \u25BA" },
          ],
        };
        gapCell.alignment = aln("center", "middle");
        gapCell.fill      = solid("FFFFFDE7");
        gapCell.border    = {
          left:   { style: "medium", color: { argb: "FF404040" } },
          right:  { style: "medium", color: { argb: "FF404040" } },
          top:    { style: "thin",   color: { argb: "FFCCCCCC" } },
          bottom: { style: "thin",   color: { argb: "FFCCCCCC" } },
        };
      }

      // Vessel boxes
      for (const task of dayTasks) {
        const [fc, lc] = vesselColRange(task, bl.startCol, bl.meters);
        const [fr, lr] = slotRowRange(task, baseRow);
        applyVesselCell(ws, fr, fc, lr, lc, task);
      }
    }

    // Separator row
    curRow = baseRow + 4;
    ws.getRow(curRow).height = 3;
    ws.mergeCells(curRow, 1, curRow, TC);
    ws.getRow(curRow).getCell(1).fill = solid(P.primary);
    curRow++;
  }

  // Footer
  ws.getRow(curRow).height = 14;
  ws.mergeCells(curRow, 1, curRow, TC);
  const fc = ws.getRow(curRow).getCell(1);
  fc.value     = `Generated: ${new Date().toLocaleString()}   |   Terminal 1  —  EAGLE Window Berthing`;
  fc.font      = fnt(false, 8, P.secondary, true);
  fc.fill      = solid(P.pureWhite);
  fc.alignment = aln("right", "middle");

  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };
  ws.headerFooter.oddHeader = "&C&B Terminal 1 — Berth Graph";
  ws.headerFooter.oddFooter = "&L&8EAGLE Window Berthing&R&8Page &P of &N";
  ws.pageSetup.printTitlesRow = "1:5";
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 2 — Vessel Detail List
// ══════════════════════════════════════════════════════════════════════════════
function buildDetailSheet(
  ws: ExcelJS.Worksheet,
  tasks: TimelineItem[],
  config: PrintConfig
): void {
  ws.properties.showGridLines = false;

  type Col = { lbl: string; w: number; al: ExcelJS.Alignment["horizontal"]; bold?: boolean };
  const COLS: Col[] = [
    { lbl:"No.",         w:5,  al:"center"           },
    { lbl:"Vessel Name", w:26, al:"left",  bold:true  },
    { lbl:"ETB (Start)", w:20, al:"left"              },
    { lbl:"ETD (End)",   w:20, al:"left"              },
    { lbl:"Berth",       w:18, al:"left"              },
    { lbl:"Port Code",   w:16, al:"left"              },
    { lbl:"Status",      w:13, al:"center"            },
    { lbl:"Dir",         w:6,  al:"center"            },
    { lbl:"Service",     w:20, al:"left"              },
    { lbl:"Moves",       w:9,  al:"right"             },
    { lbl:"Moves Plan",  w:9,  al:"right"             },
    { lbl:"Depth",       w:8,  al:"right"             },
    { lbl:"BMPH",        w:8,  al:"right"             },
    { lbl:"CMPH",        w:8,  al:"right"             },
    { lbl:"Draft A/D",   w:12, al:"center"            },
    { lbl:"Crane",       w:8,  al:"right"             },
    { lbl:"Company",     w:22, al:"left"              },
  ];
  const NC = COLS.length;
  COLS.forEach((c, i) => { ws.getColumn(i + 1).width = c.w; });

  const sorted = [...tasks].sort(
    (a, b) => new Date(a.reqStartTs).getTime() - new Date(b.reqStartTs).getTime()
  );

  // Banner rows
  ws.getRow(1).height = 26;
  ws.mergeCells(1, 1, 1, NC);
  Object.assign(ws.getRow(1).getCell(1), {
    value: `VESSEL DETAIL LIST  —  Total: ${sorted.length} vessels`,
    font: fnt(true, 13, P.white), fill: solid(P.primary), alignment: aln("left","middle"),
  });

  ws.getRow(2).height = 14;
  ws.mergeCells(2, 1, 2, NC);
  Object.assign(ws.getRow(2).getCell(1), {
    value: `From: ${config.fromDate} ${config.fromTime}   →   To: ${config.toDate} ${config.toTime}`,
    font: fnt(false, 8, P.light, true), fill: solid(P.secondary), alignment: aln("left","middle"),
  });

  ws.getRow(3).height = 3;
  ws.mergeCells(3, 1, 3, NC);
  ws.getRow(3).getCell(1).fill = solid(P.accent);

  // Column headers
  ws.getRow(4).height = 20;
  COLS.forEach((col, ci) => {
    const c     = ws.getRow(4).getCell(ci + 1);
    c.value     = col.lbl;
    c.font      = fnt(true, 9, P.white);
    c.fill      = solid(P.primary);
    c.alignment = aln("center", "middle", true);
    c.border    = { ...bdrAll("thin","FF555870"), bottom: sd("medium","FF7090B0") };
  });
  ws.views = [{ state: "frozen", xSplit: 0, ySplit: 4, activeCell: "A5", showGridLines: false }];

  sorted.forEach((task, idx) => {
    const row   = idx + 5;
    ws.getRow(row).height = 17;
    const bg    = idx % 2 === 1 ? "FFEFF6FF" : "FFF9FAFB";
    const stClr = STATUS_BORDER[task.status] ?? "FF888888";
    const draft = (task.arrivalDraft != null && task.departureDraft != null)
      ? `${task.arrivalDraft} / ${task.departureDraft}` : "—";

    const vals: (string | number)[] = [
      idx + 1, task.vesName,
      fmtDT(new Date(task.reqStartTs)), fmtDT(new Date(task.reqEndTs)),
      task.kdTo, task.portCode, task.status,
      task.direction ?? "—",
      task.serviceName ?? task.serviceCode ?? "—",
      task.moves ?? "—", task.movesPlanned ?? "—",
      task.depth ?? "—",
      task.bmph != null ? +task.bmph.toFixed(1) : "—",
      task.cmph ?? "—",
      draft,
      task.craneLift != null ? +task.craneLift.toFixed(1) : "—",
      task.company ?? task.companyCode ?? "—",
    ];

    COLS.forEach((col, ci) => {
      const c      = ws.getRow(row).getCell(ci + 1);
      c.value      = vals[ci];
      c.fill       = solid(bg);
      c.border     = bdrAll("thin", "FFD8D8D8");
      const isStatus = ci === 6;
      const isIdx    = ci === 0;
      if (isStatus) { c.font = fnt(true, 8, stClr);        c.alignment = aln("center","middle"); }
      else if (isIdx){ c.font = fnt(false, 8, P.light);     c.alignment = aln("center","middle"); }
      else           { c.font = fnt(!!col.bold, 8.5, P.black); c.alignment = aln(col.al, "middle"); }
    });
  });

  // Bottom accent border on last row
  const lastRow = sorted.length + 4;
  for (let ci = 1; ci <= NC; ci++) {
    const cell = ws.getRow(lastRow).getCell(ci);
    cell.border = { ...(cell.border as ExcelJS.Borders), bottom: sd("medium", P.accent) };
  }

  ws.pageSetup = { orientation:"landscape", fitToPage:true, fitToWidth:1, paperSize:9 };
  ws.pageSetup.printTitlesRow = "1:4";
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 3 — Gap Distance Table
// ══════════════════════════════════════════════════════════════════════════════
function buildGapSheet(
  ws: ExcelJS.Worksheet,
  tasks: TimelineItem[],
  berths: string[],
  startDate: Date,
  numDays: number,
  config: PrintConfig
): void {
  ws.properties.showGridLines = false;

  interface GapRow {
    berth: string; date: string;
    leftVessel: string; rightVessel: string;
    gapMeters: number; leftEnd: number; rightStart: number;
  }
  const gapRows: GapRow[] = [];

  for (let di = 0; di < numDays; di++) {
    const day = addDays(startDate, di);
    day.setHours(0, 0, 0, 0);
    for (const berth of berths) {
      const bdt = tasks
        .filter(t => {
          const td = new Date(t.reqStartTs);
          td.setHours(0, 0, 0, 0);
          return t.kdTo === berth && td.getTime() === day.getTime();
        })
        .sort((a, b) => a.startMeter - b.startMeter);

      for (let i = 0; i < bdt.length - 1; i++) {
        const lt  = bdt[i];
        const rt  = bdt[i + 1];
        const gap = rt.startMeter - (lt.startMeter + lt.vesselLength);
        if (gap <= 0) continue;
        if (
          new Date(lt.reqStartTs) >= new Date(rt.reqEndTs) ||
          new Date(rt.reqStartTs) >= new Date(lt.reqEndTs)
        ) continue;
        gapRows.push({
          berth,
          date: `${day.getDate()} ${MONTHS[day.getMonth()]} ${day.getFullYear()}`,
          leftVessel: lt.vesName, rightVessel: rt.vesName,
          gapMeters: Math.round(gap),
          leftEnd:   lt.startMeter + lt.vesselLength,
          rightStart: rt.startMeter,
        });
      }
    }
  }

  type GCol = { lbl: string; w: number; al: ExcelJS.Alignment["horizontal"]; bold?: boolean; hl?: boolean };
  const COLS: GCol[] = [
    { lbl:"#",               w:5,  al:"center"              },
    { lbl:"Date",            w:18, al:"left"                 },
    { lbl:"Berth",           w:20, al:"left"                 },
    { lbl:"Vessel (Left)",   w:28, al:"left",  bold:true     },
    { lbl:"End Meter (m)",   w:13, al:"center"               },
    { lbl:"Gap Distance",    w:14, al:"center", bold:true, hl:true },
    { lbl:"Start Meter (m)", w:13, al:"center"               },
    { lbl:"Vessel (Right)",  w:28, al:"left",  bold:true     },
  ];
  const NC = COLS.length;
  COLS.forEach((c, i) => { ws.getColumn(i + 1).width = c.w; });

  ws.getRow(1).height = 26;
  ws.mergeCells(1, 1, 1, NC);
  Object.assign(ws.getRow(1).getCell(1), {
    value: `VESSEL GAP / DISTANCE BETWEEN ADJACENT VESSELS  —  Total: ${gapRows.length} pairs`,
    font: fnt(true, 13, P.white), fill: solid(P.primary), alignment: aln("left","middle"),
  });

  ws.getRow(2).height = 14;
  ws.mergeCells(2, 1, 2, NC);
  Object.assign(ws.getRow(2).getCell(1), {
    value: `From: ${config.fromDate} ${config.fromTime}   →   To: ${config.toDate} ${config.toTime}`,
    font: fnt(false, 8, P.light, true), fill: solid(P.secondary), alignment: aln("left","middle"),
  });

  ws.getRow(3).height = 3;
  ws.mergeCells(3, 1, 3, NC);
  ws.getRow(3).getCell(1).fill = solid(P.accent);

  ws.getRow(4).height = 20;
  COLS.forEach((col, ci) => {
    const c     = ws.getRow(4).getCell(ci + 1);
    c.value     = col.lbl;
    c.font      = fnt(true, 9, P.white);
    c.fill      = solid(P.primary);
    c.alignment = aln("center", "middle", true);
    c.border    = { ...bdrAll("thin","FF555870"), bottom: sd("medium","FF7090B0") };
  });
  ws.views = [{ state:"frozen", xSplit:0, ySplit:4, activeCell:"A5", showGridLines:false }];

  if (!gapRows.length) {
    const c = ws.getRow(5).getCell(1);
    c.value     = "No adjacent vessel gaps found.";
    c.font      = fnt(false, 10, P.light, true);
    c.alignment = aln("center");
    return;
  }

  gapRows.forEach((gr, idx) => {
    const row  = idx + 5;
    ws.getRow(row).height = 17;
    const bg   = idx % 2 === 1 ? "FFEFF6FF" : "FFF9FAFB";
    const vals: (string | number)[] = [
      idx + 1, gr.date, gr.berth,
      gr.leftVessel, gr.leftEnd,
      `${gr.gapMeters} m`,
      gr.rightStart, gr.rightVessel,
    ];
    COLS.forEach((col, ci) => {
      const c     = ws.getRow(row).getCell(ci + 1);
      c.value     = vals[ci];
      c.fill      = solid(col.hl ? "FFDBEAFE" : bg);
      c.border    = bdrAll("thin","FFD8D8D8");
      c.font      = fnt(!!col.bold, 8.5, col.hl ? "FF1D4ED8" : ci === 0 ? P.light : P.black);
      c.alignment = aln(col.al, "middle");
    });
  });

  const lastRow = gapRows.length + 4;
  for (let ci = 1; ci <= NC; ci++) {
    const cell = ws.getRow(lastRow).getCell(ci);
    cell.border = { ...(cell.border as ExcelJS.Borders), bottom: sd("medium", P.accent) };
  }

  ws.pageSetup = { orientation:"landscape", fitToPage:true, fitToWidth:1, paperSize:9 };
  ws.pageSetup.printTitlesRow = "1:4";
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ══════════════════════════════════════════════════════════════════════════════
/**
 * generateBerthExcel
 *
 * @param config  - PrintConfig (fromDate, fromTime, toDate, toTime, berths?)
 * @param tasks   - Opsional. Jika tidak diberikan, menggunakan datadummy.json
 *                  (sama persis dengan GraphManageBerth).
 *                  Anda bisa meneruskan state tasks dari GraphManageBerth:
 *                    generateBerthExcel(config, graphTasks)
 */
export async function generateBerthExcel(
  config: PrintConfig,
  tasks: TimelineItem[] = DEFAULT_TASKS
): Promise<void> {
  // Parse tanggal dari config (format "MM/DD/YYYY")
  const pd = (s?: string): Date => {
    if (!s) return new Date();
    const [m, d, y] = s.split("/").map(Number);
    return new Date(y, m - 1, d);
  };

  const startDate = pd(config.fromDate);
  const endDate   = pd(config.toDate);
  const numDays   = Math.max(1, Math.round(
    (endDate.getTime() - startDate.getTime()) / 86_400_000
  ) + 1);

  // Berths: ambil dari config jika ada, atau gunakan semua berth dari DOCK_METERS
  const berths: string[] = (config as any).berths?.slice(0, 4) ?? Object.keys(DOCK_METERS);

  // Filter tasks ke rentang tanggal yang dipilih
  const daySet = new Set(
    Array.from({ length: numDays }, (_, i) => {
      const d = addDays(startDate, i);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );

  const tir = tasks.filter(t => {
    const td = new Date(t.reqStartTs);
    td.setHours(0, 0, 0, 0);
    return daySet.has(td.getTime());
  });

  // Build workbook
  const wb       = new ExcelJS.Workbook();
  wb.creator     = "Terminal Berthing – EAGLE";
  wb.created     = new Date();
  wb.modified    = new Date();

  const argb = (h: string) => "FF" + h;

  const w1 = wb.addWorksheet("Berth Graphx");
  w1.properties.tabColor = { argb: argb("2C2E33") };
  buildGraphSheet(w1, tir, berths, startDate, numDays, config);

  const w2 = wb.addWorksheet("Vessel Detail");
  w2.properties.tabColor = { argb: argb("1D4ED8") };
  buildDetailSheet(w2, tir, config);

  const w3 = wb.addWorksheet("Gap Distance");
  w3.properties.tabColor = { argb: argb("7C3AED") };
  buildGapSheet(w3, tir, berths, startDate, numDays, config);

  // Download
  const buf  = await wb.xlsx.writeBuffer();
  const blob = new Blob(
    [buf],
    { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }
  );
  const now = new Date();
  const fn  = `BerthGraph_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}_${String(now.getHours()).padStart(2,"0")}${String(now.getMinutes()).padStart(2,"0")}.xlsx`;
  const url = URL.createObjectURL(blob);
  const a   = document.createElement("a");
  a.href = url; a.download = fn; a.click();
  URL.revokeObjectURL(url);
}