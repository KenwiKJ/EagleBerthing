/**
 * GenerateBerthLeftExcel.ts
 *
 * Versi KIRI dari GenerateBerthExcel.ts — mengikuti pola generateBerthLeftPDF.ts:
 *
 *   - Kolom berth label (meter) di KIRI grid hari
 *   - Urutan hari: terlama di kiri → terbaru di kanan
 *   - Freeze pane mencakup kolom berth label
 *
 *   Sheet 1 — "Berth Graph"   : Grid hari × meter berth (Gantt per 6-jam slot)
 *   Sheet 2 — "Vessel Detail" : Tabel vessel identik halaman tabel PDF
 *   Sheet 3 — "Gap Distance"  : Tabel jarak antar kapal bersebelahan
 *
 * Install: npm install exceljs
 */

import ExcelJS from "exceljs";
import { PrintConfig } from "../printberth/PrintBerth";

// ─── Interfaces ───────────────────────────────────────────────────────────────
interface TimelineItem {
  id: string; vesName: string; kdTo: string;
  reqStartTs: string; reqEndTs: string; status: string;
  portCode: string; vesselLength: number; startMeter: number;
  gangNumbers: number[]; barPosition: "top" | "bottom";
  company?: string; companyCode?: string; serviceCode?: string;
  serviceName?: string; direction?: string; voyageIn?: string; voyageOut?: string;
  arrivalDraft?: number; departureDraft?: number; moves?: number;
  movesPlanned?: number; depth?: number; bmph?: number; bmphPlanned?: number;
  cmph?: number; craneLift?: number;
}

