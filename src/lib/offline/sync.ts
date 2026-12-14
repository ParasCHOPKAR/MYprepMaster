"use client";

export interface OfflineQueueItem {
  id: string;
  endpoint: string;
  method: "POST" | "PATCH";
  body: Record<string, unknown>;
  label: string;
  createdAt: string;
}

const STORAGE_KEY = "mpsc_offline_queue_v1";

export function getOfflineQueue(): OfflineQueueItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineAction(item: Omit<OfflineQueueItem, "id" | "createdAt">): number {
  if (typeof window === "undefined") return 0;
  const queue = getOfflineQueue();
  queue.push({
    ...item,
    id: `off_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  });
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  window.dispatchEvent(new Event("mpsc-offline-queue-updated"));
  return queue.length;
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  if (typeof window === "undefined" || !navigator.onLine) {
    return { synced: 0, remaining: getOfflineQueue().length };
  }

  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining: OfflineQueueItem[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch(item.endpoint, {
        method: item.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.body),
      });
      if (res.ok || res.status === 409) {
        synced++;
      } else if (res.status >= 500) {
        remaining.push(item);
      } else {
        // 4xx validation error -> drop to prevent head-of-line blocking
        synced++;
      }
    } catch {
      remaining.push(item);
    }
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  window.dispatchEvent(new Event("mpsc-offline-queue-updated"));
  return { synced, remaining: remaining.length };
}
