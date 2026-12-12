export interface Neighbors {
  readonly position: number;
  readonly total: number;
  readonly prevId: string | null;
  readonly nextId: string | null;
}

export function findNeighbors(ids: readonly string[], currentId: string): Neighbors | null {
  const index = ids.indexOf(currentId);
  if (index === -1) return null;
  const total = ids.length;
  if (total < 2) return { position: 1, total, prevId: null, nextId: null };
  return {
    position: index + 1,
    total,
    prevId: ids[(index - 1 + total) % total] ?? null,
    nextId: ids[(index + 1) % total] ?? null,
  };
}