// ─── Mock Data (identical to PDF) ────────────────────────────────────────────
const mockTasks: TimelineItem[] = [
  { id:"1",  vesName:"Kowloon Kizilirmak", kdTo:"Berth East #1",  reqStartTs:new Date(2026,1,7, 8, 0).toISOString(), reqEndTs:new Date(2026,1,7, 20,0).toISOString(), status:"Planned",    portCode:"S-VOUT66600", vesselLength:180,startMeter:4,  gangNumbers:[3,3,2,2],barPosition:"top",   company:"Kowloon Shipping",      companyCode:"KOW",serviceCode:"SVC7", serviceName:"SERVICE 7",      direction:"E",voyageIn:"VIN", voyageOut:"VIN", arrivalDraft:12.5,departureDraft:13.2,moves:907, movesPlanned:1210,depth:250,bmph:54.6,bmphPlanned:55,cmph:26,craneLift:2.1  },
  { id:"2",  vesName:"MV Sea Breeze",      kdTo:"Berth West #2",  reqStartTs:new Date(2026,1,8, 4, 0).toISOString(), reqEndTs:new Date(2026,1,8, 12,0).toISOString(), status:"Deployed",  portCode:"W2-VES-001",  vesselLength:120,startMeter:40, gangNumbers:[3,2],   barPosition:"bottom",company:"Ocean Maritime",         companyCode:"OCM",serviceCode:"SVC2", serviceName:"PACIFIC LINE",   direction:"W",voyageIn:"V002",voyageOut:"V003",arrivalDraft:10.8,departureDraft:11.5,moves:650, movesPlanned:700, depth:180,bmph:42.5,bmphPlanned:45,cmph:20,craneLift:1.8  },
  { id:"3",  vesName:"MV Blue Wave",       kdTo:"Berth East #1",  reqStartTs:new Date(2026,1,9, 16,0).toISOString(), reqEndTs:new Date(2026,1,10,0, 0).toISOString(), status:"Not Planned",portCode:"E1-VES-002",  vesselLength:90, startMeter:140,gangNumbers:[1],    barPosition:"top",   company:"Blue Sea Lines",        companyCode:"BSL",serviceCode:"SVC9", serviceName:"ATLANTIC EXPRESS",direction:"E",voyageIn:"V100",voyageOut:"V101",arrivalDraft:8.5, departureDraft:9.2, moves:450, movesPlanned:480, depth:150,bmph:35.0,bmphPlanned:38,cmph:18,craneLift:1.5  },
  { id:"4",  vesName:"MV Golden Fish",     kdTo:"Berth North #3", reqStartTs:new Date(2026,1,10,0, 0).toISOString(), reqEndTs:new Date(2026,1,10,20,0).toISOString(), status:"Realized",  portCode:"N3-VES-003",  vesselLength:140,startMeter:30, gangNumbers:[2,3,2,1],barPosition:"bottom",company:"Golden Shipping Co",    companyCode:"GSC",serviceCode:"SVC5", serviceName:"ASIA ROUTE",     direction:"N",voyageIn:"V205",voyageOut:"V206",arrivalDraft:11.0,departureDraft:11.8,moves:780, movesPlanned:820, depth:200,bmph:48.0,bmphPlanned:50,cmph:22,craneLift:1.9  },
  { id:"5",  vesName:"MV Red Coral",       kdTo:"Berth West #2",  reqStartTs:new Date(2026,1,11,12,0).toISOString(), reqEndTs:new Date(2026,1,11,20,0).toISOString(), status:"Planning",  portCode:"W2-VES-004",  vesselLength:100,startMeter:150,gangNumbers:[1,2],   barPosition:"top",   company:"Red Coral Logistics",   companyCode:"RCL",serviceCode:"SVC3", serviceName:"INDIAN OCEAN",   direction:"S",voyageIn:"V310",voyageOut:"V311",arrivalDraft:9.5, departureDraft:10.0,moves:520, movesPlanned:550, depth:165,bmph:38.5,bmphPlanned:40,cmph:19,craneLift:1.6  },
  { id:"6",  vesName:"MV Atlantic Star",   kdTo:"Berth East #1",  reqStartTs:new Date(2026,1,12,8, 0).toISOString(), reqEndTs:new Date(2026,1,13,2, 0).toISOString(), status:"Planned",   portCode:"E1-VES-005",  vesselLength:160,startMeter:67, gangNumbers:[3,3,2],  barPosition:"bottom",company:"Atlantic Carriers",     companyCode:"ATC",serviceCode:"SVC1", serviceName:"TRANS-ATLANTIC", direction:"W",voyageIn:"V450",voyageOut:"V451",arrivalDraft:13.0,departureDraft:13.5,moves:950, movesPlanned:1000,depth:220,bmph:58.0,bmphPlanned:60,cmph:28,craneLift:2.2  },
  { id:"7",  vesName:"Pacific Dream",      kdTo:"Berth South #4", reqStartTs:new Date(2026,1,13,4, 0).toISOString(), reqEndTs:new Date(2026,1,13,20,0).toISOString(), status:"Deployed",  portCode:"S4-VES-006",  vesselLength:200,startMeter:45, gangNumbers:[2,2,3,1],barPosition:"top",   company:"Pacific Dreamline",     companyCode:"PDL",serviceCode:"SVC8", serviceName:"PACIFIC BRIDGE", direction:"E",voyageIn:"V550",voyageOut:"V551",arrivalDraft:14.5,departureDraft:15.0,moves:1100,movesPlanned:1150,depth:280,bmph:65.0,bmphPlanned:68,cmph:32,craneLift:2.5  },
  { id:"8",  vesName:"Ocean Explorer",     kdTo:"Berth North #3", reqStartTs:new Date(2026,1,14,16,0).toISOString(), reqEndTs:new Date(2026,1,15,4, 0).toISOString(), status:"Planning",  portCode:"N3-VES-007",  vesselLength:110,startMeter:140,gangNumbers:[1],     barPosition:"bottom",company:"Ocean Explorers Ltd",   companyCode:"OEL",serviceCode:"SVC4", serviceName:"EXPLORER ROUTE", direction:"N",voyageIn:"V620",voyageOut:"V621",arrivalDraft:10.2,departureDraft:10.8,moves:580, movesPlanned:600, depth:175,bmph:40.0,bmphPlanned:42,cmph:20,craneLift:1.7  },
  { id:"9",  vesName:"Maritime Glory",     kdTo:"Berth West #2",  reqStartTs:new Date(2026,1,15,4, 0).toISOString(), reqEndTs:new Date(2026,1,16,0, 0).toISOString(), status:"Planned",   portCode:"W2-VES-008",  vesselLength:130,startMeter:75, gangNumbers:[2,1,2],  barPosition:"top",   company:"Maritime Glory Inc",    companyCode:"MGI",serviceCode:"SVC6", serviceName:"GLORY ROUTE",    direction:"W",voyageIn:"V720",voyageOut:"V721",arrivalDraft:11.5,departureDraft:12.0,moves:720, movesPlanned:750, depth:190,bmph:45.0,bmphPlanned:47,cmph:21,craneLift:1.85 },
  { id:"10", vesName:"Cargo Master",       kdTo:"Berth South #4", reqStartTs:new Date(2026,1,7, 0, 0).toISOString(), reqEndTs:new Date(2026,1,8, 16,0).toISOString(), status:"Realized",  portCode:"S4-VES-009",  vesselLength:170,startMeter:120,gangNumbers:[3,2,2,1],barPosition:"bottom",company:"Cargo Masters Corp",    companyCode:"CMC",serviceCode:"SVC10",serviceName:"CARGO EXPRESS",  direction:"S",voyageIn:"V820",voyageOut:"V821",arrivalDraft:12.8,departureDraft:13.3,moves:880, movesPlanned:920, depth:240,bmph:52.0,bmphPlanned:55,cmph:24,craneLift:2.0  },
  { id:"11", vesName:"Viking Voyager",     kdTo:"Berth East #1",  reqStartTs:new Date(2026,1,8, 8, 0).toISOString(), reqEndTs:new Date(2026,1,9, 4, 0).toISOString(), status:"Planned",   portCode:"E1-VES-010",  vesselLength:150,startMeter:35, gangNumbers:[2,2],    barPosition:"top",   company:"Viking Lines AS",       companyCode:"VKL",serviceCode:"SVC11",serviceName:"NORTH VIKING",   direction:"N",voyageIn:"V920",voyageOut:"V921",arrivalDraft:11.8,departureDraft:12.3,moves:820, movesPlanned:850, depth:210,bmph:49.0,bmphPlanned:51,cmph:23,craneLift:1.95 },
  { id:"12", vesName:"Eastern Pearl",      kdTo:"Berth North #3", reqStartTs:new Date(2026,1,9, 4, 0).toISOString(), reqEndTs:new Date(2026,1,9, 8, 0).toISOString(), status:"Deployed",  portCode:"N3-VES-011",  vesselLength:95, startMeter:65, gangNumbers:[2],      barPosition:"bottom",company:"Eastern Pearl Shipping",companyCode:"EPS",serviceCode:"SVC12",serviceName:"PEARL ROUTE",    direction:"E",voyageIn:"V101",voyageOut:"V102",arrivalDraft:9.0, departureDraft:9.5, moves:480, movesPlanned:510, depth:155,bmph:36.0,bmphPlanned:38,cmph:17,craneLift:1.55 },
  { id:"13", vesName:"Southern Cross",     kdTo:"Berth South #4", reqStartTs:new Date(2026,1,11,0, 0).toISOString(), reqEndTs:new Date(2026,1,11,20,0).toISOString(), status:"Planning",  portCode:"S4-VES-012",  vesselLength:185,startMeter:80, gangNumbers:[3,3,1,2],barPosition:"top",   company:"Southern Cross Lines",  companyCode:"SCL",serviceCode:"SVC13",serviceName:"SOUTHERN STAR",  direction:"S",voyageIn:"V201",voyageOut:"V202",arrivalDraft:13.5,departureDraft:14.0,moves:980, movesPlanned:1020,depth:260,bmph:60.0,bmphPlanned:62,cmph:29,craneLift:2.3  },
  { id:"14", vesName:"Northern Lights",    kdTo:"Berth West #2",  reqStartTs:new Date(2026,1,13,12,0).toISOString(), reqEndTs:new Date(2026,1,14,4, 0).toISOString(), status:"Planned",   portCode:"W2-VES-013",  vesselLength:145,startMeter:110,gangNumbers:[2,3],    barPosition:"bottom",company:"Northern Lights Co",    companyCode:"NLC",serviceCode:"SVC14",serviceName:"AURORA SERVICE", direction:"N",voyageIn:"V301",voyageOut:"V302",arrivalDraft:11.2,departureDraft:11.7,moves:760, movesPlanned:790, depth:205,bmph:47.0,bmphPlanned:49,cmph:22,craneLift:1.9  },
  { id:"15", vesName:"Sunset Carrier",     kdTo:"Berth North #3", reqStartTs:new Date(2026,1,12,12,0).toISOString(), reqEndTs:new Date(2026,1,12,16,0).toISOString(), status:"Deployed",  portCode:"N3-VES-014",  vesselLength:105,startMeter:175,gangNumbers:[1],      barPosition:"top",   company:"Sunset Carriers Ltd",   companyCode:"SCR",serviceCode:"SVC15",serviceName:"SUNSET EXPRESS", direction:"W",voyageIn:"V401",voyageOut:"V402",arrivalDraft:9.8, departureDraft:10.3,moves:540, movesPlanned:570, depth:170,bmph:39.0,bmphPlanned:41,cmph:19,craneLift:1.65 },
  { id:"16", vesName:"MV Harbor Wind",     kdTo:"Berth East #1",  reqStartTs:new Date(2026,1,7, 6, 0).toISOString(), reqEndTs:new Date(2026,1,7, 18,0).toISOString(), status:"Planned",   portCode:"E1-VES-016",  vesselLength:85, startMeter:210,gangNumbers:[2,2],    barPosition:"bottom",company:"Harbor Wind Lines",      companyCode:"HWL",serviceCode:"SVC16",serviceName:"COASTAL RUN",    direction:"W",voyageIn:"V160",voyageOut:"V161",arrivalDraft:8.2, departureDraft:8.8, moves:390, movesPlanned:420, depth:140,bmph:33.5,bmphPlanned:36,cmph:16,craneLift:1.4  },
];

