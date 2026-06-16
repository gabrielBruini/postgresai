import { z } from 'zod';

const LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

/**
 * Normalizes the severity value coming from the LLM.
 *
 * Local models frequently drift: lowercase (`"high"`), surrounding whitespace,
 * trailing noise (`"high (500ms)"`), or echoing the prompt placeholder
 * (`"LOW|MEDIUM|HIGH|CRITICAL"` / `"MEDIUM|LOW"`). We pick the first known
 * level that appears and fall back to MEDIUM, so a noisy severity never
 * turns the whole report into a 500.
 */
export const SeveritySchema = z.preprocess((value) => {
  if (typeof value !== 'string') return 'MEDIUM';
  const upper = value.toUpperCase();

  let best: (typeof LEVELS)[number] | null = null;
  let bestIdx = Infinity;
  for (const level of LEVELS) {
    const idx = upper.indexOf(level);
    if (idx !== -1 && idx < bestIdx) {
      bestIdx = idx;
      best = level;
    }
  }

  return best ?? 'MEDIUM';
}, z.enum(LEVELS));
