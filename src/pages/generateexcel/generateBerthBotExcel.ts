/**
 * generateBerthBotExcel.ts
 *
 * Versi BOTTOM dari Berth Graph Excel:
 *   - Layout SAMA dengan GenerateBerthExcel.ts tetapi header meter/berth
 *     berada di BAWAH baris hari (identik dengan GenerateBerthBottomPDF.ts)
 *
 *   Sheet 1 — "Berth Graph"   : Grid hari × meter berth (Gantt per 6-jam slot)
 *                               DAY ROWS tumbuh dari ATAS ke BAWAH
 *                               METER + BERTH HEADER menempel di BAWAH rows
 *   Sheet 2 — "Vessel Detail" : Tabel vessel
 *   Sheet 3 — "Gap Distance"  : Tabel jarak antar kapal
 *
 * Install: npm install exceljs
 */

import ExcelJS from "exceljs";

// ─── PrintConfig (sama dengan PrintBerth.ts) ─────────────────────────────────
export interface PrintConfig {
  mode?: string;
  fromDate?: string;
  fromTime?: string;
  toDate?: string;
  toTime?: string;
  berths?: string[];
}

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

// ─── Mock Data ────────────────────────────────────────────────────────────────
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

// ─── Color Palette ────────────────────────────────────────────────────────────
const P = {
  primary:   "FF2C2E33",
  secondary: "FF262830",
  light:     "FF888B94",
  white:     "FFE8E9EC",
  pureWhite: "FFFFFFFF",
  black:     "FF1E1E1E",
  accent:    "FF6B7CFF",
};

const BERTH_HDR_COLORS = ["FF1D4ED8","FF0369A1","FF0F766E","FF7C3AED"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS   = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

const DOCK_METERS: Record<string, number[]> = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37,  69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34,  65,  96, 127, 158, 189, 220, 250],
  "Berth South #4": [6, 38,  70, 102, 134, 166, 198, 230, 270],
};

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

// ─── Meter → column helpers ───────────────────────────────────────────────────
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
  return [berthStartCol + startIdx, berthStartCol + Math.min(endIdx, meters.length - 1)];
}

function slotRowRange(task: TimelineItem, baseRow: number): [number, number] {
  const ts    = new Date(task.reqStartTs);
  const sh    = ts.getHours() + ts.getMinutes() / 60;
  const sSlot = Math.min(Math.floor(sh / 6), 3);
  const nGangs= Math.min(task.gangNumbers.length, 4 - sSlot);
  const eSlot = Math.min(sSlot + nGangs - 1, 3);
  return [baseRow + sSlot, baseRow + eSlot];
}

// ─── Safe merge ───────────────────────────────────────────────────────────────
function safeMerge(ws: ExcelJS.Worksheet, fr: number, fc: number, lr: number, lc: number): void {
  if (fr === lr && fc === lc) return;
  const toRemove: string[] = [];
  ws.model.merges?.forEach((m: string) => {
    const match = m.match(/([A-Z]+)(\d+):([A-Z]+)(\d+)/);
    if (!match) return;
    const mc1 = ws.getCell(match[1] + match[2]).col;
    const mr1 = parseInt(match[2]);
    const mc2 = ws.getCell(match[3] + match[4]).col;
    const mr2 = parseInt(match[4]);
    if (mr1 <= lr && mr2 >= fr && Number(mc1) <= lc && Number(mc2) >= fc) toRemove.push(m);
  });
  toRemove.forEach(r => { try { ws.unMergeCells(r); } catch (_) {} });
  try { ws.mergeCells(fr, fc, lr, lc); } catch (_) {}
}