// ─── Palette ──────────────────────────────────────────────────────────────────
const P = {
  primary:   "FF2C2E33",
  secondary: "FF262830",
  light:     "FF888B94",
  white:     "FFE8E9EC",
  pureWhite: "FFFFFFFF",
  black:     "FF1E1E1E",
  accent:    "FF6B7CFF",
  stripe:    "FF505050",
};

const STATUS_BORDER: Record<string, string> = {
  "Planned":     "FF6B7CFF",
  "Deployed":    "FF4CAF50",
  "Not Planned": "FFFF9800",
  "Realized":    "FF2196F3",
  "Planning":    "FF9C27B0",
};

const DOCK_METERS: Record<string, number[]> = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37,  69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34,  65,  96, 127, 158, 189, 220, 250],
  "Berth South #4": [6, 38,  70, 102, 134, 166, 198, 230, 270],
};

const BERTH_HDR_COLORS = ["FF1D4ED8","FF0369A1","FF0F766E","FF7C3AED"];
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

// ─── Meter → column mapping ───────────────────────────────────────────────────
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

// ─── Vessel cell style ────────────────────────────────────────────────────────
function applyVesselCell(
  ws: ExcelJS.Worksheet,
  fr: number, fc: number, lr: number, lc: number,
  task: TimelineItem
): void {
  const ts  = new Date(task.reqStartTs);
  const te  = new Date(task.reqEndTs);
  const dur = (te.getTime() - ts.getTime()) / 3_600_000;
  const durH = Math.floor(dur);
  const durM = Math.round((dur - durH) * 60);
  const durS = durM ? `${durH}h ${String(durM).padStart(2,"0")}m` : `${durH}h`;
  const gangs = task.gangNumbers.join("+");
  const nRows = lr - fr + 1;
  const lines: string[] = [task.vesName, `${fmtDT(ts)} → ${fmtDT(te)}`];
  if (nRows >= 3) lines.push(`${task.portCode}  |  Gangs: ${gangs}  |  ${durS}`);
  if (nRows >= 4) lines.push(`Status: ${task.status}  |  Dir: ${task.direction ?? "-"}`);

  safeMerge(ws, fr, fc, lr, lc);

  const cell     = ws.getCell(fr, fc);
  cell.value     = lines.join("\n");
  cell.font      = fnt(false, 8, P.black);
  cell.fill      = solid(P.pureWhite);
  cell.alignment = aln("left", "top", true);
  cell.border    = {
    top:    sd("medium",  "FFB0B0B0"),
    bottom: sd("medium",  "FFB0B0B0"),
    left:   sd("thick",   "FF505050"),
    right:  sd("medium",  "FFB0B0B0"),
  };
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 1 — Berth Graph (LEFT variant)
//
// Perbedaan dari versi Top/Right:
//   • Kolom 1..N = berth meter columns (label berth di KIRI)
//   • Kolom N+1.. = hari (terlama kiri → terbaru kanan)
//   • Freeze pane: xSplit = total meter columns (semua berth)
// ══════════════════════════════════════════════════════════════════════════════
function buildGraphSheetLeft(
  ws: ExcelJS.Worksheet,
  tasks: TimelineItem[],
  berths: string[],
  startDate: Date,
  numDays: number,
  config: PrintConfig
): void {
  ws.properties.showGridLines = false;

  // ── Hitung total meter columns untuk semua berth ─────────────────────────
  interface BerthLayout { berth: string; startCol: number; meters: number[] }
  const berthLayouts: BerthLayout[] = [];
  let meterCol = 1;
  for (const b of berths) {
    const meters = DOCK_METERS[b] ?? [];
    berthLayouts.push({ berth: b, startCol: meterCol, meters });
    meterCol += meters.length;
  }
  // meterCol sekarang = kolom pertama hari
  const DAY_START_COL = meterCol;              // kolom pertama hari (1-based)
  const TOTAL_DAY_COLS = numDays;               // 1 kolom per hari (label)
  const TC = DAY_START_COL + TOTAL_DAY_COLS - 1; // kolom terakhir

  // ── Lebar kolom ──────────────────────────────────────────────────────────
  // Meter columns: lebar kecil (sama dengan versi top)
  for (const bl of berthLayouts) {
    for (let i = 0; i < bl.meters.length; i++) {
      ws.getColumn(bl.startCol + i).width = 4.8;
    }
  }
  // Day columns: lebar lebih besar (karena tiap hari = 1 kolom, isi 4 slot vertikal)
  for (let di = 0; di < numDays; di++) {
    ws.getColumn(DAY_START_COL + di).width = 22;
  }

  // ── Row 1: Main header ────────────────────────────────────────────────────
  ws.getRow(1).height = 26;
  ws.mergeCells(1, 1, 1, TC);
  const r1     = ws.getRow(1).getCell(1);
  r1.value     = "Terminal 1  |  Terminal Berthing";
  r1.font      = fnt(true, 13, P.white);
  r1.fill      = solid(P.primary);
  r1.alignment = aln("left", "middle");

  // ── Row 2: Sub-header ─────────────────────────────────────────────────────
  ws.getRow(2).height = 14;
  ws.mergeCells(2, 1, 2, TC);
  const r2     = ws.getRow(2).getCell(1);
  r2.value     = `Berth Graph  ·  Actual Visits          FROM: ${config.fromDate} ${config.fromTime}          TO: ${config.toDate} ${config.toTime}`;
  r2.font      = fnt(false, 8, P.light);
  r2.fill      = solid(P.secondary);
  r2.alignment = aln("left", "middle");

  // ── Row 3: Accent bar ──────────────────────────────────────────────────────
  ws.getRow(3).height = 3;
  ws.mergeCells(3, 1, 3, TC);
  ws.getRow(3).getCell(1).fill = solid(P.accent);

  // ── Row 4: Header baris —
  //    Kiri: nama berth (span meter cols masing-masing) | Kanan: label "DAY / TIME SLOT"
  ws.getRow(4).height = 20;

  // Berth name headers (di kolom meter, kiri)
  berthLayouts.forEach((bl, bi) => {
    const sc = bl.startCol;
    const ec = sc + bl.meters.length - 1;
    if (sc !== ec) ws.mergeCells(4, sc, 4, ec);
    const c      = ws.getRow(4).getCell(sc);
    c.value      = bl.berth;
    c.font       = fnt(true, 10, "FFFFFFFF");
    c.fill       = solid(BERTH_HDR_COLORS[bi % BERTH_HDR_COLORS.length]);
    c.alignment  = aln("center", "middle");
    c.border     = { left: sd("medium","FF404060"), right: sd("medium","FF404060"), top: sd("thin","FF505060"), bottom: sd("thin","FF505060") };
  });

  // Day column headers (di kolom hari, kanan)
  // Urutan: terlama di kiri (di = 0 = startDate), terbaru di kanan
  for (let di = 0; di < numDays; di++) {
    const dayDate = addDays(startDate, di);
    const isAlt   = di % 2 === 1;
    const dayBg   = isAlt ? "FF464646" : P.primary;
    const c       = ws.getRow(4).getCell(DAY_START_COL + di);
    c.value       = dayLabel(dayDate);
    c.font        = fnt(true, 9, P.white);
    c.fill        = solid(dayBg);
    c.alignment   = aln("center", "middle");
    c.border      = { left: sd("medium","FF303030"), right: sd("medium","FF303030"), top: sd("thin","FF505050"), bottom: sd("thin","FF505050") };
  }

  // ── Row 5: Meter value sub-headers (kiri) + time slot labels (kanan) ──────
  ws.getRow(5).height = 14;

  // Meter labels di kolom berth
  for (const bl of berthLayouts) {
    for (let i = 0; i < bl.meters.length; i++) {
      const c      = ws.getRow(5).getCell(bl.startCol + i);
      c.value      = bl.meters[i];
      c.font       = fnt(false, 7, P.light);
      c.fill       = solid(P.secondary);
      c.alignment  = aln("center", "middle");
      c.border     = {
        left:   sd(i === 0                     ? "medium" : "dotted", "FF606060"),
        right:  sd(i === bl.meters.length - 1  ? "medium" : "dotted", "FF606060"),
        top:    sd("thin", "FF505050"),
        bottom: sd("thin", "FF505050"),
      };
    }
  }

  // Time slot label di kolom hari row 5: "00:00 | 06:00 | 12:00 | 18:00"
  for (let di = 0; di < numDays; di++) {
    const c     = ws.getRow(5).getCell(DAY_START_COL + di);
    c.value     = "00:00  ·  06:00  ·  12:00  ·  18:00";
    c.font      = fnt(false, 7, P.light);
    c.fill      = solid(P.secondary);
    c.alignment = aln("center", "middle");
    c.border    = { left: sd("medium","FF606060"), right: sd("medium","FF606060"), top: sd("thin","FF505050"), bottom: sd("thin","FF505050") };
  }

  // ── Freeze pane: semua kolom berth (meter) + 5 baris header ──────────────
  // xSplit = DAY_START_COL - 1 (jumlah kolom yang di-freeze dari kiri)
  ws.views = [{
    state: "frozen",
    xSplit: DAY_START_COL - 1,
    ySplit: 5,
    activeCell: `${colLetter(DAY_START_COL)}6`,
    showGridLines: false,
  }];

  // ── Pre-index tasks by (berth, date) ─────────────────────────────────────
  const taskIndex = new Map<string, TimelineItem[]>();
  for (const t of tasks) {
    const d = new Date(t.reqStartTs);
    d.setHours(0, 0, 0, 0);
    const key = `${t.kdTo}|${d.getTime()}`;
    if (!taskIndex.has(key)) taskIndex.set(key, []);
    taskIndex.get(key)!.push(t);
  }

  // ── Data rows: 1 berth per row-group, 4 sub-baris (slot 00/06/12/18) ─────
  // Layout:
  //   Kolom kiri (meter): isi teks nama meter + warna berth alternating
  //   Kolom kanan (hari): isi vessel gantt per slot
  //
  // Setiap berth = 4 baris (slot) + 1 baris separator
  const SLOT_H = 26;
  let curRow   = 6;

  for (const bl of berthLayouts) {
    const baseRow  = curRow;
    const berthIdx = berthLayouts.indexOf(bl);

    for (let si = 0; si < 4; si++) ws.getRow(baseRow + si).height = SLOT_H;

    // ── Kolom meter kiri: merge 4 slot per kolom meter ──────────────────
    // Setiap kolom meter: merge 4 baris, tampilkan nilai meter + nama berth di kolom pertama
    for (let mi = 0; mi < bl.meters.length; mi++) {
      const colIdx   = bl.startCol + mi;
      const isFirst  = mi === 0;
      const berthBg  = berthIdx % 2 === 0 ? P.primary : "FF34363E";

      // Merge 4 slot rows untuk kolom ini
      ws.mergeCells(baseRow, colIdx, baseRow + 3, colIdx);
      const cell     = ws.getRow(baseRow).getCell(colIdx);

      if (isFirst) {
        // Kolom pertama berth: tampilkan nama berth (rotated) + meter pertama
        cell.value     = `${bl.berth}\n${bl.meters[mi]}`;
        cell.font      = fnt(true, 7, P.white);
        cell.alignment = aln("center", "middle", true, 90);
      } else {
        // Kolom meter berikutnya: tampilkan nilai meter saja
        cell.value     = bl.meters[mi];
        cell.font      = fnt(false, 7, P.light);
        cell.alignment = aln("center", "middle", false, 90);
      }

      cell.fill   = solid(berthBg);
      cell.border = {
        top:    sd(mi === 0 ? "medium" : "thin", "FF404040"),
        bottom: sd("medium", "FF404040"),
        left:   sd(isFirst ? "medium" : "dotted", "FF606060"),
        right:  sd(mi === bl.meters.length - 1 ? "medium" : "dotted", "FF606060"),
      };
    }

    // ── Kolom hari kanan: 4 sub-baris per hari ──────────────────────────
    for (let di = 0; di < numDays; di++) {
      const dayDate = new Date(addDays(startDate, di));
      dayDate.setHours(0, 0, 0, 0);
      const dayCol  = DAY_START_COL + di;
      const isAlt   = di % 2 === 1;

      // Background 4 slot baris untuk hari ini
      for (let si = 0; si < 4; si++) {
        const row   = baseRow + si;
        const cell  = ws.getRow(row).getCell(dayCol);
        const bg    = isAlt ? "FFF5F5F5" : "FFFAFAFA";
        cell.fill   = solid(bg);
        const isS0  = si === 0;
        const isS3  = si === 3;
        cell.border = {
          left:   sd("medium", "FFD0D0D0"),
          right:  sd("medium", "FFD0D0D0"),
          top:    sd(isS0 ? "medium" : "dashed", "FFCCCCCC"),
          bottom: sd(isS3 ? "medium" : "dashed", "FFCCCCCC"),
        };
        // Label waktu di kiri cell tiap slot
        cell.value     = `${String(si * 6).padStart(2,"0")}:00`;
        cell.font      = fnt(false, 7, "FFCCCCCC");
        cell.alignment = aln("left", "top");
      }

      // Tempatkan vessel tasks
      const key      = `${bl.berth}|${dayDate.getTime()}`;
      const dayTasks = (taskIndex.get(key) ?? []).slice().sort((a, b) => a.startMeter - b.startMeter);

      for (const task of dayTasks) {
        const [fr, lr] = slotRowRange(task, baseRow);
        const dayCell  = ws.getCell(fr, dayCol);

        // Merge slot rows untuk vessel ini dalam kolom hari
        if (fr !== lr) safeMerge(ws, fr, dayCol, lr, dayCol);

        const ts    = new Date(task.reqStartTs);
        const te    = new Date(task.reqEndTs);
        const dur   = (te.getTime() - ts.getTime()) / 3_600_000;
        const durH  = Math.floor(dur);
        const durM  = Math.round((dur - durH) * 60);
        const durS  = durM ? `${durH}h ${String(durM).padStart(2,"0")}m` : `${durH}h`;
        const nRows = lr - fr + 1;

        const lines: string[] = [`${fmtDT(ts)}  →  ${fmtDT(te)}`, task.vesName];
        if (nRows >= 3) lines.push(`${task.portCode}  |  Gangs: ${task.gangNumbers.join("+")}  |  ${durS}`);
        if (nRows >= 4) lines.push(`Status: ${task.status}  |  Dir: ${task.direction ?? "-"}`);

        dayCell.value     = lines.join("\n");
        dayCell.font      = fnt(false, 8, P.black);
        dayCell.fill      = solid(P.pureWhite);
        dayCell.alignment = aln("left", "top", true);
        dayCell.border    = {
          top:    sd("medium",  "FFB0B0B0"),
          bottom: sd("medium",  "FFB0B0B0"),
          left:   sd("thick",   "FF505050"),
          right:  sd("medium",  "FFB0B0B0"),
        };
      }

      // Gap indicators dalam kolom hari ini (antar vessel berdasarkan meter)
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

        // Di versi kiri, gap ditampilkan di meter columns (antara dua vessel)
        const [, ltLastCol] = vesselColRange(lt, bl.startCol, bl.meters);
        const [rtFirstCol]  = vesselColRange(rt, bl.startCol, bl.meters);
        const gapFc = ltLastCol + 1;
        const gapLc = rtFirstCol - 1;
        if (gapFc > gapLc) continue;

        const [ltFr, ltLr] = slotRowRange(lt, baseRow);
        const [rtFr, rtLr] = slotRowRange(rt, baseRow);
        const overlapTop    = Math.max(ltFr, rtFr);
        const overlapBot    = Math.min(ltLr, rtLr);
        const gapRow        = overlapTop <= overlapBot
          ? Math.floor((overlapTop + overlapBot) / 2)
          : Math.floor((ltFr + ltLr + rtFr + rtLr) / 4);

        safeMerge(ws, gapRow, gapFc, gapRow, gapLc);
        const gapCell       = ws.getRow(gapRow).getCell(gapFc);
        gapCell.value       = {
          richText: [
            { font: { name:"Arial", bold:true, size:7.5, color:{ argb:"FF1E1E1E" } }, text: "\u25C4 " },
            { font: { name:"Arial", bold:true, size:8,   color:{ argb:"FF1A1A2E" } }, text: `${Math.round(gap)} m` },
            { font: { name:"Arial", bold:true, size:7.5, color:{ argb:"FF1E1E1E" } }, text: " \u25BA" },
          ],
        };
        gapCell.alignment   = aln("center", "middle");
        gapCell.fill        = solid("FFFFFDE7");
        gapCell.border      = {
          left:   { style:"medium", color:{ argb:"FF404040" } },
          right:  { style:"medium", color:{ argb:"FF404040" } },
          top:    { style:"thin",   color:{ argb:"FFCCCCCC" } },
          bottom: { style:"thin",   color:{ argb:"FFCCCCCC" } },
        };
      }
    }

    // Separator row antar berth
    curRow = baseRow + 4;
    ws.getRow(curRow).height = 3;
    ws.mergeCells(curRow, 1, curRow, TC);
    ws.getRow(curRow).getCell(1).fill = solid(P.primary);
    curRow++;
  }

  // Footer
  ws.getRow(curRow).height = 14;
  ws.mergeCells(curRow, 1, curRow, TC);
  const fc     = ws.getRow(curRow).getCell(1);
  fc.value     = `Generated: ${new Date().toLocaleString()}   |   Terminal 1  —  EAGLE Window Berthing`;
  fc.font      = fnt(false, 8, P.secondary, true);
  fc.fill      = solid(P.pureWhite);
  fc.alignment = aln("right", "middle");

  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };
  ws.headerFooter.oddHeader = "&C&B Terminal 1 — Berth Graph (Left)";
  ws.headerFooter.oddFooter = "&L&8EAGLE Window Berthing&R&8Page &P of &N";
  ws.pageSetup.printTitlesColumn = `A:${colLetter(DAY_START_COL - 1)}`;
}

