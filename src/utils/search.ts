// =============================================================================
// Nexova Solutions — Search Utilities
// =============================================================================
// Búsqueda lineal para arrays desordenados y búsqueda binaria para arrays
// previamente ordenados. Cada función es pura y maneja casos vacíos.

import type { SortDirection } from '../types/models.js';

// ---------------------------------------------------------------------------
// Búsqueda lineal — O(n)
// ---------------------------------------------------------------------------

/**
 * Busca la primera ocurrencia de un elemento que cumpla la condición.
 * Devuelve el elemento o `undefined` si no se encuentra.
 * Ideal para arrays desordenados o cuando solo se necesita una coincidencia.
 */
export function linearFind<T>(
  items: T[],
  predicate: (item: T) => boolean,
): T | undefined {
  for (let i = 0; i < items.length; i++) {
    if (predicate(items[i])) {
      return items[i];
    }
  }
  return undefined;
}

/**
 * Busca todas las ocurrencias que cumplan la condición.
 */
export function linearFilter<T>(
  items: T[],
  predicate: (item: T) => boolean,
): T[] {
  const result: T[] = [];
  for (let i = 0; i < items.length; i++) {
    if (predicate(items[i])) {
      result.push(items[i]);
    }
  }
  return result;
}

/**
 * Busca un elemento por el valor exacto de un campo.
 * Útil cuando no se tiene un índice ni orden preestablecido.
 */
export function linearFindByField<T>(
  items: T[],
  field: keyof T,
  value: unknown,
): T | undefined {
  return linearFind(items, (item) => item[field] === value);
}

// ---------------------------------------------------------------------------
// Búsqueda binaria — O(log n)
// ---------------------------------------------------------------------------

/**
 * Busca un elemento en un array ordenado usando búsqueda binaria.
 *
 * Requisitos:
 * - El array debe estar ordenado por `field` en la `direction` indicada.
 * - Si el array está vacío, devuelve `undefined`.
 *
 * Devuelve el elemento encontrado o `undefined` si no existe.
 */
export function binaryFindByField<T>(
  sortedItems: T[],
  field: keyof T,
  targetValue: T[keyof T],
  direction: SortDirection = 'asc',
): T | undefined {
  if (sortedItems.length === 0) return undefined;

  let left = 0;
  let right = sortedItems.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midValue = sortedItems[mid][field];

    const cmp = compareSearchValues(midValue, targetValue);
    const adjustedCmp = direction === 'asc' ? cmp : -cmp;

    if (adjustedCmp === 0) {
      return sortedItems[mid];
    }
    if (adjustedCmp < 0) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return undefined;
}

/**
 * Busca un elemento numérico en un array ordenado por un campo numérico.
 * Devuelve el elemento cuyo campo es igual al objetivo, o `undefined`.
 *
 * Versión especializada para valores numéricos, con tipado más preciso.
 */
export function binaryFindByNumericField<T>(
  sortedItems: T[],
  field: keyof T,
  targetValue: number,
  direction: SortDirection = 'asc',
): T | undefined {
  if (sortedItems.length === 0) return undefined;

  let left = 0;
  let right = sortedItems.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midValue = Number(sortedItems[mid][field]);

    const diff = direction === 'asc' ? midValue - targetValue : targetValue - midValue;

    if (diff === 0) {
      return sortedItems[mid];
    }
    if (diff < 0) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return undefined;
}

/**
 * Busca el rango de elementos cuyos valores en `field` están entre `min` y `max`
 * (inclusive) en un array ordenado.
 *
 * Devuelve todos los elementos dentro del rango. Si no hay ninguno, array vacío.
 */
export function binaryFindRange<T>(
  sortedItems: T[],
  field: keyof T,
  minValue: number,
  maxValue: number,
  direction: SortDirection = 'asc',
): T[] {
  if (sortedItems.length === 0) return [];

  // Encuentra el índice del primer elemento >= minValue
  let left = 0;
  let right = sortedItems.length - 1;
  let startIdx = -1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midValue = Number(sortedItems[mid][field]);
    const adjustedMid = direction === 'asc' ? midValue : -midValue;
    const adjustedMin = direction === 'asc' ? minValue : -maxValue;

    if (adjustedMid >= adjustedMin) {
      startIdx = mid;
      right = mid - 1;
    } else {
      left = mid + 1;
    }
  }

  if (startIdx === -1) return [];

  // Encuentra el índice del último elemento <= maxValue
  left = startIdx;
  right = sortedItems.length - 1;
  let endIdx = -1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midValue = Number(sortedItems[mid][field]);
    const adjustedMid = direction === 'asc' ? midValue : -midValue;
    const adjustedMax = direction === 'asc' ? maxValue : -minValue;

    if (adjustedMid <= adjustedMax) {
      endIdx = mid;
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  if (endIdx === -1) return [];

  return sortedItems.slice(startIdx, endIdx + 1);
}

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------

function compareSearchValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b);
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return a < b ? -1 : 1;
}