// ─── Apply vessel cell ────────────────────────────────────────────────────────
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
  const lines: string[] = [task.vesName, `${fmtDT(ts)} → ${fmtDT(te)}`];
  if (nRows >= 3) lines.push(`${task.portCode}  |  Gangs: ${gangs}  |  ${durS}`);
  if (nRows >= 4) lines.push(`Status: ${task.status}  |  Dir: ${task.direction ?? "-"}`);
  safeMerge(ws, fr, fc, lr, lc);
  const cell      = ws.getCell(fr, fc);
  cell.value      = lines.join("\n");
  cell.font       = fnt(false, 8, P.black);
  cell.fill       = solid(P.pureWhite);
  cell.alignment  = aln("left", "top", true);
  cell.border     = {
    top:    sd("medium",  "FFB0B0B0"),
    bottom: sd("medium",  "FFB0B0B0"),
    left:   sd("thick",   "FF505050"),
    right:  sd("medium",  "FFB0B0B0"),
  };
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 1 — Berth Graph BOTTOM
// Layout:
//   Row 1-3  : Page header (title, sub-header, accent bar)
//   Row 4+   : Day rows (4 time-slot sub-rows each) — tumbuh ke BAWAH
//   Separator: Thin row antar hari
//   Bottom   : Berth name row + Meter value row (menempel di BAWAH rows)
//   Footer   : Generated timestamp
// ══════════════════════════════════════════════════════════════════════════════
function buildGraphSheetBottom(
  ws: ExcelJS.Worksheet,
  tasks: TimelineItem[],
  berths: string[],
  startDate: Date,
  numDays: number,
  config: PrintConfig
): void {
  ws.properties.showGridLines = false;

  // ── Column layout ─────────────────────────────────────────────────────────
  interface BerthLayout { berth: string; startCol: number; meters: number[] }
  const berthLayouts: BerthLayout[] = [];
  let col = 2;
  for (const b of berths) {
    const meters = DOCK_METERS[b] ?? [];
    berthLayouts.push({ berth: b, startCol: col, meters });
    col += meters.length;
  }
  const TC = col - 1;

  // ── Column widths ─────────────────────────────────────────────────────────
  ws.getColumn(1).width = 11; // Day label column
  for (const bl of berthLayouts) {
    for (let i = 0; i < bl.meters.length; i++) {
      ws.getColumn(bl.startCol + i).width = 4.8;
    }
  }

  // ── ROW 1: Main header ────────────────────────────────────────────────────
  ws.getRow(1).height = 26;
  ws.mergeCells(1, 1, 1, TC);
  const r1 = ws.getRow(1).getCell(1);
  r1.value     = "Terminal 1  |  Terminal Berthing";
  r1.font      = fnt(true, 13, P.white);
  r1.fill      = solid(P.primary);
  r1.alignment = aln("left", "middle");

  // ── ROW 2: Sub-header ─────────────────────────────────────────────────────
  ws.getRow(2).height = 14;
  ws.mergeCells(2, 1, 2, TC);
  const r2 = ws.getRow(2).getCell(1);
  r2.value     = `Berth Graph  ·  Actual Visits  (BOTTOM)          FROM: ${config.fromDate} ${config.fromTime}          TO: ${config.toDate} ${config.toTime}`;
  r2.font      = fnt(false, 8, P.light);
  r2.fill      = solid(P.secondary);
  r2.alignment = aln("left", "middle");

  // ── ROW 3: Accent bar ─────────────────────────────────────────────────────
  ws.getRow(3).height = 3;
  ws.mergeCells(3, 1, 3, TC);
  ws.getRow(3).getCell(1).fill = solid(P.accent);

  // ─────────────────────────────────────────────────────────────────────────
  // Freeze pane di B4: col 1 (day label) tidak freeze horizontal karena
  // di versi bottom kita freeze baris header saja (baris 1-3)
  ws.views = [{ state: "frozen", xSplit: 1, ySplit: 3, activeCell: "B4", showGridLines: false }];

  // ── Pre-index tasks ───────────────────────────────────────────────────────
  const taskIndex = new Map<string, TimelineItem[]>();
  for (const t of tasks) {
    const d = new Date(t.reqStartTs);
    d.setHours(0, 0, 0, 0);
    const key = `${t.kdTo}|${d.getTime()}`;
    if (!taskIndex.has(key)) taskIndex.set(key, []);
    taskIndex.get(key)!.push(t);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DAY ROWS — tumbuh dari atas ke bawah (mulai row 4)
  // ─────────────────────────────────────────────────────────────────────────
  const SLOT_H = 26;
  let curRow   = 4;

  for (let di = numDays - 1; di >= 0; di--) {
    const dayDate = new Date(addDays(startDate, di));
    dayDate.setHours(0, 0, 0, 0);
    const isAlt   = di % 2 === 1;
    const dayBg   = isAlt ? "FF464646" : P.primary;
    const baseRow = curRow;

    for (let si = 0; si < 4; si++) ws.getRow(baseRow + si).height = SLOT_H;

    // Day label (col 1, merged 4 sub-rows, rotated 90°)
    ws.mergeCells(baseRow, 1, baseRow + 3, 1);
    const dc     = ws.getRow(baseRow).getCell(1);
    dc.value     = dayLabel(dayDate);
    dc.font      = fnt(true, 9, P.white);
    dc.fill      = solid(dayBg);
    dc.alignment = aln("center", "middle", false, 90);
    dc.border    = { top: sd("medium","FF303030"), bottom: sd("medium","FF303030"), left: sd("medium","FF303030"), right: sd("thin","FF808080") };

    // Background grid cells
    for (let si = 0; si < 4; si++) {
      const row = baseRow + si;
      for (const bl of berthLayouts) {
        for (let ci = 0; ci < bl.meters.length; ci++) {
          const cellCol = bl.startCol + ci;
          const cell    = ws.getRow(row).getCell(cellCol);
          const bg      = cellCol % 2 === 0 ? "FFFAFAFA" : "FFF2F4F6";
          const isFirst = ci === 0;
          const isLast  = ci === bl.meters.length - 1;
          cell.fill     = solid(bg);
          cell.alignment= aln("left", "top", true);
          cell.border   = {
            left:   sd(isFirst ? "medium" : "dotted", "FFD0D0D0"),
            right:  sd(isLast  ? "medium" : "dotted", "FFD0D0D0"),
            top:    sd(si === 0 ? "medium" : "dashed", "FFCCCCCC"),
            bottom: sd(si === 3 ? "medium" : "dashed", "FFCCCCCC"),
          };
        }
      }
    }

    // Gap indicators + vessel boxes per berth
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
        const gapFc  = ltLastCol + 1;
        const gapLc  = rtFirstCol - 1;
        const [ltFr, ltLr]  = slotRowRange(lt, baseRow);
        const [rtFr, rtLr]  = slotRowRange(rt, baseRow);
        const overlapTop     = Math.max(ltFr, rtFr);
        const overlapBot     = Math.min(ltLr, rtLr);
        const gapRow         = overlapTop <= overlapBot
          ? Math.floor((overlapTop + overlapBot) / 2)
          : Math.floor((ltFr + ltLr + rtFr + rtLr) / 4);
        safeMerge(ws, gapRow, gapFc, gapRow, gapLc);
        const gapCell    = ws.getRow(gapRow).getCell(gapFc);
        gapCell.value    = {
          richText: [
            { font: { name:"Arial", bold:true, size:7.5, color:{argb:"FF1E1E1E"} }, text: "\u25C4 " },
            { font: { name:"Arial", bold:true, size:8,   color:{argb:"FF1A1A2E"} }, text: `${Math.round(gap)} m` },
            { font: { name:"Arial", bold:true, size:7.5, color:{argb:"FF1E1E1E"} }, text: " \u25BA" },
          ],
        };
        gapCell.alignment = aln("center", "middle");
        gapCell.fill      = solid("FFFFFDE7");
        gapCell.border    = {
          left:   { style:"medium", color:{argb:"FF404040"} },
          right:  { style:"medium", color:{argb:"FF404040"} },
          top:    { style:"thin",   color:{argb:"FFCCCCCC"} },
          bottom: { style:"thin",   color:{argb:"FFCCCCCC"} },
        };
      }

      // Vessel boxes
      for (const task of dayTasks) {
        const [fc, lc] = vesselColRange(task, bl.startCol, bl.meters);
        const [fr, lr] = slotRowRange(task, baseRow);
        applyVesselCell(ws, fr, fc, lr, lc, task);
      }
    }

    // Separator row antara hari (1px, warna primary)
    curRow = baseRow + 4;
    ws.getRow(curRow).height = 3;
    ws.mergeCells(curRow, 1, curRow, TC);
    ws.getRow(curRow).getCell(1).fill = solid(P.primary);
    curRow++;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BOTTOM HEADER — Berth name row + Meter value row
  // Menempel tepat di bawah baris hari terakhir
  // PDF equivalent: drawColHeader() — Meter di ATAS, Nama Berth di BAWAH
  // ─────────────────────────────────────────────────────────────────────────

  // ── BARIS METER (baris ke-1 dari bottom header) ───────────────────────────
  // = PDF bagian ATAS di drawColHeader (angka meter)
  const meterRow = curRow;
  ws.getRow(meterRow).height = 14;

  // Day-label cell untuk meter row
  const mLbl = ws.getRow(meterRow).getCell(1);
  mLbl.value     = "m →";
  mLbl.font      = fnt(false, 7, P.light);
  mLbl.fill      = solid(P.primary);
  mLbl.alignment = aln("right", "middle");
  mLbl.border    = { right: sd("thin","FF808080"), bottom: sd("thin","FF505050"), top: sd("medium","FF303030") };

  for (const bl of berthLayouts) {
    for (let i = 0; i < bl.meters.length; i++) {
      const c = ws.getRow(meterRow).getCell(bl.startCol + i);
      c.value     = bl.meters[i];
      c.font      = fnt(false, 7, P.light);
      c.fill      = solid(P.secondary);
      c.alignment = aln("center", "middle");
      // Titik kecil di bawah angka → simulasi dengan underline
      c.border    = {
        left:   sd(i === 0                    ? "medium" : "dotted", "FF606060"),
        right:  sd(i === bl.meters.length - 1 ? "medium" : "dotted", "FF606060"),
        top:    sd("medium", "FF303030"),   // tebal di atas (batas dengan row hari)
        bottom: sd("thin",   "FF505050"),
      };
    }
  }

  // ── BARIS BERTH NAME (baris ke-2 dari bottom header) ─────────────────────
  // = PDF bagian BAWAH di drawColHeader (nama berth)
  const berthRow = meterRow + 1;
  ws.getRow(berthRow).height = 20;

  // Day-label cell untuk berth row
  const bLbl = ws.getRow(berthRow).getCell(1);
  bLbl.fill   = solid(P.primary);
  bLbl.border = { right: sd("thin","FF808080"), bottom: sd("medium","FF303030"), top: sd("thin","FF505050") };

  berthLayouts.forEach((bl, bi) => {
    const sc = bl.startCol;
    const ec = sc + bl.meters.length - 1;
    if (sc !== ec) ws.mergeCells(berthRow, sc, berthRow, ec);
    const c     = ws.getRow(berthRow).getCell(sc);
    c.value     = bl.berth;
    c.font      = fnt(true, 10, "FFFFFFFF");
    c.fill      = solid(BERTH_HDR_COLORS[bi % BERTH_HDR_COLORS.length]);
    c.alignment = aln("center", "middle");
    c.border    = {
      left:   sd("medium", "FF404060"),
      right:  sd("medium", "FF404060"),
      top:    sd("thin",   "FF505060"),
      bottom: sd("medium", "FF303030"),
    };
  });

  curRow = berthRow + 1;

  // ── Footer ────────────────────────────────────────────────────────────────
  ws.getRow(curRow).height = 14;
  ws.mergeCells(curRow, 1, curRow, TC);
  const fc2    = ws.getRow(curRow).getCell(1);
  fc2.value    = `Generated: ${new Date().toLocaleString()}   |   Terminal 1  —  EAGLE Window Berthing`;
  fc2.font     = fnt(false, 8, P.secondary, true);
  fc2.fill     = solid(P.pureWhite);
  fc2.alignment= aln("right", "middle");

  ws.pageSetup = { orientation:"landscape", fitToPage:true, fitToWidth:1, fitToHeight:0, paperSize:9 };
  ws.headerFooter.oddHeader = "&C&B Terminal 1 — Berth Graph (Bottom)";
  ws.headerFooter.oddFooter = "&L&8EAGLE Window Berthing&R&8Page &P of &N";
  // Print titles: baris 1-3 (header utama), dan baris meter+berth di bawah
  // Catatan: printTitlesRow hanya untuk baris atas, baris bawah tidak bisa di-repeat
  ws.pageSetup.printTitlesRow = "1:3";
}

