import jsPDF from "jspdf";
import { PrintConfig } from "../printberth/PrintBerth";

// ─── Color Palette ────────────────────────────────────────────────────────────
const C = {
  primary:   [44, 46, 51]    as [number, number, number],
  secondary: [38, 40, 48]    as [number, number, number],
  light:     [136, 139, 148] as [number, number, number],
  white:     [232, 233, 236] as [number, number, number],
  black:     [30, 30, 30]    as [number, number, number],
  accent:    [107, 124, 255] as [number, number, number],
};

// ─── Dock Meter Data ──────────────────────────────────────────────────────────
const dockMeterData: { [key: string]: number[] } = {
  "Berth East #1":  [4, 40, 76, 112, 148, 184, 220, 256, 305],
  "Berth West #2":  [5, 37, 69, 101, 133, 165, 197, 229, 260],
  "Berth North #3": [3, 34, 65, 96,  127, 158, 189, 220, 250],
  "Berth South #4": [6, 38, 70, 102, 134, 166, 198, 230, 270],
};

// ─── Time period labels (6-hour intervals) ────────────────────────────────────
const TIME_PERIODS = ["00:00", "06:00", "12:00", "18:00"];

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

// ─── Mock Task Data ───────────────────────────────────────────────────────────
const mockTasks: TimelineItem[] = [
  { id: "1",  vesName: "Kowloon Kizilirmak", kdTo: "Berth East #1",  reqStartTs: new Date(2026, 1, 7,  8,  0).toISOString(), reqEndTs: new Date(2026, 1, 7,  20, 0).toISOString(), status: "Planned",     portCode: "S-VOUT66600",  vesselLength: 180, startMeter: 4,   gangNumbers: [3,3,2,2],   barPosition: "top",    company: "Kowloon Shipping",       companyCode: "KOW", serviceCode: "SVC7",  serviceName: "SERVICE 7",       direction: "E", voyageIn: "VIN", voyageOut: "VIN", arrivalDraft: 12.5, departureDraft: 13.2, moves: 907,  movesPlanned: 1210, depth: 250, bmph: 54.6, bmphPlanned: 55, cmph: 26, craneLift: 2.1  },
  { id: "2",  vesName: "MV Sea Breeze",       kdTo: "Berth West #2",  reqStartTs: new Date(2026, 1, 8,  4,  0).toISOString(), reqEndTs: new Date(2026, 1, 8,  12, 0).toISOString(), status: "Deployed",    portCode: "W2-VES-001",   vesselLength: 120, startMeter: 40,  gangNumbers: [3,2],       barPosition: "bottom", company: "Ocean Maritime",         companyCode: "OCM", serviceCode: "SVC2",  serviceName: "PACIFIC LINE",    direction: "W", voyageIn: "V002", voyageOut: "V003", arrivalDraft: 10.8, departureDraft: 11.5, moves: 650,  movesPlanned: 700,  depth: 180, bmph: 42.5, bmphPlanned: 45, cmph: 20, craneLift: 1.8  },
  { id: "3",  vesName: "MV Blue Wave",        kdTo: "Berth East #1",  reqStartTs: new Date(2026, 1, 9,  16, 0).toISOString(), reqEndTs: new Date(2026, 1, 10, 0,  0).toISOString(), status: "Not Planned", portCode: "E1-VES-002",   vesselLength: 90,  startMeter: 140, gangNumbers: [1],         barPosition: "top",    company: "Blue Sea Lines",         companyCode: "BSL", serviceCode: "SVC9",  serviceName: "ATLANTIC EXPRESS", direction: "E", voyageIn: "V100", voyageOut: "V101", arrivalDraft: 8.5,  departureDraft: 9.2,  moves: 450,  movesPlanned: 480,  depth: 150, bmph: 35.0, bmphPlanned: 38, cmph: 18, craneLift: 1.5  },
  { id: "4",  vesName: "MV Golden Fish",      kdTo: "Berth North #3", reqStartTs: new Date(2026, 1, 10, 0,  0).toISOString(), reqEndTs: new Date(2026, 1, 10, 20, 0).toISOString(), status: "Realized",    portCode: "N3-VES-003",   vesselLength: 140, startMeter: 30,  gangNumbers: [2,3,2,1],   barPosition: "bottom", company: "Golden Shipping Co",     companyCode: "GSC", serviceCode: "SVC5",  serviceName: "ASIA ROUTE",      direction: "N", voyageIn: "V205", voyageOut: "V206", arrivalDraft: 11.0, departureDraft: 11.8, moves: 780,  movesPlanned: 820,  depth: 200, bmph: 48.0, bmphPlanned: 50, cmph: 22, craneLift: 1.9  },
  { id: "5",  vesName: "MV Red Coral",        kdTo: "Berth West #2",  reqStartTs: new Date(2026, 1, 11, 12, 0).toISOString(), reqEndTs: new Date(2026, 1, 11, 20, 0).toISOString(), status: "Planning",    portCode: "W2-VES-004",   vesselLength: 100, startMeter: 150, gangNumbers: [1,2],       barPosition: "top",    company: "Red Coral Logistics",    companyCode: "RCL", serviceCode: "SVC3",  serviceName: "INDIAN OCEAN",    direction: "S", voyageIn: "V310", voyageOut: "V311", arrivalDraft: 9.5,  departureDraft: 10.0, moves: 520,  movesPlanned: 550,  depth: 165, bmph: 38.5, bmphPlanned: 40, cmph: 19, craneLift: 1.6  },
  { id: "6",  vesName: "MV Atlantic Star",    kdTo: "Berth East #1",  reqStartTs: new Date(2026, 1, 12, 8,  0).toISOString(), reqEndTs: new Date(2026, 1, 13, 2,  0).toISOString(), status: "Planned",     portCode: "E1-VES-005",   vesselLength: 160, startMeter: 67,  gangNumbers: [3,3,2],     barPosition: "bottom", company: "Atlantic Carriers",      companyCode: "ATC", serviceCode: "SVC1",  serviceName: "TRANS-ATLANTIC",  direction: "W", voyageIn: "V450", voyageOut: "V451", arrivalDraft: 13.0, departureDraft: 13.5, moves: 950,  movesPlanned: 1000, depth: 220, bmph: 58.0, bmphPlanned: 60, cmph: 28, craneLift: 2.2  },
  { id: "7",  vesName: "Pacific Dream",       kdTo: "Berth South #4", reqStartTs: new Date(2026, 1, 13, 4,  0).toISOString(), reqEndTs: new Date(2026, 1, 13, 20, 0).toISOString(), status: "Deployed",    portCode: "S4-VES-006",   vesselLength: 200, startMeter: 45,  gangNumbers: [2,2,3,1],   barPosition: "top",    company: "Pacific Dreamline",      companyCode: "PDL", serviceCode: "SVC8",  serviceName: "PACIFIC BRIDGE",  direction: "E", voyageIn: "V550", voyageOut: "V551", arrivalDraft: 14.5, departureDraft: 15.0, moves: 1100, movesPlanned: 1150, depth: 280, bmph: 65.0, bmphPlanned: 68, cmph: 32, craneLift: 2.5  },
  { id: "8",  vesName: "Ocean Explorer",      kdTo: "Berth North #3", reqStartTs: new Date(2026, 1, 14, 16, 0).toISOString(), reqEndTs: new Date(2026, 1, 15, 4,  0).toISOString(), status: "Planning",    portCode: "N3-VES-007",   vesselLength: 110, startMeter: 140, gangNumbers: [1],         barPosition: "bottom", company: "Ocean Explorers Ltd",    companyCode: "OEL", serviceCode: "SVC4",  serviceName: "EXPLORER ROUTE",  direction: "N", voyageIn: "V620", voyageOut: "V621", arrivalDraft: 10.2, departureDraft: 10.8, moves: 580,  movesPlanned: 600,  depth: 175, bmph: 40.0, bmphPlanned: 42, cmph: 20, craneLift: 1.7  },
  { id: "9",  vesName: "Maritime Glory",      kdTo: "Berth West #2",  reqStartTs: new Date(2026, 1, 15, 4,  0).toISOString(), reqEndTs: new Date(2026, 1, 16, 0,  0).toISOString(), status: "Planned",     portCode: "W2-VES-008",   vesselLength: 130, startMeter: 75,  gangNumbers: [2,1,2],     barPosition: "top",    company: "Maritime Glory Inc",     companyCode: "MGI", serviceCode: "SVC6",  serviceName: "GLORY ROUTE",     direction: "W", voyageIn: "V720", voyageOut: "V721", arrivalDraft: 11.5, departureDraft: 12.0, moves: 720,  movesPlanned: 750,  depth: 190, bmph: 45.0, bmphPlanned: 47, cmph: 21, craneLift: 1.85 },
  { id: "10", vesName: "Cargo Master",        kdTo: "Berth South #4", reqStartTs: new Date(2026, 1, 7,  0,  0).toISOString(), reqEndTs: new Date(2026, 1, 8,  16, 0).toISOString(), status: "Realized",    portCode: "S4-VES-009",   vesselLength: 170, startMeter: 120, gangNumbers: [3,2,2,1],   barPosition: "bottom", company: "Cargo Masters Corp",     companyCode: "CMC", serviceCode: "SVC10", serviceName: "CARGO EXPRESS",   direction: "S", voyageIn: "V820", voyageOut: "V821", arrivalDraft: 12.8, departureDraft: 13.3, moves: 880,  movesPlanned: 920,  depth: 240, bmph: 52.0, bmphPlanned: 55, cmph: 24, craneLift: 2.0  },
  { id: "11", vesName: "Viking Voyager",      kdTo: "Berth East #1",  reqStartTs: new Date(2026, 1, 8,  8,  0).toISOString(), reqEndTs: new Date(2026, 1, 9,  4,  0).toISOString(), status: "Planned",     portCode: "E1-VES-010",   vesselLength: 150, startMeter: 35,  gangNumbers: [2,2],       barPosition: "top",    company: "Viking Lines AS",        companyCode: "VKL", serviceCode: "SVC11", serviceName: "NORTH VIKING",    direction: "N", voyageIn: "V920", voyageOut: "V921", arrivalDraft: 11.8, departureDraft: 12.3, moves: 820,  movesPlanned: 850,  depth: 210, bmph: 49.0, bmphPlanned: 51, cmph: 23, craneLift: 1.95 },
  { id: "12", vesName: "Eastern Pearl",       kdTo: "Berth North #3", reqStartTs: new Date(2026, 1, 9,  4,  0).toISOString(), reqEndTs: new Date(2026, 1, 9,  8,  0).toISOString(), status: "Deployed",    portCode: "N3-VES-011",   vesselLength: 95,  startMeter: 65,  gangNumbers: [2],         barPosition: "bottom", company: "Eastern Pearl Shipping", companyCode: "EPS", serviceCode: "SVC12", serviceName: "PEARL ROUTE",     direction: "E", voyageIn: "V101", voyageOut: "V102", arrivalDraft: 9.0,  departureDraft: 9.5,  moves: 480,  movesPlanned: 510,  depth: 155, bmph: 36.0, bmphPlanned: 38, cmph: 17, craneLift: 1.55 },
  { id: "13", vesName: "Southern Cross",      kdTo: "Berth South #4", reqStartTs: new Date(2026, 1, 11, 0,  0).toISOString(), reqEndTs: new Date(2026, 1, 11, 20, 0).toISOString(), status: "Planning",    portCode: "S4-VES-012",   vesselLength: 185, startMeter: 80,  gangNumbers: [3,3,1,2],   barPosition: "top",    company: "Southern Cross Lines",   companyCode: "SCL", serviceCode: "SVC13", serviceName: "SOUTHERN STAR",   direction: "S", voyageIn: "V201", voyageOut: "V202", arrivalDraft: 13.5, departureDraft: 14.0, moves: 980,  movesPlanned: 1020, depth: 260, bmph: 60.0, bmphPlanned: 62, cmph: 29, craneLift: 2.3  },
  { id: "14", vesName: "Northern Lights",     kdTo: "Berth West #2",  reqStartTs: new Date(2026, 1, 13, 12, 0).toISOString(), reqEndTs: new Date(2026, 1, 14, 4,  0).toISOString(), status: "Planned",     portCode: "W2-VES-013",   vesselLength: 145, startMeter: 110, gangNumbers: [2,3],       barPosition: "bottom", company: "Northern Lights Co",     companyCode: "NLC", serviceCode: "SVC14", serviceName: "AURORA SERVICE",  direction: "N", voyageIn: "V301", voyageOut: "V302", arrivalDraft: 11.2, departureDraft: 11.7, moves: 760,  movesPlanned: 790,  depth: 205, bmph: 47.0, bmphPlanned: 49, cmph: 22, craneLift: 1.9  },
  { id: "15", vesName: "Sunset Carrier",      kdTo: "Berth North #3", reqStartTs: new Date(2026, 1, 12, 12, 0).toISOString(), reqEndTs: new Date(2026, 1, 12, 16, 0).toISOString(), status: "Deployed",    portCode: "N3-VES-014",   vesselLength: 105, startMeter: 175, gangNumbers: [1],         barPosition: "top",    company: "Sunset Carriers Ltd",    companyCode: "SCR", serviceCode: "SVC15", serviceName: "SUNSET EXPRESS",  direction: "W", voyageIn: "V401", voyageOut: "V402", arrivalDraft: 9.8,  departureDraft: 10.3, moves: 540,  movesPlanned: 570,  depth: 170, bmph: 39.0, bmphPlanned: 41, cmph: 19, craneLift: 1.65 },
  { id: "16", vesName: "MV Harbor Wind",      kdTo: "Berth East #1",  reqStartTs: new Date(2026, 1, 7,  6,  0).toISOString(), reqEndTs: new Date(2026, 1, 7,  18, 0).toISOString(), status: "Planned",     portCode: "E1-VES-016",   vesselLength: 85,  startMeter: 210, gangNumbers: [2,2],       barPosition: "bottom", company: "Harbor Wind Lines",       companyCode: "HWL", serviceCode: "SVC16", serviceName: "COASTAL RUN",     direction: "W", voyageIn: "V160", voyageOut: "V161", arrivalDraft: 8.2,  departureDraft: 8.8,  moves: 390,  movesPlanned: 420,  depth: 140, bmph: 33.5, bmphPlanned: 36, cmph: 16, craneLift: 1.4  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function formatDayLabel(date: Date): { short: string; date: string } {
  const days   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return {
    short: days[date.getDay()],
    date:  `${date.getDate()} ${months[date.getMonth()]}`,
  };
}

// ─── Gap detection — sort by startMeter (Y axis di BerthLeft) ─────────────────
interface GapPairY {
  topTask:    TimelineItem;
  bottomTask: TimelineItem;
  gapMeters:  number;
}

function detectAdjacentPairsY(berthTasks: TimelineItem[]): GapPairY[] {
  const pairs: GapPairY[] = [];
  const sorted = [...berthTasks].sort((a, b) => a.startMeter - b.startMeter);

  for (let i = 0; i < sorted.length - 1; i++) {
    const top = sorted[i];
    const bot = sorted[i + 1];
    const gap = bot.startMeter - (top.startMeter + top.vesselLength);
    if (gap <= 0) continue;

    const topSMs = new Date(top.reqStartTs).getTime();
    const topEMs = new Date(top.reqEndTs).getTime();
    const botSMs = new Date(bot.reqStartTs).getTime();
    const botEMs = new Date(bot.reqEndTs).getTime();
    if (topSMs >= botEMs || botSMs >= topEMs) continue;

    pairs.push({ topTask: top, bottomTask: bot, gapMeters: Math.round(gap) });
  }
  return pairs;
}

// ─── Gap indicator VERTIKAL (atas-bawah) ─────────────────────────────────────
// Analog penuh dengan drawGapIndicator di generateBerthPDF (horizontal kiri-kanan)
// tapi dirotasi 90°: panah atas-bawah, label di tengah gap vertikal
function drawGapIndicatorY(
  doc: jsPDF,
  gapMeters: number,
  topBoxX: number, topBoxY: number, topBoxW: number, topBoxH: number,
  botBoxX: number, botBoxY: number, botBoxW: number, _botBoxH: number,
): void {
  const yTop = topBoxY + topBoxH;  // batas bawah task atas
  const yBot = botBoxY;            // batas atas task bawah
  const gapH = yBot - yTop;

  if (gapH < 3) return;

  // Posisi X panah: tengah overlap horizontal antar dua box
  const overlapLeft  = Math.max(topBoxX, botBoxX);
  const overlapRight = Math.min(topBoxX + topBoxW, botBoxX + botBoxW);
  const arrowX = overlapRight > overlapLeft
    ? overlapLeft + (overlapRight - overlapLeft) / 2
    : (topBoxX + topBoxW / 2 + botBoxX + botBoxW / 2) / 2;

  const centerY  = yTop + gapH / 2;
  const HEAD_LEN = Math.min(1.5, gapH * 0.15);
  const HEAD_W   = 0.8;
  const TICK_W   = 1.8;

  const CLR: [number, number, number] = [30, 30, 30];

  // Garis vertikal utama
  doc.setDrawColor(...CLR);
  doc.setLineWidth(0.32);
  doc.line(arrowX, yTop, arrowX, yBot);

  // Kepala panah atas (pointing down from top box)
  doc.setFillColor(...CLR);
  doc.triangle(arrowX, yTop, arrowX - HEAD_W, yTop + HEAD_LEN, arrowX + HEAD_W, yTop + HEAD_LEN, "F");

  // Kepala panah bawah (pointing up from bottom box)
  doc.triangle(arrowX, yBot, arrowX - HEAD_W, yBot - HEAD_LEN, arrowX + HEAD_W, yBot - HEAD_LEN, "F");

  // Tick horizontal di atas dan bawah
  doc.setDrawColor(...CLR);
  doc.setLineWidth(0.28);
  doc.line(arrowX - TICK_W / 2, yTop, arrowX + TICK_W / 2, yTop);
  doc.line(arrowX - TICK_W / 2, yBot, arrowX + TICK_W / 2, yBot);

  // Label di tengah gap dengan background putih
  const label  = `${gapMeters} m`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  const labelW = doc.getTextWidth(label) + 1.8;
  const labelH = 3.0;

  doc.setFillColor(255, 255, 255);
  doc.rect(arrowX - labelW / 2, centerY - labelH / 2, labelW, labelH, "F");
  doc.setTextColor(...CLR);
  doc.text(label, arrowX, centerY + 1.0, { align: "center" });
}

// ─── Main Export ──────────────────────────────────────────────────────────────
export function generateBerthRightPDF(config: PrintConfig, tasks: TimelineItem[] = mockTasks): void {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // ── Layout constants ────────────────────────────────────────────────────────
  const MARGIN      = 10;
  const HEADER_H    = 22;
  const SUB_HDR_H   = 8;
  const FOOTER_H    = 10;
  const BERTH_COL_W = 20;
  const COL_HDR_H   = 10;
  const BERTH_ROW_H = 32;
  const INNER_PAD   = 1.0; // padding atas/bawah dalam row (mm)

  // ── Stripe horizontal di atas — IDENTIK generateBerthPDF STRIPE_COLOR ────────
  const STRIPE_H:     number                   = 2.2;
  const STRIPE_COLOR: [number, number, number] = [80, 80, 80];

  // ── Layout time ──────────────────────────────────────────────────────────────
  const HOURS_PER_SLOT = 6;
  const MAX_SLOTS      = 4;

  // ── Date range ──────────────────────────────────────────────────────────────
  const parseDate = (str: string | undefined, fallback: Date): Date => {
    if (!str) return fallback;
    const [m, d, y] = str.split("/").map(Number);
    return new Date(y, m - 1, d);
  };

  const startDate = parseDate(config.fromDate, new Date());
  const endDate   = parseDate(config.toDate,   new Date());
  const msPerDay  = 1000 * 60 * 60 * 24;
  const NUM_DAYS  = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / msPerDay) + 1);
  const allDays   = Array.from({ length: NUM_DAYS }, (_, i) => addDays(startDate, i));

  const dayStarts   = allDays.map(d => { const c = new Date(d); c.setHours(0,0,0,0); return c.getTime(); });
  const validDaySet = new Set(dayStarts);

  const berths: string[] = (config as any).berths?.slice(0, 4) ?? [
    "Berth East #1", "Berth West #2", "Berth North #3", "Berth South #4",
  ];

  // ── Grid dimensions ──────────────────────────────────────────────────────────
  const gridW         = W - MARGIN * 2 - BERTH_COL_W;
  const MIN_SUBCOL_W  = 8;
  const MAX_SUBCOL_W  = 16;
  const maxDaysOnPage = Math.max(1, Math.floor(gridW / (4 * MIN_SUBCOL_W)));
  const subColW       = Math.min(MAX_SUBCOL_W, gridW / (Math.min(maxDaysOnPage, NUM_DAYS) * 4));
  const dayColW       = subColW * 4;
  const gridStartX = MARGIN;

  // ════════════════════════════════════════════════════════════════════════════
  // HELPER: calcTaskPos
  // X = TIME (slot 6 jam), Y = METER (posisi dermaga)
  // IDENTIK dengan calcTaskPos di GraphManageBerthLeft
  // ════════════════════════════════════════════════════════════════════════════
  function calcTaskPos(
    task: TimelineItem,
    minMeter: number,
    maxMeter: number,
    rowY: number,
    dayX: number,
  ): { boxX: number; boxY: number; boxW: number; boxH: number; clampedGangs: number } | null {
    const meterRange = maxMeter - minMeter;
    if (meterRange <= 0) return null;

    // ── Y: METER → posisi vertikal ────────────────────────────────────────
    const usableH      = BERTH_ROW_H - INNER_PAD * 2;
    const buffer7mPct  = (7 / meterRange) * 100;
    const actualTopPct = ((task.startMeter - minMeter) / meterRange) * 100;
    const actualHPct   = (task.vesselLength / meterRange) * 100;

    let adjTopPct = actualTopPct;
    if (adjTopPct - buffer7mPct < 0)               adjTopPct = buffer7mPct;
    if (adjTopPct + actualHPct + buffer7mPct > 100) adjTopPct = 100 - actualHPct - buffer7mPct;
    adjTopPct = Math.max(buffer7mPct, Math.min(adjTopPct, 100 - actualHPct - buffer7mPct));

    const boxY = rowY + INNER_PAD + (adjTopPct / 100) * usableH;
    const boxH = Math.max(4, (actualHPct / 100) * usableH);

    // ── X: TIME → posisi horizontal ──────────────────────────────────────
    const taskStart    = new Date(task.reqStartTs);
    const startHour    = taskStart.getHours() + taskStart.getMinutes() / 60;
    const startSlot    = Math.min(Math.floor(startHour / HOURS_PER_SLOT), MAX_SLOTS - 1);
    const maxSlots     = MAX_SLOTS - startSlot;
    const clampedGangs = Math.min(task.gangNumbers.length, maxSlots);

    const boxX = dayX + startSlot * subColW + 0.5;
    const boxW = Math.max(3, clampedGangs * subColW - 1.0);

    if (boxY + boxH > rowY + BERTH_ROW_H || boxW < 2) return null;

    return { boxX, boxY, boxW, boxH, clampedGangs };
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DRAW: Page header + sub-header
  // ════════════════════════════════════════════════════════════════════════════
  function drawPageHeader(startY: number): number {
    doc.setFillColor(...C.primary);
    doc.rect(0, startY, W, HEADER_H, "F");
    doc.setFillColor(...C.secondary);
    doc.rect(0, startY + HEADER_H, W, 0.8, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...C.white);
    doc.text("Terminal 1  |  Terminal Berthing", MARGIN + 2, startY + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text("Berth Graph  ·  Actual Visits", MARGIN + 2.3, startY + 15);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...C.white);
    doc.text("EAGLE", W - MARGIN, startY + 9, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text("Window Berthing", W - MARGIN, startY + 15.5, { align: "right" });

    const subY = startY + HEADER_H + 0.8;
    doc.setFillColor(...C.secondary);
    doc.rect(0, subY, W, SUB_HDR_H, "F");
    doc.setDrawColor(60, 63, 70);
    doc.setLineWidth(0.3);
    doc.line(0, subY + SUB_HDR_H, W, subY + SUB_HDR_H);

    const infoItems = [
      { label: "MODE", val: config.mode === "actual-table" ? "Actual Table" : "Actual Graph" },
      { label: "FROM", val: `${config.fromDate}  ${config.fromTime}` },
      { label: "TO",   val: `${config.toDate}  ${config.toTime}` },
    ];
    let infoX = MARGIN;
    const infoY = subY + 4.5;
    infoItems.forEach((item, i) => {
      doc.setFont("helvetica", "bold"); doc.setFontSize(6.5); doc.setTextColor(...C.light);
      doc.text(item.label, infoX, infoY);
      const lw = doc.getTextWidth(item.label);
      doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(...C.white);
      doc.text(item.val, infoX + lw + 2, infoY);
      const vw = doc.getTextWidth(item.val);
      infoX += lw + 2 + vw;
      if (i < infoItems.length - 1) {
        const divX = infoX + 5;
        doc.setDrawColor(60, 63, 70); doc.setLineWidth(0.3);
        doc.line(divX, subY + 2, divX, subY + SUB_HDR_H - 2);
        infoX = divX + 5;
      }
    });

    return subY + SUB_HDR_H;
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DRAW: Column headers
  // ════════════════════════════════════════════════════════════════════════════
  function drawColumnHeaders(topY: number, daySlice: Date[]): void {
    // Label berth column sekarang di KANAN
    const berthColX = gridStartX + daySlice.length * dayColW;
    doc.setFillColor(...C.primary);
    doc.rect(berthColX, topY, BERTH_COL_W, COL_HDR_H, "F");
    doc.setFont("helvetica", "normal"); doc.setFontSize(5); doc.setTextColor(...C.light);
    doc.text("BERTH / METER", berthColX + BERTH_COL_W / 2, topY + COL_HDR_H / 2 + 1.5, { align: "center" });

    daySlice.forEach((dayDate, di) => {
      const { short, date } = formatDayLabel(dayDate);
      const dayX = gridStartX + di * dayColW;
      const bg: [number, number, number] = di % 2 === 1 ? [70, 70, 70] : C.primary;
      doc.setFillColor(...bg);
      doc.rect(dayX, topY, dayColW, COL_HDR_H, "F");
      doc.setDrawColor(...C.secondary); doc.setLineWidth(0.4);
      doc.line(dayX, topY, dayX, topY + COL_HDR_H);
      doc.setFont("helvetica", "bold"); doc.setFontSize(6.5); doc.setTextColor(...C.white);
      doc.text(`${short}, ${date}`, dayX + dayColW / 2, topY + COL_HDR_H / 2 + 2, { align: "center" });
    });

    // Garis kanan setelah berth col
    const rightX = berthColX + BERTH_COL_W;
    doc.setDrawColor(...C.secondary); doc.setLineWidth(0.4);
    doc.line(gridStartX, topY, gridStartX, topY + COL_HDR_H);
    doc.line(MARGIN, topY + COL_HDR_H, rightX, topY + COL_HDR_H);
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DRAW: Left berth label panel
  // Meter dots posisi Y menggunakan rumus SAMA dengan calcTaskPos agar sejajar
  // ════════════════════════════════════════════════════════════════════════════
  function drawBerthLabelPanel(berth: string, rowY: number, berthIndex: number, daySliceLen: number): void {
    const meters    = dockMeterData[berth] ?? [0, 100, 200];
    const minMeter  = meters[0];
    const maxMeter  = meters[meters.length - 1];
    const meterRange = maxMeter - minMeter;

    const panelX = gridStartX + daySliceLen * dayColW;

    const nameBg: [number, number, number] = berthIndex % 2 === 0 ? C.primary : [52, 54, 62];
    doc.setFillColor(...nameBg);
    doc.rect(panelX, rowY, BERTH_COL_W, BERTH_ROW_H, "F");

    // ✅ DIBALIK: METER_ZONE di KIRI, NAME_ZONE di KANAN
    const METER_ZONE_W = 12;                          // lebar zona meter (kiri)
    const NAME_ZONE_X  = panelX + METER_ZONE_W;       // zona nama mulai setelah meter
    const NAME_ZONE_W  = BERTH_COL_W - METER_ZONE_W;  // sisa lebar untuk nama
    const dotsX        = panelX + METER_ZONE_W * 0.45; // titik dots di dalam zona meter

    // Nama berth (rotated) — sekarang di KANAN
    doc.setFont("helvetica", "bold"); doc.setFontSize(6.5); doc.setTextColor(...C.white);
    const textW = doc.getTextWidth(berth);
    doc.text(berth, NAME_ZONE_X + NAME_ZONE_W / 2 - 1, rowY + BERTH_ROW_H / 2 - textW / 2, { angle: 270 });

    // Meter dots — sekarang di KIRI
    const usableH = BERTH_ROW_H - INNER_PAD * 2;
    meters.forEach((m) => {
      const rawPct = (m - minMeter) / meterRange;
      const dotY   = rowY + INNER_PAD + rawPct * usableH;

      doc.setFillColor(...C.light);
      doc.circle(dotsX, dotY, 0.65, "F");

      // Label meter di sebelah KANAN dot (bukan kiri)
      doc.setFont("helvetica", "normal"); doc.setFontSize(4.5); doc.setTextColor(...C.light);
      doc.text(String(m), dotsX + 1.8, dotY + 1.3, { align: "left" });
    });
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DRAW: Grid + vessel task boxes
  // ════════════════════════════════════════════════════════════════════════════
  function drawBerthRowGrid(berth: string, rowY: number, daySlice: Date[]): void {
    const meters   = dockMeterData[berth] ?? [0, 300];
    const minMeter = meters[0];
    const maxMeter = meters[meters.length - 1];
    const rightX   = gridStartX + daySlice.length * dayColW;

    // Background white
    doc.setFillColor(...C.white);
    doc.rect(gridStartX, rowY, daySlice.length * dayColW, BERTH_ROW_H, "F");

    // Day dividers + sub-col dashes
    daySlice.forEach((_, di) => {
      const dayX = gridStartX + di * dayColW;
      doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
      doc.line(dayX, rowY, dayX, rowY + BERTH_ROW_H);
      TIME_PERIODS.forEach((_, ti) => {
        if (ti > 0) {
          const subX = dayX + ti * subColW;
          doc.setDrawColor(...C.light); doc.setLineWidth(0.12);
          doc.setLineDashPattern([0.6, 0.6], 0);
          doc.line(subX, rowY, subX, rowY + BERTH_ROW_H);
          doc.setLineDashPattern([], 0);
        }
      });
    });
    doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
    doc.line(rightX, rowY, rightX, rowY + BERTH_ROW_H);

    // ── Task boxes per day ─────────────────────────────────────────────────
    daySlice.forEach((dayDate, di) => {
      const dayStart = new Date(dayDate); dayStart.setHours(0,0,0,0);
      const dayStartMs = dayStart.getTime();
      const dayX       = gridStartX + di * dayColW;

      const berthDayTasks = tasks.filter((t) => {
        if (t.kdTo !== berth) return false;
        const td = new Date(t.reqStartTs); td.setHours(0,0,0,0);
        return td.getTime() === dayStartMs;
      });

      const taskBoxMap = new Map<string, { boxX: number; boxY: number; boxW: number; boxH: number }>();

      berthDayTasks.forEach((task) => {
        const pos = calcTaskPos(task, minMeter, maxMeter, rowY, dayX);
        if (!pos) return;

        const { boxX, boxY, boxW, boxH } = pos;
        taskBoxMap.set(task.id, { boxX, boxY, boxW, boxH });

        const taskStart = new Date(task.reqStartTs);
        const taskEnd   = new Date(task.reqEndTs);
        const fmtT = (d: Date) =>
          `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;

        // 1. White fill rounded
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(boxX, boxY, boxW, boxH, 0.6, 0.6, "F");

        // 2. Stripe abu HORIZONTAL di atas (bukan vertikal)
        //    Identik STRIPE_COLOR generateBerthPDF, tapi horizontal
        doc.setFillColor(...STRIPE_COLOR);
        doc.rect(boxX, boxY, boxW, STRIPE_H, "F");
        // Kembalikan rounded pada corner kiri-atas dan kanan-atas
        doc.setFillColor(255, 255, 255);
        doc.rect(boxX,              boxY, 1.0, 0.8, "F");
        doc.rect(boxX + boxW - 1.0, boxY, 1.0, 0.8, "F");
        doc.setFillColor(...STRIPE_COLOR);
        doc.roundedRect(boxX, boxY, boxW, STRIPE_H + 0.6, 0.6, 0.6, "F");
        doc.setFillColor(255, 255, 255);
        doc.rect(boxX, boxY + STRIPE_H, boxW, 0.6, "F"); // flatten bagian bawah stripe

        // 3. Border abu tipis
        doc.setDrawColor(190, 190, 190); doc.setLineWidth(0.18);
        doc.roundedRect(boxX, boxY, boxW, boxH, 0.6, 0.6, "S");

        // 4. Teks konten (identik threshold generateBerthPDF)
        const textX  = boxX + 2.0;
        const maxTW  = boxW - 2.5;
        if (maxTW < 2) return;

        let textYp = boxY + STRIPE_H + 4.0;

        // Vessel name — bold, fontSize 7
        doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(30, 30, 30);
        let vname = task.vesName;
        while (vname.length > 1 && doc.getTextWidth(vname) > maxTW) vname = vname.slice(0, -1);
        if (vname !== task.vesName) vname += "…";
        doc.text(vname, textX, textYp);
        textYp += 4.5;

        // Waktu start–end (boxH > 10)
        if (boxH > 10 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.setTextColor(90, 90, 90);
          doc.text(`${fmtT(taskStart)} - ${fmtT(taskEnd)}`, textX, textYp);
          textYp += 4.0;
        }

        // Berth (boxH > 18)
        if (boxH > 18 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.setTextColor(100, 100, 100);
          doc.text(task.kdTo, textX, textYp);
          textYp += 4.0;
        }

        // Port code (boxH > 26)
        if (boxH > 26 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.setTextColor(100, 100, 100);
          doc.text(task.portCode, textX, textYp);
        }
      });

      // ── Gap indicators VERTIKAL ─────────────────────────────────────────
      if (berthDayTasks.length >= 2) {
        const gapPairs = detectAdjacentPairsY(berthDayTasks);
        gapPairs.forEach((gp) => {
          const topBox = taskBoxMap.get(gp.topTask.id);
          const botBox = taskBoxMap.get(gp.bottomTask.id);
          if (!topBox || !botBox) return;
          drawGapIndicatorY(
            doc, gp.gapMeters,
            topBox.boxX, topBox.boxY, topBox.boxW, topBox.boxH,
            botBox.boxX, botBox.boxY, botBox.boxW, botBox.boxH,
          );
        });
      }
    });

    // Bottom border
    doc.setDrawColor(...C.secondary); doc.setLineWidth(0.4);
    doc.line(MARGIN, rowY + BERTH_ROW_H, gridStartX + daySlice.length * dayColW, rowY + BERTH_ROW_H);
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DRAW: Footer
  // ════════════════════════════════════════════════════════════════════════════
  function drawFooter(): void {
    const fy = H - FOOTER_H;
    doc.setFillColor(...C.white); doc.rect(0, fy, W, FOOTER_H, "F");
    doc.setFillColor(...C.primary); doc.rect(0, fy, W, 0.8, "F");
    const now = new Date();
    doc.setFont("helvetica", "italic"); doc.setFontSize(6.5); doc.setTextColor(...C.secondary);
    doc.text(`Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, W - MARGIN, H - 4.5, { align: "right" });
  }

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER GRAPH PAGES
  // ════════════════════════════════════════════════════════════════════════════
  let dayOffset = 0;

  while (dayOffset < NUM_DAYS) {
    if (dayOffset > 0) doc.addPage();
    doc.setFillColor(255, 255, 255); doc.rect(0, 0, W, H, "F");

    const afterHeaderY = drawPageHeader(0);
    const contentTop   = afterHeaderY + 10;
    const allDaysReversed = [...allDays].reverse();
    const daySlice = allDaysReversed.slice(dayOffset, dayOffset + maxDaysOnPage);
    dayOffset += daySlice.length;

    drawColumnHeaders(contentTop, daySlice);

    const rowsStartY = contentTop + COL_HDR_H;
    const maxRowsY   = H - FOOTER_H - 2;

    berths.forEach((berth, bi) => {
      let rowY = rowsStartY + bi * BERTH_ROW_H;

      if (rowY + BERTH_ROW_H > maxRowsY) {
        drawFooter(); doc.addPage();
        doc.setFillColor(255, 255, 255); doc.rect(0, 0, W, H, "F");
        const newAfter  = drawPageHeader(0);
        const newTop    = newAfter + 10;
        drawColumnHeaders(newTop, daySlice);
        rowY = newTop + COL_HDR_H;
      }

      if (bi === 0) {
        doc.setDrawColor(...C.secondary); doc.setLineWidth(0.4);
        doc.line(MARGIN, rowY, gridStartX + daySlice.length * dayColW, rowY);
      }

      drawBerthRowGrid(berth, rowY, daySlice);
      drawBerthLabelPanel(berth, rowY, bi, daySlice.length);
    });

    const totalGridW = daySlice.length * dayColW + BERTH_COL_W;
    let gridBottom = rowsStartY;
    doc.setDrawColor(...C.secondary); doc.setLineWidth(0.5);
    doc.rect(MARGIN, contentTop, totalGridW, gridBottom - contentTop, "S");
    doc.setLineWidth(0.4);
    // Garis pemisah antara grid hari dan panel berth (di kanan)
    const berthDivX = gridStartX + daySlice.length * dayColW;
    doc.line(berthDivX, contentTop, berthDivX, gridBottom);
    drawFooter();
  }

  // ════════════════════════════════════════════════════════════════════════════
  // VESSEL DETAIL TABLE
  // ════════════════════════════════════════════════════════════════════════════
  const tasksInRange = tasks.filter((t) => {
    const td = new Date(t.reqStartTs); td.setHours(0,0,0,0);
    return validDaySet.has(td.getTime());
  });

  if (tasksInRange.length > 0) {
    doc.addPage();
    doc.setFillColor(255, 255, 255); doc.rect(0, 0, W, H, "F");

    const tableAfterHeader = drawPageHeader(0);
    const TABLE_TOP        = tableAfterHeader + 16;
    const TITLE_Y          = TABLE_TOP - 10;

    doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(...C.black);
    doc.text("VESSEL DETAIL LIST", MARGIN, TITLE_Y + 4);
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(...C.secondary);
    doc.text(`Total: ${tasksInRange.length} vessels`, W - MARGIN - 2, TITLE_Y + 4, { align: "right" });
    doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
    doc.line(MARGIN, TITLE_Y + 5.5, W - MARGIN, TITLE_Y + 5.5);

    const ROW_TH = 5.5;
    const ROW_TD = 5.0;
    const COLS   = [
      { label: "#",          w: 5  }, { label: "Vessel Name", w: 38 },
      { label: "Time",       w: 44 }, { label: "Berth",       w: 28 },
      { label: "Port Code",  w: 28 }, { label: "Status",      w: 20 },
      { label: "Dir",        w: 10 }, { label: "Moves",       w: 16 },
      { label: "Depth",      w: 16 }, { label: "BMPH",        w: 16 },
      { label: "Draft A/D",  w: 22 }, { label: "Crane",       w: 14 },
    ];
    const scale      = (W - MARGIN * 2) / COLS.reduce((s, c) => s + c.w, 0);
    const scaledCols = COLS.map((c) => ({ ...c, w: c.w * scale }));

    const fmtShort = (iso: string) => {
      const d = new Date(iso);
      const mo = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      return `${d.getDate()} ${mo[d.getMonth()]} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
    };

    const drawTableHeader = (ty: number) => {
      doc.setFillColor(...C.primary); doc.rect(MARGIN, ty, W - MARGIN * 2, ROW_TH, "F");
      let cx = MARGIN;
      scaledCols.forEach((col) => {
        doc.setFont("helvetica", "bold"); doc.setFontSize(6); doc.setTextColor(...C.white);
        doc.text(col.label, cx + col.w / 2, ty + ROW_TH - 1.5, { align: "center" });
        cx += col.w;
      });
    };

    const sortedTasks = [...tasksInRange].sort((a, b) => new Date(a.reqStartTs).getTime() - new Date(b.reqStartTs).getTime());
    drawTableHeader(TABLE_TOP);
    let rowY        = TABLE_TOP + ROW_TH;
    const maxTableY = H - FOOTER_H - 4;

    sortedTasks.forEach((task, idx) => {
      if (rowY + ROW_TD > maxTableY) {
        doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
        doc.rect(MARGIN, TABLE_TOP, W - MARGIN * 2, rowY - TABLE_TOP, "S");
        drawFooter(); doc.addPage();
        doc.setFillColor(255, 255, 255); doc.rect(0, 0, W, H, "F");
        const cAH  = drawPageHeader(0);
        const cTop = cAH + 6;
        drawTableHeader(cTop);
        rowY = cTop + ROW_TH;
      }

      doc.setFillColor(idx%2===0?245:255, idx%2===0?245:255, idx%2===0?245:255);
      doc.rect(MARGIN, rowY, W - MARGIN * 2, ROW_TD, "F");
      doc.setDrawColor(220,220,220); doc.setLineWidth(0.1);
      doc.line(MARGIN, rowY + ROW_TD, W - MARGIN, rowY + ROW_TD);
      doc.setDrawColor(...C.light); doc.setLineWidth(0.1);
      let sepX = MARGIN;
      scaledCols.forEach((col) => { sepX += col.w; doc.line(sepX, rowY, sepX, rowY + ROW_TD); });

      const draftStr = task.arrivalDraft != null && task.departureDraft != null
        ? `${task.arrivalDraft} / ${task.departureDraft}` : "-";
      const cells = [
        String(idx+1), task.vesName,
        `${fmtShort(task.reqStartTs)} - ${fmtShort(task.reqEndTs)}`,
        task.kdTo, task.portCode, task.status,
        task.direction ?? "-",
        task.moves     != null ? String(task.moves)        : "-",
        task.depth     != null ? String(task.depth)        : "-",
        task.bmph      != null ? task.bmph.toFixed(1)      : "-",
        draftStr,
        task.craneLift != null ? task.craneLift.toFixed(1) : "-",
      ];

      let cx = MARGIN;
      const textY = rowY + ROW_TD - 1.5;
      cells.forEach((cell, ci) => {
        const col = scaledCols[ci];
        doc.setFont("helvetica", ci===1?"bold":"normal");
        doc.setFontSize(ci===1?6:5.5); doc.setTextColor(...C.black);
        doc.text(cell, ci===0?cx+col.w/2:cx+1.5, textY, { align: ci===0?"center":"left" });
        cx += col.w;
      });
      rowY += ROW_TD;
    });

    doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
    doc.rect(MARGIN, TABLE_TOP, W - MARGIN * 2, rowY - TABLE_TOP, "S");
    drawFooter();

    // ════════════════════════════════════════════════════════════════════════
    // GAP TABLE
    // ════════════════════════════════════════════════════════════════════════
    interface GapRow {
      berth: string; date: string;
      topVessel: string; bottomVessel: string;
      gapMeters: number; topEnd: number; bottomStart: number;
    }

    const gapRows: GapRow[] = [];
    const mo = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

    berths.forEach((berth) => {
      dayStarts.forEach((dsMs) => {
        const bdt = tasksInRange.filter((t) => {
          if (t.kdTo !== berth) return false;
          const td = new Date(t.reqStartTs); td.setHours(0,0,0,0);
          return td.getTime() === dsMs;
        });
        if (bdt.length < 2) return;

        const sorted  = [...bdt].sort((a,b) => a.startMeter - b.startMeter);
        const dd      = new Date(dsMs);
        const dateStr = `${dd.getDate()} ${mo[dd.getMonth()]} ${dd.getFullYear()}`;

        for (let i = 0; i < sorted.length - 1; i++) {
          const top = sorted[i]; const bot = sorted[i+1];
          const gap = bot.startMeter - (top.startMeter + top.vesselLength);
          if (gap <= 0) continue;
          const lsMs = new Date(top.reqStartTs).getTime(); const leMs = new Date(top.reqEndTs).getTime();
          const rsMs = new Date(bot.reqStartTs).getTime(); const reMs = new Date(bot.reqEndTs).getTime();
          if (lsMs >= reMs || rsMs >= leMs) continue;
          gapRows.push({ berth, date: dateStr, topVessel: top.vesName, bottomVessel: bot.vesName,
            gapMeters: Math.round(gap), topEnd: top.startMeter + top.vesselLength, bottomStart: bot.startMeter });
        }
      });
    });

    if (gapRows.length > 0) {
      const needed = 14 + gapRows.length * 5.5 + 10;
      let gapTop: number;
      if (rowY + 4 + needed > H - FOOTER_H - 4) {
        doc.addPage(); doc.setFillColor(255,255,255); doc.rect(0,0,W,H,"F");
        gapTop = drawPageHeader(0) + 16;
      } else {
        gapTop = rowY + 22;
      }

      const GT_Y = gapTop - 10;
      doc.setFont("helvetica","bold"); doc.setFontSize(8); doc.setTextColor(...C.black);
      doc.text("VESSEL GAP / DISTANCE BETWEEN ADJACENT VESSELS", MARGIN, GT_Y + 4);
      doc.setFont("helvetica","normal"); doc.setFontSize(6.5); doc.setTextColor(...C.secondary);
      doc.text(`Total: ${gapRows.length} pairs`, W-MARGIN-2, GT_Y+4, { align:"right" });
      doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
      doc.line(MARGIN, GT_Y+5.5, W-MARGIN, GT_Y+5.5);

      const G_TH = 5.5; const G_TD = 5.5;
      const G_COLS = [
        { label: "#",               w: 5  }, { label: "Date",            w: 22 },
        { label: "Berth",           w: 28 }, { label: "Vessel (Top)",    w: 45 },
        { label: "End Meter (m)",   w: 22 }, { label: "Gap Distance",    w: 26 },
        { label: "Start Meter (m)", w: 22 }, { label: "Vessel (Bottom)", w: 45 },
      ];
      const gScale  = (W - MARGIN * 2) / G_COLS.reduce((s,c) => s+c.w, 0);
      const gScaled = G_COLS.map((c) => ({ ...c, w: c.w * gScale }));

      const drawGH = (ty: number) => {
        doc.setFillColor(...C.primary); doc.rect(MARGIN, ty, W-MARGIN*2, G_TH, "F");
        let cx = MARGIN;
        gScaled.forEach((col) => {
          doc.setFont("helvetica","bold"); doc.setFontSize(6); doc.setTextColor(...C.white);
          doc.text(col.label, cx+col.w/2, ty+G_TH-1.5, { align:"center" });
          cx += col.w;
        });
      };

      drawGH(gapTop);
      let gRowY = gapTop + G_TH;
      const maxG = H - FOOTER_H - 4;

      gapRows.forEach((gr, idx) => {
        if (gRowY + G_TD > maxG) {
          doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
          doc.rect(MARGIN, gapTop, W-MARGIN*2, gRowY-gapTop, "S");
          drawFooter(); doc.addPage();
          doc.setFillColor(255,255,255); doc.rect(0,0,W,H,"F");
          const cH = drawPageHeader(0); const cT = cH + 6;
          drawGH(cT); gRowY = cT + G_TH;
        }

        const isAlt = idx % 2 === 1;
        doc.setFillColor(isAlt?255:245, isAlt?255:245, isAlt?255:245);
        doc.rect(MARGIN, gRowY, W-MARGIN*2, G_TD, "F");

        let gapColX = MARGIN;
        for (let ci = 0; ci < 5; ci++) gapColX += gScaled[ci].w;
        doc.setFillColor(240,240,240); doc.rect(gapColX, gRowY, gScaled[5].w, G_TD, "F");

        doc.setDrawColor(220,220,220); doc.setLineWidth(0.1);
        doc.line(MARGIN, gRowY+G_TD, W-MARGIN, gRowY+G_TD);
        doc.setDrawColor(...C.light); doc.setLineWidth(0.1);
        let sx = MARGIN;
        gScaled.forEach((col) => { sx += col.w; doc.line(sx, gRowY, sx, gRowY+G_TD); });

        const gCells = [
          String(idx+1), gr.date, gr.berth, gr.topVessel,
          String(gr.topEnd), `${gr.gapMeters} m`, String(gr.bottomStart), gr.bottomVessel,
        ];
        let cx = MARGIN;
        const tY = gRowY + G_TD - 1.5;
        gCells.forEach((cell, ci) => {
          const col = gScaled[ci];
          const isI = ci===0; const isG = ci===5; const isV = ci===3||ci===7; const isM = ci===4||ci===6;
          doc.setFont("helvetica", isV||isG?"bold":"normal");
          doc.setFontSize(isV?6:5.5);
          doc.setTextColor(isG?30:C.black[0], isG?30:C.black[1], isG?30:C.black[2]);
          if (isI||isG||isM) doc.text(cell, cx+col.w/2, tY, { align:"center" });
          else doc.text(cell, cx+1.5, tY, { align:"left" });
          cx += col.w;
        });
        gRowY += G_TD;
      });

      doc.setDrawColor(...C.secondary); doc.setLineWidth(0.3);
      doc.rect(MARGIN, gapTop, W-MARGIN*2, gRowY-gapTop, "S");
      drawFooter();
    }
  }

  // ── Output ──────────────────────────────────────────────────────────────────
  const pdfBlob = doc.output("blob");
  const url     = URL.createObjectURL(pdfBlob);
  const win     = window.open(url, "_blank");
  if (win) win.addEventListener("load", () => win.focus());
}