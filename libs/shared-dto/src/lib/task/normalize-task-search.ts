import { TASK_SEARCH_MAX_LENGTH } from '@freelance-platform/shared-types';

export function normalizeTaskSearch(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return undefined;
  }

  return trimmed.slice(0, TASK_SEARCH_MAX_LENGTH);
}