// ══════════════════════════════════════════════════════════════════════════════
// SHEET 2 — Vessel Detail List
// (identik dengan GenerateBerthExcel.ts)
// ══════════════════════════════════════════════════════════════════════════════
function buildDetailSheet(
  ws: ExcelJS.Worksheet,
  tasks: TimelineItem[],
  config: PrintConfig
): void {
  ws.properties.showGridLines = false;

  type Col = { lbl: string; w: number; al: ExcelJS.Alignment["horizontal"]; bold?: boolean };
  const COLS: Col[] = [
    { lbl:"No.",        w:5,  al:"center"       },
    { lbl:"Vessel Name",w:26, al:"left",bold:true},
    { lbl:"ETB (Start)",w:20, al:"left"          },
    { lbl:"ETD (End)",  w:20, al:"left"          },
    { lbl:"Berth",      w:18, al:"left"          },
    { lbl:"Port Code",  w:16, al:"left"          },
    { lbl:"Status",     w:13, al:"center"        },
    { lbl:"Dir",        w:6,  al:"center"        },
    { lbl:"Service",    w:20, al:"left"          },
    { lbl:"Moves",      w:9,  al:"right"         },
    { lbl:"Moves Plan", w:9,  al:"right"         },
    { lbl:"Depth",      w:8,  al:"right"         },
    { lbl:"BMPH",       w:8,  al:"right"         },
    { lbl:"CMPH",       w:8,  al:"right"         },
    { lbl:"Draft A/D",  w:12, al:"center"        },
    { lbl:"Crane",      w:8,  al:"right"         },
    { lbl:"Company",    w:22, al:"left"          },
  ];
  const NC = COLS.length;
  COLS.forEach((c, i) => { ws.getColumn(i + 1).width = c.w; });

  const STATUS_BORDER: Record<string,string> = {
    "Planned":"FF6B7CFF","Deployed":"FF4CAF50","Not Planned":"FFFF9800","Realized":"FF2196F3","Planning":"FF9C27B0",
  };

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
    c.alignment = aln("center","middle",true);
    c.border = { ...bdrAll("thin","FF555870"), bottom: sd("medium","FF7090B0") };
  });
  ws.views = [{ state:"frozen", xSplit:0, ySplit:4, activeCell:"A5", showGridLines:false }];

  sorted.forEach((task, idx) => {
    const row  = idx + 5;
    ws.getRow(row).height = 17;
    const bg   = idx % 2 === 1 ? "FFEFF6FF" : "FFF9FAFB";
    const stClr= STATUS_BORDER[task.status] ?? "FF888888";
    const draft= (task.arrivalDraft != null && task.departureDraft != null)
      ? `${task.arrivalDraft} / ${task.departureDraft}` : "—";
    const vals: (string|number)[] = [
      idx+1, task.vesName,
      fmtDT(new Date(task.reqStartTs)), fmtDT(new Date(task.reqEndTs)),
      task.kdTo, task.portCode, task.status,
      task.direction??"—", task.serviceName??"—",
      task.moves??"—", task.movesPlanned??"—", task.depth??"—",
      task.bmph != null ? +task.bmph.toFixed(1) : "—",
      task.cmph??"—", draft,
      task.craneLift != null ? +task.craneLift.toFixed(1) : "—",
      task.company??"—",
    ];
    COLS.forEach((col, ci) => {
      const c = ws.getRow(row).getCell(ci+1);
      c.value = vals[ci]; c.fill = solid(bg); c.border = bdrAll("thin","FFD8D8D8");
      if (ci===6) { c.font=fnt(true,8,stClr); c.alignment=aln("center","middle"); }
      else if (ci===0) { c.font=fnt(false,8,P.light); c.alignment=aln("center","middle"); }
      else { c.font=fnt(!!col.bold,8.5,P.black); c.alignment=aln(col.al,"middle"); }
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
// SHEET 3 — Gap Distance Table
// (identik dengan GenerateBerthExcel.ts)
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

  for (let di = numDays - 1; di >= 0; di--) {
    const day = addDays(startDate, di);
    day.setHours(0, 0, 0, 0);
    for (const berth of berths) {
      const bdt = tasks
        .filter(t => { const td = new Date(t.reqStartTs); td.setHours(0,0,0,0); return t.kdTo === berth && td.getTime() === day.getTime(); })
        .sort((a, b) => a.startMeter - b.startMeter);
      for (let i = 0; i < bdt.length - 1; i++) {
        const lt  = bdt[i], rt = bdt[i+1];
        const gap = rt.startMeter - (lt.startMeter + lt.vesselLength);
        if (gap <= 0) continue;
        if (new Date(lt.reqStartTs) >= new Date(rt.reqEndTs) ||
            new Date(rt.reqStartTs) >= new Date(lt.reqEndTs)) continue;
        gapRows.push({ berth, date:`${day.getDate()} ${MONTHS[day.getMonth()]} ${day.getFullYear()}`, leftVessel:lt.vesName, rightVessel:rt.vesName, gapMeters:Math.round(gap), leftEnd:lt.startMeter+lt.vesselLength, rightStart:rt.startMeter });
      }
    }
  }

  type GCol = { lbl:string; w:number; al:ExcelJS.Alignment["horizontal"]; bold?:boolean; hl?:boolean };
  const COLS: GCol[] = [
    { lbl:"#",               w:5,  al:"center"           },
    { lbl:"Date",            w:18, al:"left"              },
    { lbl:"Berth",           w:20, al:"left"              },
    { lbl:"Vessel (Left)",   w:28, al:"left",  bold:true  },
    { lbl:"End Meter (m)",   w:13, al:"center"            },
    { lbl:"Gap Distance",    w:14, al:"center",bold:true,hl:true },
    { lbl:"Start Meter (m)", w:13, al:"center"            },
    { lbl:"Vessel (Right)",  w:28, al:"left",  bold:true  },
  ];
  const NC = COLS.length;
  COLS.forEach((c, i) => { ws.getColumn(i+1).width = c.w; });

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
    const c = ws.getRow(4).getCell(ci+1);
    c.value = col.lbl; c.font = fnt(true,9,P.white); c.fill = solid(P.primary);
    c.alignment = aln("center","middle",true);
    c.border = { ...bdrAll("thin","FF555870"), bottom: sd("medium","FF7090B0") };
  });
  ws.views = [{ state:"frozen", xSplit:0, ySplit:4, activeCell:"A5", showGridLines:false }];

  if (!gapRows.length) {
    const c = ws.getRow(5).getCell(1);
    c.value = "No adjacent vessel gaps found."; c.font = fnt(false,10,P.light,true); c.alignment = aln("center");
    return;
  }

  gapRows.forEach((gr, idx) => {
    const row = idx + 5;
    ws.getRow(row).height = 17;
    const bg  = idx % 2 === 1 ? "FFEFF6FF" : "FFF9FAFB";
    const vals: (string|number)[] = [idx+1, gr.date, gr.berth, gr.leftVessel, gr.leftEnd, `${gr.gapMeters} m`, gr.rightStart, gr.rightVessel];
    COLS.forEach((col, ci) => {
      const c = ws.getRow(row).getCell(ci+1);
      c.value = vals[ci]; c.fill = solid(col.hl ? "FFDBEAFE" : bg);
      c.border = bdrAll("thin","FFD8D8D8");
      c.font   = fnt(!!col.bold, 8.5, col.hl ? "FF1D4ED8" : ci===0 ? P.light : P.black);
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
export async function generateBerthBotExcel(
  config: PrintConfig,
  tasks: TimelineItem[] = mockTasks
): Promise<void> {
  const pd = (s?: string): Date => {
    if (!s) return new Date();
    const [m, d, y] = s.split("/").map(Number);
    return new Date(y, m-1, d);
  };

  const startDate = pd(config.fromDate);
  const endDate   = pd(config.toDate);
  const numDays   = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1);

  const berths: string[] = (config as any).berths?.slice(0,4) ?? [
    "Berth East #1", "Berth West #2", "Berth North #3", "Berth South #4",
  ];

  // Filter tasks ke range tanggal
  const daySet = new Set(
    Array.from({ length: numDays }, (_, i) => {
      const d = addDays(startDate, i); d.setHours(0,0,0,0); return d.getTime();
    })
  );
  const tir = tasks.filter(t => {
    const td = new Date(t.reqStartTs); td.setHours(0,0,0,0);
    return daySet.has(td.getTime());
  });

  // Build workbook
  const wb        = new ExcelJS.Workbook();
  wb.creator      = "Terminal Berthing – EAGLE";
  wb.created      = wb.modified = new Date();

  const argb = (h: string) => "FF" + h;

  const w1 = wb.addWorksheet("Berth Graph");
  w1.properties.tabColor = { argb: argb("2C2E33") };
  buildGraphSheetBottom(w1, tir, berths, startDate, numDays, config);

  const w2 = wb.addWorksheet("Vessel Detail");
  w2.properties.tabColor = { argb: argb("1D4ED8") };
  buildDetailSheet(w2, tir, config);

  const w3 = wb.addWorksheet("Gap Distance");
  w3.properties.tabColor = { argb: argb("7C3AED") };
  buildGapSheet(w3, tir, berths, startDate, numDays, config);

  // Download
  const buf  = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const now  = new Date();
  const fn   = `BerthBotGraph_${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}_${String(now.getHours()).padStart(2,"0")}${String(now.getMinutes()).padStart(2,"0")}.xlsx`;
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = fn; a.click();
  URL.revokeObjectURL(url);
}