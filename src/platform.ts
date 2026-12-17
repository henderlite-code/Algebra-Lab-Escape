import { SaveRecord } from './types';

const STORAGE_KEY = 'algebra_lab_escape_v1';
const memoryStore = new Map<string, string>();

async function safeGet(key: string): Promise<string | null> {
  try {
    const pf = window.pillowfort?.storage;
    if (pf?.getItem) {
      const result = await Promise.race([
        Promise.resolve(pf.getItem(key)),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
      ]);
      if (typeof result === 'string') return result;
    }
  } catch {
    // Ignore platform storage errors
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

async function safeSet(key: string, value: string): Promise<void> {
  memoryStore.set(key, value);
  try {
    const pf = window.pillowfort?.storage;
    if (pf?.setItem) {
      await Promise.resolve(pf.setItem(key, value));
      return;
    }
  } catch {
    // Fall through to localStorage fallback
  }

  try {
    window.localStorage.setItem(key, value);
  } catch {
    // In-memory store already updated
  }
}

export async function loadSaveRecord(): Promise<SaveRecord> {
  const raw = await safeGet(STORAGE_KEY);
  if (!raw) {
    return { bestTimeRemaining: 0, bestHonorStars: 0, escapesCount: 0 };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SaveRecord>;
    return {
      bestTimeRemaining: typeof parsed.bestTimeRemaining === 'number' ? parsed.bestTimeRemaining : 0,
      bestHonorStars: typeof parsed.bestHonorStars === 'number' ? parsed.bestHonorStars : 0,
      escapesCount: typeof parsed.escapesCount === 'number' ? parsed.escapesCount : 0,
    };
  } catch {
    return { bestTimeRemaining: 0, bestHonorStars: 0, escapesCount: 0 };
  }
}

export async function saveEscapeRecord(timeRemaining: number, honorStars: number): Promise<SaveRecord> {
  const prev = await loadSaveRecord();
  const next: SaveRecord = {
    bestTimeRemaining: Math.max(prev.bestTimeRemaining, Math.round(timeRemaining)),
    bestHonorStars: Math.max(prev.bestHonorStars, honorStars),
    escapesCount: prev.escapesCount + 1,
  };
  await safeSet(STORAGE_KEY, JSON.stringify(next));
  return next;
}
