import { useMemo } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface TimelineItem {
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
  etaUpdated?: boolean;
}

export type AnomalySeverity = "critical" | "warning" | "info";

export interface AnomalyAlert {
  id: string;
  taskId: string;
  vesName: string;
  severity: AnomalySeverity;
  type:
    | "berth_overlap"
    | "draft_exceeded"
    | "eta_delay"
    | "gang_shortage"
    | "back_to_back";
  message: string;
  suggestion: string;
  affectedTaskIds: string[];
}

interface TimelineGroup {
  id: string;
  title: string;
  vesselCount: number;
  meterMarkings: number[];
}

// ─── Constants ────────────────────────────────────────────────────────────────
const BUFFER_MINUTES = 30;
const MIN_GANG_PER_MOVE = 0.005; // gangs per move — threshold untuk gang shortage
const BACK_TO_BACK_MINUTES = 60;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function parseTs(ts: string): number {
  return new Date(ts).getTime();
}

function minutesBetween(a: number, b: number): number {
  return Math.abs(b - a) / 60000;
}

function overlapsInTime(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
  bufferMs = 0
): boolean {
  return startA < endB + bufferMs && endA > startB - bufferMs;
}

function overlapsInMeter(
  startMeterA: number,
  lengthA: number,
  startMeterB: number,
  lengthB: number,
  buffer = 7
): boolean {
  const endA = startMeterA + lengthA + buffer;
  const endB = startMeterB + lengthB + buffer;
  return startMeterA < endB && endA > startMeterB;
}

