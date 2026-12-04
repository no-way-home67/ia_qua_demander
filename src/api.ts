import { config } from './config.js';

export type Room = {
  slug: string;
  name: string;
  description: string;
  activityUrl: string | null;
  activityLabel: string | null;
};

export type Exhibit = {
  slug: string;
  title: string;
  year: number;
  summary: string;
  story: string;
  inventor: string;
  room?: Room;
};

export type Tour = {
  slug: string;
  title: string;
  intro: string;
};

export type TourWithSteps = Tour & {
  steps: { order: number; guideText: string; exhibit: Exhibit }[];
};

export type Proposal = {
  id: number;
  title: string;
  year: number;
  description: string;
  status: string;
};

export class NotFoundError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${config.apiUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    signal: AbortSignal.timeout(60_000),
  });
  if (res.status === 404) throw new NotFoundError(path);
  if (!res.ok) throw new Error(`API error ${res.status} on ${path}`);
  return res.json() as Promise<T>;
}

// Bounded: every distinct search query is a new key, so without a cap a client could grow it until the process runs out of memory.
const MAX_CACHE_ENTRIES = 200;
const cache = new Map<string, { expiresAt: number; value: Promise<unknown> }>();

function cached<T>(path: string): Promise<T> {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && hit.expiresAt > now) return hit.value as Promise<T>;
  cache.delete(path);

  if (cache.size >= MAX_CACHE_ENTRIES) {
    for (const [key, entry] of cache) if (entry.expiresAt <= now) cache.delete(key);
    while (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value!);
  }

  const value = request<T>(path);
  cache.set(path, { expiresAt: now + config.cacheTtlSeconds * 1000, value });
  value.catch(() => {
    if (cache.get(path)?.value === value) cache.delete(path);
  });
  return value;
}

export async function wakeApi() {
  const res = await fetch(`${config.apiUrl}/rooms`, { signal: AbortSignal.timeout(60_000) });
  return res.ok;
}

export const api = {
  rooms: () => cached<Room[]>('/rooms'),
  exhibits: (params: { q?: string; room?: string; year?: number }) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.room) query.set('room', params.room);
    if (params.year) query.set('year', String(params.year));
    return cached<Exhibit[]>(`/exhibits?${query}`);
  },
  exhibit: (slug: string) => cached<Exhibit>(`/exhibits/${slug}`),
  tours: () => cached<Tour[]>('/tours'),
  tour: (slug: string) => cached<TourWithSteps>(`/tours/${slug}`),
  propose: (body: { title: string; year: number; description: string }) =>
    request<Proposal>('/proposals', { method: 'POST', body: JSON.stringify(body) }),
};

export const pageUrl = {
  room: (slug: string) => `${config.siteUrl}/rooms/${slug}`,
  exhibit: (slug: string) => `${config.siteUrl}/exhibits/${slug}`,
  tour: (slug: string) => `${config.siteUrl}/tours/${slug}`,
};