// ─── Helper: kolom index → huruf Excel (A, B, ..., Z, AA, ...) ───────────────
function colLetter(n: number): string {
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 2 — Vessel Detail List (identik dengan versi top)
// ══════════════════════════════════════════════════════════════════════════════
function buildDetailSheet(
  ws: ExcelJS.Worksheet,
  tasks: TimelineItem[],
  config: PrintConfig
): void {
  ws.properties.showGridLines = false;

  type Col = { lbl: string; w: number; al: ExcelJS.Alignment["horizontal"]; bold?: boolean };
  const COLS: Col[] = [
    { lbl:"No.",        w:5,  al:"center"         },
    { lbl:"Vessel Name",w:26, al:"left", bold:true },
    { lbl:"ETB (Start)",w:20, al:"left"            },
    { lbl:"ETD (End)",  w:20, al:"left"            },
    { lbl:"Berth",      w:18, al:"left"            },
    { lbl:"Port Code",  w:16, al:"left"            },
    { lbl:"Status",     w:13, al:"center"          },
    { lbl:"Dir",        w:6,  al:"center"          },
    { lbl:"Service",    w:20, al:"left"            },
    { lbl:"Moves",      w:9,  al:"right"           },
    { lbl:"Moves Plan", w:9,  al:"right"           },
    { lbl:"Depth",      w:8,  al:"right"           },
    { lbl:"BMPH",       w:8,  al:"right"           },
    { lbl:"CMPH",       w:8,  al:"right"           },
    { lbl:"Draft A/D",  w:12, al:"center"          },
    { lbl:"Crane",      w:8,  al:"right"           },
    { lbl:"Company",    w:22, al:"left"            },
  ];
  const NC = COLS.length;
  COLS.forEach((c, i) => { ws.getColumn(i + 1).width = c.w; });

  const sorted = [...tasks].sort((a, b) => new Date(a.reqStartTs).getTime() - new Date(b.reqStartTs).getTime());

  ws.getRow(1).height = 26;
  ws.mergeCells(1, 1, 1, NC);
  Object.assign(ws.getRow(1).getCell(1), { value:`VESSEL DETAIL LIST  —  Total: ${sorted.length} vessels`, font:fnt(true,13,P.white), fill:solid(P.primary), alignment:aln("left","middle") });

  ws.getRow(2).height = 14;
  ws.mergeCells(2, 1, 2, NC);
  Object.assign(ws.getRow(2).getCell(1), { value:`From: ${config.fromDate} ${config.fromTime}   →   To: ${config.toDate} ${config.toTime}`, font:fnt(false,8,P.light,true), fill:solid(P.secondary), alignment:aln("left","middle") });

  ws.getRow(3).height = 3;
  ws.mergeCells(3, 1, 3, NC);
  ws.getRow(3).getCell(1).fill = solid(P.accent);

  ws.getRow(4).height = 20;
  COLS.forEach((col, ci) => {
    const c = ws.getRow(4).getCell(ci + 1);
    c.value = col.lbl; c.font = fnt(true, 9, P.white); c.fill = solid(P.primary);
    c.alignment = aln("center", "middle", true);
    c.border = { ...bdrAll("thin","FF555870"), bottom: sd("medium","FF7090B0") };
  });
  ws.views = [{ state:"frozen", xSplit:0, ySplit:4, activeCell:"A5", showGridLines:false }];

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
      task.direction ?? "—", task.serviceName ?? "—",
      task.moves ?? "—", task.movesPlanned ?? "—", task.depth ?? "—",
      task.bmph != null ? +task.bmph.toFixed(1) : "—",
      task.cmph ?? "—", draft,
      task.craneLift != null ? +task.craneLift.toFixed(1) : "—",
      task.company ?? "—",
    ];
    COLS.forEach((col, ci) => {
      const c  = ws.getRow(row).getCell(ci + 1);
      c.value  = vals[ci];
      c.fill   = solid(bg);
      c.border = bdrAll("thin", "FFD8D8D8");
      if (ci === 6)      { c.font = fnt(true, 8, stClr); c.alignment = aln("center","middle"); }
      else if (ci === 0) { c.font = fnt(false, 8, P.light); c.alignment = aln("center","middle"); }
      else               { c.font = fnt(!!col.bold, 8.5, P.black); c.alignment = aln(col.al, "middle"); }
    });
  });

  const lastRow = sorted.length + 4;
  for (let ci = 1; ci <= NC; ci++) {
    const cell = ws.getRow(lastRow).getCell(ci);
    cell.border = { ...(cell.border as ExcelJS.Borders), bottom: sd("medium", P.accent) };
  }

  ws.pageSetup = { orientation:"landscape", fitToPage:true, fitToWidth:1, paperSize:9 };
  ws.pageSetup.printTitlesRow = "1:4";
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 3 — Gap Distance Table (identik dengan versi top)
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

  interface GapRow { berth:string; date:string; leftVessel:string; rightVessel:string; gapMeters:number; leftEnd:number; rightStart:number; }
  const gapRows: GapRow[] = [];

  for (let di = 0; di < numDays; di++) {
    const day = addDays(startDate, di);
    day.setHours(0, 0, 0, 0);
    for (const berth of berths) {
      const bdt = tasks
        .filter(t => { const td = new Date(t.reqStartTs); td.setHours(0,0,0,0); return t.kdTo === berth && td.getTime() === day.getTime(); })
        .sort((a, b) => a.startMeter - b.startMeter);
      for (let i = 0; i < bdt.length - 1; i++) {
        const lt = bdt[i], rt = bdt[i + 1];
        const gap = rt.startMeter - (lt.startMeter + lt.vesselLength);
        if (gap <= 0) continue;
        if (new Date(lt.reqStartTs) >= new Date(rt.reqEndTs) ||
            new Date(rt.reqStartTs) >= new Date(lt.reqEndTs)) continue;
        gapRows.push({
          berth,
          date: `${day.getDate()} ${MONTHS[day.getMonth()]} ${day.getFullYear()}`,
          leftVessel: lt.vesName, rightVessel: rt.vesName,
          gapMeters: Math.round(gap),
          leftEnd: lt.startMeter + lt.vesselLength, rightStart: rt.startMeter,
        });
      }
    }
  }

  type GCol = { lbl:string; w:number; al:ExcelJS.Alignment["horizontal"]; bold?:boolean; hl?:boolean };
  const COLS: GCol[] = [
    { lbl:"#",               w:5,  al:"center"                  },
    { lbl:"Date",            w:18, al:"left"                     },
    { lbl:"Berth",           w:20, al:"left"                     },
    { lbl:"Vessel (Left)",   w:28, al:"left",   bold:true        },
    { lbl:"End Meter (m)",   w:13, al:"center"                   },
    { lbl:"Gap Distance",    w:14, al:"center", bold:true, hl:true },
    { lbl:"Start Meter (m)", w:13, al:"center"                   },
    { lbl:"Vessel (Right)",  w:28, al:"left",   bold:true        },
  ];
  const NC = COLS.length;
  COLS.forEach((c, i) => { ws.getColumn(i + 1).width = c.w; });

  ws.getRow(1).height = 26;
  ws.mergeCells(1, 1, 1, NC);
  Object.assign(ws.getRow(1).getCell(1), { value:`VESSEL GAP / DISTANCE BETWEEN ADJACENT VESSELS  —  Total: ${gapRows.length} pairs`, font:fnt(true,13,P.white), fill:solid(P.primary), alignment:aln("left","middle") });

  ws.getRow(2).height = 14;
  ws.mergeCells(2, 1, 2, NC);
  Object.assign(ws.getRow(2).getCell(1), { value:`From: ${config.fromDate} ${config.fromTime}   →   To: ${config.toDate} ${config.toTime}`, font:fnt(false,8,P.light,true), fill:solid(P.secondary), alignment:aln("left","middle") });

  ws.getRow(3).height = 3;
  ws.mergeCells(3, 1, 3, NC);
  ws.getRow(3).getCell(1).fill = solid(P.accent);

  ws.getRow(4).height = 20;
  COLS.forEach((col, ci) => {
    const c = ws.getRow(4).getCell(ci + 1);
    c.value = col.lbl; c.font = fnt(true, 9, P.white); c.fill = solid(P.primary);
    c.alignment = aln("center","middle",true);
    c.border = { ...bdrAll("thin","FF555870"), bottom: sd("medium","FF7090B0") };
  });
  ws.views = [{ state:"frozen", xSplit:0, ySplit:4, activeCell:"A5", showGridLines:false }];

  if (!gapRows.length) {
    const c = ws.getRow(5).getCell(1);
    c.value = "No adjacent vessel gaps found."; c.font = fnt(false, 10, P.light, true); c.alignment = aln("center");
    return;
  }

  gapRows.forEach((gr, idx) => {
    const row  = idx + 5;
    ws.getRow(row).height = 17;
    const bg   = idx % 2 === 1 ? "FFEFF6FF" : "FFF9FAFB";
    const vals: (string | number)[] = [idx+1, gr.date, gr.berth, gr.leftVessel, gr.leftEnd, `${gr.gapMeters} m`, gr.rightStart, gr.rightVessel];
    COLS.forEach((col, ci) => {
      const c  = ws.getRow(row).getCell(ci + 1);
      c.value  = vals[ci];
      c.fill   = solid(col.hl ? "FFDBEAFE" : bg);
      c.border = bdrAll("thin","FFD8D8D8");
      c.font   = fnt(!!col.bold, 8.5, col.hl ? "FF1D4ED8" : ci === 0 ? P.light : P.black);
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
export async function generateBerthLeftExcel(
  config: PrintConfig,
  tasks: TimelineItem[] = mockTasks
): Promise<void> {
  const pd = (s?: string): Date => {
    if (!s) return new Date();
    const [m, d, y] = s.split("/").map(Number);
    return new Date(y, m - 1, d);
  };

  const startDate = pd(config.fromDate);
  const endDate   = pd(config.toDate);
  const numDays   = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1);

  const berths: string[] = (config as any).berths?.slice(0, 4) ?? [
    "Berth East #1", "Berth West #2", "Berth North #3", "Berth South #4",
  ];

  const daySet = new Set(
    Array.from({ length: numDays }, (_, i) => {
      const d = addDays(startDate, i); d.setHours(0,0,0,0); return d.getTime();
    })
  );
  const tir = tasks.filter(t => {
    const td = new Date(t.reqStartTs); td.setHours(0,0,0,0);
    return daySet.has(td.getTime());
  });

  const wb        = new ExcelJS.Workbook();
  wb.creator      = "Terminal Berthing – EAGLE";
  wb.created      = wb.modified = new Date();
  const argb      = (h: string) => "FF" + h;

  const w1 = wb.addWorksheet("Berth Graph");
  w1.properties.tabColor = { argb: argb("2C2E33") };
  buildGraphSheetLeft(w1, tir, berths, startDate, numDays, config);

  const w2 = wb.addWorksheet("Vessel Detail");
  w2.properties.tabColor = { argb: argb("1D4ED8") };
  buildDetailSheet(w2, tir, config);

  const w3 = wb.addWorksheet("Gap Distance");
  w3.properties.tabColor = { argb: argb("7C3AED") };
  buildGapSheet(w3, tir, berths, startDate, numDays, config);

  const buf  = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const now  = new Date();
  const fn   = `BerthGraphLeft_${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}_${String(now.getHours()).padStart(2,"0")}${String(now.getMinutes()).padStart(2,"0")}.xlsx`;
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = fn; a.click();
  URL.revokeObjectURL(url);
}