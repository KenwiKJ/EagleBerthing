import jsPDF from "jspdf";
import { PrintConfig } from "../printberth/PrintBerth";

// ─── Color Palette (Unified - Modern Dark Theme) ─────────────────────────────
const C = {
  primary:   [44, 46, 51]    as [number, number, number],   // Dark background
  secondary: [38, 40, 48]    as [number, number, number],   // Slightly lighter dark
  light:     [136, 139, 148] as [number, number, number],   // Muted gray text
  white:     [232, 233, 236] as [number, number, number],   // Off-white
  black:     [30, 30, 30]    as [number, number, number],   // Almost black
  accent:    [107, 124, 255] as [number, number, number],   // Nice blue-purple accent
};

// ─── Dock Meter Data ──────────────────────────────────────────────────────────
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

function formatDayLabel(date: Date): { line1: string; line2: string } {
  const days   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const months = ["Jan","Feb","Mar","Apr","May","Jun",
                  "Jul","Aug","Sep","Oct","Nov","Dec"];
  return {
    line1: days[date.getDay()],
    line2: `${date.getDate()} ${months[date.getMonth()]}`,
  };
}

function formatDateShort(date: Date): string {
  const months = ["Jan","Feb","Mar","Apr","May","Jun",
                  "Jul","Aug","Sep","Oct","Nov","Dec"];
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${months[date.getMonth()]} ${hh}:${mm}`;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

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

function detectAdjacentPairs(berthTasks: TimelineItem[]): Pick<GapPair, "leftTask"|"rightTask"|"gapMeters">[] {
  const pairs: Pick<GapPair, "leftTask"|"rightTask"|"gapMeters">[] = [];
  const sorted = [...berthTasks].sort((a, b) => a.startMeter - b.startMeter);

  for (let i = 0; i < sorted.length - 1; i++) {
    const left  = sorted[i];
    const right = sorted[i + 1];
    const gap   = right.startMeter - (left.startMeter + left.vesselLength);
    if (gap <= 0) continue;

    const leftStartMs  = new Date(left.reqStartTs).getTime();
    const leftEndMs    = new Date(left.reqEndTs).getTime();
    const rightStartMs = new Date(right.reqStartTs).getTime();
    const rightEndMs   = new Date(right.reqEndTs).getTime();
    if (leftStartMs >= rightEndMs || rightStartMs >= leftEndMs) continue;

    pairs.push({ leftTask: left, rightTask: right, gapMeters: Math.round(gap) });
  }
  return pairs;
}

function drawGapIndicator(doc: jsPDF, pair: GapPair): void {
  const { gapMeters, leftBoxX, leftBoxY, leftBoxW, leftBoxH, rightBoxX, rightBoxY, rightBoxW, rightBoxH } = pair;

  const xLeft  = leftBoxX + leftBoxW;
  const xRight = rightBoxX;
  const gapW   = xRight - xLeft;
  if (gapW < 3) return;

  const overlapTop    = Math.max(leftBoxY, rightBoxY);
  const overlapBottom = Math.min(leftBoxY + leftBoxH, rightBoxY + rightBoxH);
  const arrowY = overlapBottom > overlapTop
    ? overlapTop + (overlapBottom - overlapTop) / 2
    : (leftBoxY + leftBoxH / 2 + rightBoxY + rightBoxH / 2) / 2;

  const centerX  = xLeft + gapW / 2;
  const labelY   = arrowY - 2.5;
  const CLR: [number, number, number] = [30, 30, 30];
  const HEAD_LEN = Math.min(1.5, gapW * 0.15);
  const HEAD_H   = 0.8;
  const TICK_H   = 1.8;

  doc.setDrawColor(...CLR);
  doc.setLineWidth(0.32);
  doc.line(xLeft, arrowY, xRight, arrowY);

  doc.setFillColor(...CLR);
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
  doc.setTextColor(...CLR);
  doc.text(label, centerX, labelY, { align: "center" });
}

export function generateBerthBottomPDF(config: PrintConfig, tasks: TimelineItem[] = mockTasks): void {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // ── Layout constants ────────────────────────────────────────────────────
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

  const berths: string[] = (config as any).berths?.slice(0, 4) ?? [
    "Berth East #1", "Berth West #2", "Berth North #3", "Berth South #4",
  ];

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

  // ════════════════════════════════════════════════════════════════════════
  // HELPER: Page header — DISAMAKAN DENGAN VERSI TOP
  // ════════════════════════════════════════════════════════════════════════
  function drawPageHeader(startY: number): number {
    // ── Main header background ────────────────────────────────────────────
    doc.setFillColor(...C.primary);
    doc.rect(0, startY, W, HEADER_H, "F");

    // ── Accent bar kiri (ungu) ────────────────────────────────────────────
    doc.setFillColor(...C.accent);
    doc.rect(MARGIN, startY + 6, 2.5, 10, "F");

    // ── Divider bawah header ──────────────────────────────────────────────
    doc.setFillColor(...C.secondary);
    doc.rect(0, startY + HEADER_H, W, 0.8, "F");

    // ── Title ─────────────────────────────────────────────────────────────
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...C.white);
    doc.text("Terminal 1  |  Terminal Berthing", MARGIN + 4.5, startY + 10);

    // ── Subtitle ──────────────────────────────────────────────────────────
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text("Berth Graph  ·  Actual Visits", MARGIN + 4.8, startY + 15);

    // ── Kanan: Label "EAGLE" ──────────────────────────────────────────────
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...C.white);
    doc.text("EAGLE", W - MARGIN, startY + 9, { align: "right" });

    // ── Garis dekorasi di bawah EAGLE ─────────────────────────────────────
    doc.setDrawColor(...C.accent);
    doc.setLineWidth(0.5);
    doc.line(W - MARGIN - 38, startY + 11, W - MARGIN, startY + 11);

    // ── Subtitle "Window Berthing" ────────────────────────────────────────
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.light);
    doc.text("Window Berthing", W - MARGIN, startY + 15.5, { align: "right" });

    // ════════════════════════════════════════════════════════════════════════
    // Sub-header bar
    // ════════════════════════════════════════════════════════════════════════
    const subY = startY + HEADER_H + 0.8;

    doc.setFillColor(...C.secondary);
    doc.rect(0, subY, W, SUB_H, "F");

    // Border bawah sub-header
    doc.setDrawColor(60, 63, 70);
    doc.setLineWidth(0.3);
    doc.line(0, subY + SUB_H, W, subY + SUB_H);

    // Info items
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

      const gap = 2;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...C.white);
      doc.text(item.val, infoX + lw + gap, infoY);
      const vw = doc.getTextWidth(item.val);

      infoX += lw + gap + vw;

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

  // ════════════════════════════════════════════════════════════════════════
  // HELPER: Column Header untuk VERSI BOTTOM
  // Meter di ATAS — Nama Berth di BAWAH (sesuai contoh gambar)
  // ════════════════════════════════════════════════════════════════════════
  function drawColHeader(topY: number): void {
    const colHeaderY = topY;

    berths.forEach((berth, bi) => {
      const cx     = graphX + bi * COL_W;
      const meters = dockMeterData[berth] ?? [];

      // ── 1. Bagian ATAS: Angka Meter ───────────────────────────────────────
      doc.setFillColor(...C.primary);
      doc.rect(cx, colHeaderY, COL_W, METER_ROW_H, "F");

      if (meters.length > 0) {
        const slotW = COL_W / meters.length;
        const meterY = colHeaderY + METER_ROW_H / 2 + 1;

        meters.forEach((m, mi) => {
          const mx = cx + mi * slotW + slotW / 2;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(5.5);
          doc.setTextColor(...C.light);
          doc.text(String(m), mx, meterY, { align: "center" });

          // Titik kecil di bawah angka meter
          doc.setFillColor(...C.light);
          doc.circle(mx, meterY + 2, 0.6, "F");
        });
      }

      // ── 2. Bagian BAWAH: Nama Berth ───────────────────────────────────────
      doc.setFillColor(...C.primary);
      doc.rect(cx, colHeaderY + METER_ROW_H, COL_W, NAME_ROW_H, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(...C.white);
      doc.text(
        berth,
        cx + COL_W / 2,
        colHeaderY + METER_ROW_H + NAME_ROW_H / 2 + 2,
        { align: "center" }
      );
    });

    // ── Background kiri untuk Day Label ─────────────────────────────────────
    doc.setFillColor(...C.primary);
    doc.rect(MARGIN, colHeaderY, DAY_LABEL_W, COL_HEADER_H, "F");

    // Garis pemisah antar kolom
    berths.forEach((_, bi) => {
      if (bi === 0) return;
      const cx = graphX + bi * COL_W;
      doc.setDrawColor(...C.secondary);
      doc.setLineWidth(0.2);
      doc.line(cx, colHeaderY, cx, colHeaderY + COL_HEADER_H);
    });

    doc.setDrawColor(...C.secondary);
    doc.setLineWidth(0.3);
    doc.line(graphX + graphW, colHeaderY, graphX + graphW, colHeaderY + COL_HEADER_H);
  }

  // ════════════════════════════════════════════════════════════════════════
  // HELPER: footer — sama persis dengan versi asli
  // ════════════════════════════════════════════════════════════════════════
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
      W - MARGIN, H - 2.5, { align: "right" }
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // HELPER: render satu baris hari — sama persis, posisi Y diberikan
  // ════════════════════════════════════════════════════════════════════════
  function drawDayRow(rowY: number, dayIndex: number): void {
    const dayDate          = addDays(startDate, dayIndex);
    const { line1, line2 } = formatDayLabel(dayDate);

    doc.setFillColor(dayIndex % 2 === 0 ? C.primary[0] : 70,
                     dayIndex % 2 === 0 ? C.primary[1] : 70,
                     dayIndex % 2 === 0 ? C.primary[2] : 70);
    doc.rect(MARGIN, rowY, DAY_LABEL_W, ROW_H, "F");

    const fullLabel    = `${line1}, ${line2}`;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...C.white);
    const textW        = doc.getTextWidth(fullLabel);
    const fontHeightMm = 6.5 * 0.352778 * 0.6;
    const cellCX       = MARGIN + DAY_LABEL_W / 2 - 3;
    doc.text(fullLabel, cellCX + fontHeightMm / 2, rowY + ROW_H / 2 + textW / 2, { angle: 90 });

    doc.setFillColor(...C.white);
    doc.rect(graphX, rowY, graphW, ROW_H, "F");

    berths.forEach((_, bi) => {
      if (bi === 0) return;
      const lx = graphX + bi * COL_W;
      doc.setDrawColor(...C.light);
      doc.setLineWidth(0.3);
      doc.line(lx, rowY, lx, rowY + ROW_H);
    });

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
    const STRIPE_COLOR: [number, number, number] = [80, 80, 80];
    const STRIPE_W         = 2.2;
    const HOURS_PER_SUBROW = 6;
    const subRowH          = ROW_H / 4;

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
        const taskStartDate = new Date(task.reqStartTs);

        const actualStartPct = ((task.startMeter - minMeter) / meterRange) * 100;
        const actualWidthPct = (task.vesselLength / meterRange) * 100;

        let adjLeftPct = actualStartPct;
        if (adjLeftPct - buffer7mPct < 0) adjLeftPct = buffer7mPct;
        if (adjLeftPct + actualWidthPct + buffer7mPct > 100)
          adjLeftPct = 100 - actualWidthPct - buffer7mPct;
        adjLeftPct = Math.max(buffer7mPct, Math.min(adjLeftPct, 100 - actualWidthPct - buffer7mPct));

        const boxX = colX + (adjLeftPct / 100) * COL_W;
        const boxW = Math.max(4, (actualWidthPct / 100) * COL_W);

        const startHour   = taskStartDate.getHours() + taskStartDate.getMinutes() / 60;
        const startSubRow = Math.min(Math.floor(startHour / HOURS_PER_SUBROW), 3);
        const maxSubRows  = 4 - startSubRow;
        const clampedGangs = Math.min(task.gangNumbers.length, maxSubRows);

        const boxY = rowY + startSubRow * subRowH;
        const boxH = Math.max(3, clampedGangs * subRowH - 0.8);

        taskBoxMap.set(task.id, { boxX, boxY, boxW, boxH });

        doc.setFillColor(...C.white);
        doc.roundedRect(boxX, boxY, boxW, boxH, 0.6, 0.6, "F");

        doc.setFillColor(...STRIPE_COLOR);
        doc.rect(boxX, boxY, STRIPE_W, boxH, "F");
        doc.setFillColor(...C.white);
        doc.rect(boxX, boxY, 0.7, 1.0, "F");
        doc.rect(boxX, boxY + boxH - 1.0, 0.7, 1.0, "F");
        doc.setFillColor(...STRIPE_COLOR);
        doc.roundedRect(boxX, boxY, STRIPE_W, boxH, 0.6, 0.6, "F");

        doc.setDrawColor(190, 190, 190);
        doc.setLineWidth(0.18);
        doc.roundedRect(boxX, boxY, boxW, boxH, 0.6, 0.6, "S");

        const textX  = boxX + STRIPE_W + 1.8;
        const maxTW  = boxW - STRIPE_W - 2.2;
        let   textYp = boxY + 4.5;
        if (maxTW < 2) return;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(...C.black);
        doc.text(task.vesName, textX, textYp);
        textYp += 4.5;

        if (boxH > 10 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6);
          doc.setTextColor(90, 90, 90);
          doc.text(
            `${formatDateShort(new Date(task.reqStartTs))} - ${formatDateShort(new Date(task.reqEndTs))}`,
            textX, textYp
          );
          textYp += 4.0;
        }

        if (boxH > 18 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6);
          doc.setTextColor(100, 100, 100);
          doc.text(task.kdTo, textX, textYp);
          textYp += 4.0;
        }

        if (boxH > 26 && textYp < boxY + boxH - 1.5) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6);
          doc.setTextColor(100, 100, 100);
          doc.text(task.portCode, textX, textYp);
        }
      });

      if (berthTasks.length >= 2) {
        detectAdjacentPairs(berthTasks).forEach((basePair) => {
          const leftBox  = taskBoxMap.get(basePair.leftTask.id);
          const rightBox = taskBoxMap.get(basePair.rightTask.id);
          if (!leftBox || !rightBox) return;
          drawGapIndicator(doc, {
            ...basePair,
            leftBoxX: leftBox.boxX, leftBoxY: leftBox.boxY, leftBoxW: leftBox.boxW, leftBoxH: leftBox.boxH,
            rightBoxX: rightBox.boxX, rightBoxY: rightBox.boxY, rightBoxW: rightBox.boxW, rightBoxH: rightBox.boxH,
          });
        });
      }
    });

    doc.setDrawColor(...C.secondary);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, rowY, MARGIN, rowY + ROW_H);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, rowY + ROW_H, graphX + graphW, rowY + ROW_H);
    doc.line(MARGIN, rowY, graphX + graphW, rowY);
    doc.setLineWidth(0.3);
    doc.line(graphX + graphW, rowY, graphX + graphW, rowY + ROW_H);
  }

  // ════════════════════════════════════════════════════════════════════════
// RENDER UTAMA — Rows dari ATAS, Col header langsung menempel di bawah rows
// ════════════════════════════════════════════════════════════════════════
doc.setFillColor(...C.white);
doc.rect(0, 0, W, H, "F");

const afterHeader = drawPageHeader(0);
const ROWS_TOP = afterHeader + 10;

// Area maksimal yang tersedia untuk rows (di atas col header & footer)
const MAX_ROWS_BOTTOM = H - FOOTER_H - COL_HEADER_H - 2;
const rowsPerPage     = Math.floor((MAX_ROWS_BOTTOM - ROWS_TOP) / ROW_H);

let dayIndex    = 0;
let isFirstPage = true;

while (dayIndex < NUM_DAYS) {
  if (!isFirstPage) {
    doc.addPage();
    doc.setFillColor(...C.white);
    doc.rect(0, 0, W, H, "F");
    drawPageHeader(0);
  }
  isFirstPage = false;

  const batchEnd   = Math.min(dayIndex + rowsPerPage, NUM_DAYS);
  const batchCount = batchEnd - dayIndex;

  // Rows mulai dari ROWS_TOP, tumbuh ke bawah
  let rowY = ROWS_TOP;

  for (let i = dayIndex; i < batchEnd; i++) {
    drawDayRow(rowY, i);
    rowY += ROW_H;
  }

  // ── Col header langsung menempel di bawah row terakhir ──
  const COL_HEADER_Y = ROWS_TOP + batchCount * ROW_H;
  drawColHeader(COL_HEADER_Y);

  // Border luar area rows
  const usedH = batchCount * ROW_H;
  doc.setDrawColor(...C.secondary);
  doc.setLineWidth(0.4);
  doc.rect(MARGIN, ROWS_TOP, DAY_LABEL_W + graphW, usedH + COL_HEADER_H, "S");
  doc.setLineWidth(0.5);
  doc.line(graphX, ROWS_TOP, graphX, ROWS_TOP + usedH + COL_HEADER_H);
  // Garis pemisah rows dan col header
  doc.line(MARGIN, COL_HEADER_Y, graphX + graphW, COL_HEADER_Y);

  drawFooter();

  dayIndex = batchEnd;
}

  // ════════════════════════════════════════════════════════════════════════
  // HALAMAN TAMBAHAN: Tabel detail vessel
  // ════════════════════════════════════════════════════════════════════════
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
    const TABLE_TOP        = tableAfterHeader + 16;
    const TITLE_Y          = TABLE_TOP - 10;

    // ── Section title: VESSEL DETAIL LIST ─────────────────────────────────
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
      { label: "#",         w: 5  },
      { label: "Vessel Name",w: 38 },
      { label: "Time",      w: 44 },
      { label: "Berth",     w: 28 },
      { label: "Port Code", w: 28 },
      { label: "Status",    w: 20 },
      { label: "Dir",       w: 10 },
      { label: "Moves",     w: 16 },
      { label: "Depth",     w: 16 },
      { label: "BMPH",      w: 16 },
      { label: "Draft A/D", w: 22 },
      { label: "Crane",     w: 14 },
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
        const contTop = drawPageHeader(0) + 6;
        drawTableHeader(contTop);
        rowY = contTop + ROW_TH;
      }

      doc.setFillColor(idx % 2 === 0 ? 245 : 255, idx % 2 === 0 ? 245 : 255, idx % 2 === 0 ? 245 : 255);
      doc.rect(MARGIN, rowY, W - MARGIN * 2, ROW_TD, "F");
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.1);
      doc.line(MARGIN, rowY + ROW_TD, W - MARGIN, rowY + ROW_TD);
      doc.setDrawColor(...C.light);
      let sepX = MARGIN;
      scaledCols.forEach((col) => { sepX += col.w; doc.line(sepX, rowY, sepX, rowY + ROW_TD); });

      const timeStr  = `${fmtShort(task.reqStartTs)} - ${fmtShort(task.reqEndTs)}`;
      const draftStr = task.arrivalDraft != null && task.departureDraft != null
        ? `${task.arrivalDraft} / ${task.departureDraft}` : "-";

      const cells = [
        String(idx + 1), task.vesName, timeStr, task.kdTo, task.portCode, task.status,
        task.direction ?? "-",
        task.moves     != null ? String(task.moves)       : "-",
        task.depth     != null ? String(task.depth)       : "-",
        task.bmph      != null ? task.bmph.toFixed(1)     : "-",
        draftStr,
        task.craneLift != null ? task.craneLift.toFixed(1): "-",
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
            leftVessel: left.vesName, rightVessel: right.vesName,
            gapMeters: Math.round(gap),
            leftEnd: left.startMeter + left.vesselLength, rightStart: right.startMeter,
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
        gapTableTop = drawPageHeader(0) + 16;
      } else {
        gapTableTop = currentBottom + 18;
      }

      // ── Section title: VESSEL GAP ────────────────────────────────────────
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
          const contTop = drawPageHeader(0) + 6;
          drawGapTableHeader(contTop);
          gRowY = contTop + G_ROW_TH;
        }

        const isAlt = idx % 2 === 1;
        doc.setFillColor(isAlt ? 255 : 245, isAlt ? 255 : 245, isAlt ? 255 : 245);
        doc.rect(MARGIN, gRowY, W - MARGIN * 2, G_ROW_TD, "F");

        const gapColIdx = 5;
        let gapColX = MARGIN;
        for (let ci = 0; ci < gapColIdx; ci++) gapColX += gScaled[ci].w;
        doc.setFillColor(240, 240, 240);
        doc.rect(gapColX, gRowY, gScaled[gapColIdx].w, G_ROW_TD, "F");

        doc.setDrawColor(220, 220, 220);
        doc.setLineWidth(0.1);
        doc.line(MARGIN, gRowY + G_ROW_TD, W - MARGIN, gRowY + G_ROW_TD);
        doc.setDrawColor(...C.light);
        let sepX = MARGIN;
        gScaled.forEach((col) => { sepX += col.w; doc.line(sepX, gRowY, sepX, gRowY + G_ROW_TD); });

        const gCells = [
          String(idx + 1), gr.date, gr.berth, gr.leftVessel,
          String(gr.leftEnd), `${gr.gapMeters} m`, String(gr.rightStart), gr.rightVessel,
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
          doc.setTextColor(isGap ? 30 : C.black[0], isGap ? 30 : C.black[1], isGap ? 30 : C.black[2]);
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

  // ── Output ──────────────────────────────────────────────────────────────
  const pdfBlob = doc.output("blob");
  const url     = URL.createObjectURL(pdfBlob);
  const win     = window.open(url, "_blank");
  if (win) win.addEventListener("load", () => win.focus());
}