// ─── Main Hook ────────────────────────────────────────────────────────────────
export function useAnomalyDetection(
  tasks: TimelineItem[],
  groups: TimelineGroup[]
): AnomalyAlert[] {
  return useMemo(() => {
    const alerts: AnomalyAlert[] = [];

    // Kelompokkan tasks per berth
    const tasksByBerth = new Map<string, TimelineItem[]>();
    for (const task of tasks) {
      if (!tasksByBerth.has(task.kdTo)) tasksByBerth.set(task.kdTo, []);
      tasksByBerth.get(task.kdTo)!.push(task);
    }

    // ── 1. Deteksi berth overlap (waktu DAN meter) ────────────────────────────
    for (const [berthId, berthTasks] of tasksByBerth) {
      for (let i = 0; i < berthTasks.length; i++) {
        for (let j = i + 1; j < berthTasks.length; j++) {
          const a = berthTasks[i];
          const b = berthTasks[j];
          const startA = parseTs(a.reqStartTs);
          const endA = parseTs(a.reqEndTs);
          const startB = parseTs(b.reqStartTs);
          const endB = parseTs(b.reqEndTs);

          const timeOverlap = overlapsInTime(startA, endA, startB, endB);
          const meterOverlap = overlapsInMeter(
            a.startMeter,
            a.vesselLength,
            b.startMeter,
            b.vesselLength
          );

          if (timeOverlap && meterOverlap) {
            alerts.push({
              id: `overlap-${a.id}-${b.id}`,
              taskId: a.id,
              vesName: a.vesName,
              severity: "critical",
              type: "berth_overlap",
              message: `${a.vesName} dan ${b.vesName} bertumpang tindih di ${berthId}`,
              suggestion: `Geser ${b.vesName} ke setelah ${new Date(endA + BUFFER_MINUTES * 60000).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} atau pindah ke berth lain`,
              affectedTaskIds: [a.id, b.id],
            });
          }
        }
      }
    }

    // ── 2. Deteksi draft melebihi kedalaman berth ─────────────────────────────
    const groupDepthMap = new Map<string, number>();
    for (const g of groups) {
      // Estimasi kedalaman dari jumlah meter marking (heuristic sederhana)
      const range =
        g.meterMarkings[g.meterMarkings.length - 1] - g.meterMarkings[0];
      groupDepthMap.set(g.id, range > 250 ? 15 : range > 200 ? 13 : 11);
    }

    for (const task of tasks) {
      const berthDepth = task.depth ?? groupDepthMap.get(task.kdTo) ?? 12;
      const maxDraft = Math.max(
        task.arrivalDraft ?? 0,
        task.departureDraft ?? 0
      );
      if (maxDraft > 0 && maxDraft > berthDepth - 1) {
        alerts.push({
          id: `draft-${task.id}`,
          taskId: task.id,
          vesName: task.vesName,
          severity: maxDraft > berthDepth ? "critical" : "warning",
          type: "draft_exceeded",
          message: `${task.vesName}: draft ${maxDraft}m mendekati/melebihi kedalaman berth ${berthDepth}m`,
          suggestion: `Pertimbangkan pindah ke ${
            berthDepth < 13 ? "Berth South #4 (kedalaman lebih besar)" : "berth dengan kedalaman lebih besar"
          } atau koordinasi dengan syahbandar`,
          affectedTaskIds: [task.id],
        });
      }
    }

    // ── 3. Deteksi ETA sudah diupdate (terlambat) ────────────────────────────
    for (const task of tasks) {
      if (task.etaUpdated) {
        const now = Date.now();
        const scheduledStart = parseTs(task.reqStartTs);
        const delayMinutes = (scheduledStart - now) / 60000;
        if (delayMinutes < -30) {
          alerts.push({
            id: `eta-${task.id}`,
            taskId: task.id,
            vesName: task.vesName,
            severity: Math.abs(delayMinutes) > 120 ? "critical" : "warning",
            type: "eta_delay",
            message: `${task.vesName} terlambat ~${Math.round(Math.abs(delayMinutes))} menit dari jadwal`,
            suggestion: `Update slot berth atau koordinasi dengan kapal berikutnya di ${task.kdTo}`,
            affectedTaskIds: [task.id],
          });
        }
      }
    }

    // ── 4. Deteksi gang shortage (gang terlalu sedikit untuk moves) ───────────
    for (const task of tasks) {
      if (task.movesPlanned && task.gangNumbers.length > 0) {
        const totalGangs = task.gangNumbers.reduce((a, b) => a + b, 0);
        const durationHours =
          (parseTs(task.reqEndTs) - parseTs(task.reqStartTs)) / 3600000;
        const movesPerGangHour = task.movesPlanned / (totalGangs * durationHours);
        if (movesPerGangHour > 30) {
          alerts.push({
            id: `gang-${task.id}`,
            taskId: task.id,
            vesName: task.vesName,
            severity: "warning",
            type: "gang_shortage",
            message: `${task.vesName}: target ${task.movesPlanned} moves dengan ${totalGangs} gang mungkin tidak tercapai`,
            suggestion: `Tambah ${Math.ceil(totalGangs * 0.3)} gang atau perpanjang waktu sandar ${Math.round(durationHours * 0.2)} jam`,
            affectedTaskIds: [task.id],
          });
        }
      }
    }

    // ── 5. Deteksi back-to-back tanpa buffer (< 60 mnt) ──────────────────────
    for (const [, berthTasks] of tasksByBerth) {
      const sorted = [...berthTasks].sort(
        (a, b) => parseTs(a.reqStartTs) - parseTs(b.reqStartTs)
      );
      for (let i = 0; i < sorted.length - 1; i++) {
        const curr = sorted[i];
        const next = sorted[i + 1];
        const gap = minutesBetween(
          parseTs(curr.reqEndTs),
          parseTs(next.reqStartTs)
        );
        if (gap < BACK_TO_BACK_MINUTES && gap >= 0) {
          alerts.push({
            id: `b2b-${curr.id}-${next.id}`,
            taskId: curr.id,
            vesName: curr.vesName,
            severity: gap < 30 ? "warning" : "info",
            type: "back_to_back",
            message: `Buffer hanya ${Math.round(gap)} mnt antara ${curr.vesName} dan ${next.vesName}`,
            suggestion: `Pastikan proses undocking ${curr.vesName} selesai tepat waktu, koordinasi dengan pandu`,
            affectedTaskIds: [curr.id, next.id],
          });
        }
      }
    }

    // Sort: critical dulu, lalu warning, lalu info
    const order: Record<AnomalySeverity, number> = {
      critical: 0,
      warning: 1,
      info: 2,
    };
    return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
  }, [tasks, groups]);
}