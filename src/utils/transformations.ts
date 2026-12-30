// =============================================================================
// Nexova Solutions — Transformations & Aggregations
// =============================================================================
// Funciones para generar reportes: conteos, sumas, promedios, máximos y
// mínimos a partir de colecciones de objetos. Todas son funciones puras con
// tipado explícito.

import type { CategoryCount, NumericSummary } from '../types/models.js';

// ---------------------------------------------------------------------------
// Conteos por categoría
// ---------------------------------------------------------------------------

/**
 * Cuenta cuántos elementos hay por cada valor de un campo.
 * Útil para reportes como "candidatos por estado" o "tickets por prioridad".
 *
 * @returns Array de { category: string, count: number } ordenado de mayor a menor.
 */
export function countByCategory<T, K extends keyof T>(
  items: T[],
  field: K,
): CategoryCount[] {
  const counts = new Map<string, number>();

  for (const item of items) {
    const value = item[field];
    const key = value != null ? String(value) : 'unknown';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Cuenta elementos por categoría aplicando primero una transformación
 * al campo. Útil para agrupar por rangos o valores derivados.
 *
 * Ejemplo: countByTransformed(items, 'experienceYears', (y) => {
 *   if (y < 2) return 'junior';
 *   if (y < 5) return 'mid';
 *   return 'senior';
 * });
 */
export function countByTransformed<T>(
  items: T[],
  extractor: (item: T) => string,
): CategoryCount[] {
  const counts = new Map<string, number>();

  for (const item of items) {
    const key = extractor(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

// ---------------------------------------------------------------------------
// Resúmenes numéricos
// ---------------------------------------------------------------------------

/**
 * Calcula un resumen numérico completo (count, sum, average, min, max)
 * para los valores de un campo numérico en una colección.
 *
 * Si la colección está vacía, devuelve 0 en todos los valores numéricos.
 */
export function numericSummary<T>(
  items: T[],
  field: keyof T,
): NumericSummary {
  if (items.length === 0) {
    return { count: 0, sum: 0, average: 0, min: 0, max: 0 };
  }

  const values: number[] = [];

  for (const item of items) {
    const v = item[field];
    if (typeof v === 'number') {
      values.push(v);
    }
  }

  if (values.length === 0) {
    return { count: 0, sum: 0, average: 0, min: 0, max: 0 };
  }

  const sum = values.reduce((acc, v) => acc + v, 0);
  const min = Math.min(...values);
  const max = Math.max(...values);

  return {
    count: values.length,
    sum,
    average: sum / values.length,
    min,
    max,
  };
}

// ---------------------------------------------------------------------------
// Suma
// ---------------------------------------------------------------------------

/**
 * Suma los valores de un campo numérico en la colección.
 */
export function sumOf<T>(
  items: T[],
  field: keyof T,
): number {
  return items.reduce<number>((acc, item) => {
    const v = item[field];
    return acc + (typeof v === 'number' ? v : 0);
  }, 0);
}

// ---------------------------------------------------------------------------
// Promedio
// ---------------------------------------------------------------------------

/**
 * Calcula el promedio de un campo numérico.
 * Devuelve 0 si la colección está vacía.
 */
export function averageOf<T>(
  items: T[],
  field: keyof T,
): number {
  if (items.length === 0) return 0;
  return sumOf(items, field) / items.length;
}

// ---------------------------------------------------------------------------
// Máximo y mínimo
// ---------------------------------------------------------------------------

/**
 * Encuentra el elemento con el valor máximo en un campo.
 * Devuelve `undefined` si la colección está vacía.
 */
export function maxBy<T>(
  items: T[],
  field: keyof T,
): T | undefined {
  if (items.length === 0) return undefined;

  let best = items[0];
  let bestValue = items[0][field];

  for (let i = 1; i < items.length; i++) {
    const currentValue = items[i][field];
    if (currentValue > bestValue) {
      best = items[i];
      bestValue = currentValue;
    }
  }

  return best;
}

/**
 * Encuentra el elemento con el valor mínimo en un campo.
 * Devuelve `undefined` si la colección está vacía.
 */
export function minBy<T>(
  items: T[],
  field: keyof T,
): T | undefined {
  if (items.length === 0) return undefined;

  let best = items[0];
  let bestValue = items[0][field];

  for (let i = 1; i < items.length; i++) {
    const currentValue = items[i][field];
    if (currentValue < bestValue) {
      best = items[i];
      bestValue = currentValue;
    }
  }

  return best;
}

// ---------------------------------------------------------------------------
// Reportes combinados
// ---------------------------------------------------------------------------

/**
 * Genera un reporte completo de una colección: conteo por categoría de un
 * campo, más resumen numérico de otro campo.
 *
 * Ejemplo: generateReport(candidates, 'status', 'experienceYears')
 * → conteo de candidatos por estado + resumen de años de experiencia.
 */
export function generateReport<T>(
  items: T[],
  categoryField: keyof T,
  numericField: keyof T,
): { byCategory: CategoryCount[]; numericSummary: NumericSummary } {
  return {
    byCategory: countByCategory(items, categoryField),
    numericSummary: numericSummary(items, numericField),
  };
}

/**
 * Agrupa elementos por el valor de un campo.
 * Devuelve un mapa donde cada clave es el valor del campo y el valor
 * es el array de elementos que comparten ese valor.
 */
export function groupBy<T, K extends keyof T>(
  items: T[],
  field: K,
): Map<T[K], T[]> {
  const groups = new Map<T[K], T[]>();

  for (const item of items) {
    const key = item[field];
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }

  return groups;
}
