// =============================================================================
// Nexova Solutions — Collection Utilities
// =============================================================================
// Funciones para filtrar, ordenar y manipular colecciones de elementos.
// Todas son funciones puras: no modifican el array original.

import type {
  FilterCriteria,
  SortCriteria,
  SortDirection,
} from '../types/models.js';

// ---------------------------------------------------------------------------
// Filtrado
// ---------------------------------------------------------------------------

/**
 * Filtra un array aplicando un único criterio.
 * Ejemplo: filterBy(users, 'age', 18, 'gte') → usuarios con age >= 18.
 */
export function filterBy<T>(
  items: T[],
  field: keyof T,
  value: unknown,
  operator: FilterCriteria<T>['operator'] = 'eq',
): T[] {
  return items.filter((item) => compareField(item[field], value, operator));
}

/**
 * Filtra un array aplicando múltiples criterios (todos deben cumplirse).
 * Ejemplo: filterByAll(items, [{ field: 'status', value: 'active' }, { field: 'age', value: 18, operator: 'gte' }])
 */
export function filterByAll<T>(
  items: T[],
  criteria: FilterCriteria<T>[],
): T[] {
  return items.filter((item) =>
    criteria.every((c) => compareField(item[c.field], c.value, c.operator ?? 'eq')),
  );
}

/**
 * Filtra un array aplicando múltiples criterios (al menos uno debe cumplirse).
 */
export function filterByAny<T>(
  items: T[],
  criteria: FilterCriteria<T>[],
): T[] {
  return items.filter((item) =>
    criteria.some((c) => compareField(item[c.field], c.value, c.operator ?? 'eq')),
  );
}

// ---------------------------------------------------------------------------
// Ordenamiento
// ---------------------------------------------------------------------------

/**
 * Ordena un array por un campo, en orden ascendente o descendente.
 * No muta el array original.
 */
export function sortBy<T>(
  items: T[],
  field: keyof T,
  direction: SortDirection = 'asc',
): T[] {
  const sorted = [...items];
  sorted.sort((a, b) => {
    const aVal = a[field];
    const bVal = b[field];
    const cmp = compareValues(aVal, bVal);
    return direction === 'asc' ? cmp : -cmp;
  });
  return sorted;
}

/**
 * Ordena un array por múltiples campos en secuencia.
 * El primer criterio tiene prioridad; si hay empate se usa el siguiente.
 */
export function sortByMultiple<T>(
  items: T[],
  criteria: SortCriteria<T>[],
): T[] {
  const sorted = [...items];
  sorted.sort((a, b) => {
    for (const { field, direction } of criteria) {
      const cmp = compareValues(a[field], b[field]);
      if (cmp !== 0) return direction === 'asc' ? cmp : -cmp;
    }
    return 0;
  });
  return sorted;
}

// ---------------------------------------------------------------------------
// Paginación
// ---------------------------------------------------------------------------

/**
 * Extrae una página de resultados.
 * pageNumber empieza en 1 (primera página).
 */
export function paginate<T>(
  items: T[],
  pageNumber: number,
  pageSize: number,
): { items: T[]; total: number; page: number; totalPages: number } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(pageNumber, totalPages));
  const start = (page - 1) * pageSize;
  const sliced = items.slice(start, start + pageSize);

  return { items: sliced, total, page, totalPages };
}

// ---------------------------------------------------------------------------
// Útiles
// ---------------------------------------------------------------------------

/**
 * Obtiene los valores únicos de un campo en una colección.
 */
export function distinct<T, K extends keyof T>(items: T[], field: K): T[K][] {
  const seen = new Set<T[K]>();
  for (const item of items) {
    seen.add(item[field]);
  }
  return Array.from(seen);
}

/**
 * Cuenta elementos que cumplen una condición.
 */
export function countWhere<T>(
  items: T[],
  predicate: (item: T) => boolean,
): number {
  return items.reduce((acc, item) => (predicate(item) ? acc + 1 : acc), 0);
}

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------

function compareField<T>(
  itemValue: T,
  filterValue: unknown,
  operator: FilterCriteria<unknown>['operator'],
): boolean {
  switch (operator) {
    case 'eq':
      return itemValue === filterValue;
    case 'neq':
      return itemValue !== filterValue;
    case 'gt':
      return (itemValue as number) > (filterValue as number);
    case 'gte':
      return (itemValue as number) >= (filterValue as number);
    case 'lt':
      return (itemValue as number) < (filterValue as number);
    case 'lte':
      return (itemValue as number) <= (filterValue as number);
    case 'contains':
      if (typeof itemValue === 'string' && typeof filterValue === 'string') {
        return itemValue.toLowerCase().includes(filterValue.toLowerCase());
      }
      if (Array.isArray(itemValue)) {
        return itemValue.some((v) =>
          typeof v === 'string'
            ? v.toLowerCase() === String(filterValue).toLowerCase()
            : v === filterValue,
        );
      }
      return false;
    case 'in':
      return Array.isArray(filterValue) && filterValue.includes(itemValue);
    default:
      return itemValue === filterValue;
  }
}

function compareValues<T>(a: T, b: T): number {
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
