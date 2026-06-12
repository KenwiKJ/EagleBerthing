import { useEffect, useRef, useCallback } from "react";
import { TimelineItem } from "./useAnomalyDetection";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface AISPosition {
  vesselId: string;
  vesName: string;
  lat: number;
  lng: number;
  speedKnots: number;
  heading: number;
  timestamp: string;
  estimatedArrival: string; // ISO string ETA baru dari AIS
  delayMinutes: number;     // positif = terlambat, negatif = lebih cepat
}

interface UseAISFeedOptions {
  tasks: TimelineItem[];
  onTasksUpdate: (updater: (prev: TimelineItem[]) => TimelineItem[]) => void;
  onNewPositions?: (positions: AISPosition[]) => void;
  pollIntervalMs?: number; // default 30 detik
  enabled?: boolean;
}

// ─── Simulasi AIS feed (mock — ganti dengan endpoint AIS nyata) ───────────────
function simulateAISPositions(tasks: TimelineItem[]): AISPosition[] {
  return tasks
    .filter((t) => {
      // Hanya kapal yang belum sandar (scheduled atau future)
      const start = new Date(t.reqStartTs).getTime();
      return start > Date.now() - 6 * 3600 * 1000;
    })
    .map((task) => {
      // Simulasi: ~20% kapal mengalami delay acak 15–120 menit
      const hasDelay = Math.random() < 0.2;
      const delayMinutes = hasDelay
        ? Math.floor(Math.random() * 105) + 15
        : Math.floor(Math.random() * 20) - 10; // sedikit fluktuasi normal

      const originalStart = new Date(task.reqStartTs).getTime();
      const newETA = new Date(
        originalStart + delayMinutes * 60 * 1000
      ).toISOString();

      return {
        vesselId: task.id,
        vesName: task.vesName,
        lat: -5.8 + Math.random() * 2,   // simulasi posisi di laut
        lng: 95.2 + Math.random() * 3,
        speedKnots: 10 + Math.random() * 8,
        heading: Math.floor(Math.random() * 360),
        timestamp: new Date().toISOString(),
        estimatedArrival: newETA,
        delayMinutes,
      };
    });
}

// ─── Hook utama ───────────────────────────────────────────────────────────────
export function useAISFeed({
  tasks,
  onTasksUpdate,
  onNewPositions,
  pollIntervalMs = 30000,
  enabled = true,
}: UseAISFeedOptions) {
  const tasksRef = useRef(tasks);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const positionsRef = useRef<Map<string, AISPosition>>(new Map());

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const processFeed = useCallback(() => {
    const currentTasks = tasksRef.current;
    const positions = simulateAISPositions(currentTasks);

    // Simpan posisi terbaru
    for (const pos of positions) {
      positionsRef.current.set(pos.vesselId, pos);
    }

    onNewPositions?.(positions);

    // Update tasks yang ETAnya berubah signifikan (> 15 mnt)
    const significantChanges = positions.filter(
      (p) => Math.abs(p.delayMinutes) > 15
    );

    if (significantChanges.length === 0) return;

    onTasksUpdate((prev) => {
      let changed = false;
      const next = prev.map((task) => {
        const pos = significantChanges.find((p) => p.vesselId === task.id);
        if (!pos) return task;

        const originalStart = new Date(task.reqStartTs).getTime();
        const newStart = new Date(pos.estimatedArrival).getTime();
        const durationMs =
          new Date(task.reqEndTs).getTime() -
          new Date(task.reqStartTs).getTime();

        const newEnd = new Date(newStart + durationMs).toISOString();

        changed = true;
        return {
          ...task,
          reqStartTs: pos.estimatedArrival,
          reqEndTs: newEnd,
          etaUpdated: Math.abs(pos.delayMinutes) > 15,
        };
      });

      return changed ? next : prev;
    });
  }, [onTasksUpdate, onNewPositions]);

  useEffect(() => {
    if (!enabled) return;

    // Jalankan sekali saat pertama mount
    const initTimer = setTimeout(processFeed, 2000);

    // Lalu polling setiap interval
    timerRef.current = setInterval(processFeed, pollIntervalMs);

    return () => {
      clearTimeout(initTimer);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [enabled, pollIntervalMs, processFeed]);

  // Expose posisi terkini untuk komponen lain
  const getLatestPositions = useCallback((): AISPosition[] => {
    return Array.from(positionsRef.current.values());
  }, []);

  return { getLatestPositions };
}