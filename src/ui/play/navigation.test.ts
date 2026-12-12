import { describe, expect, it } from 'vitest';
import { findNeighbors } from './navigation.ts';

describe('findNeighbors', () => {
  const ids = ['a', 'b', 'c'];

  it('возвращает соседей и позицию в середине списка', () => {
    expect(findNeighbors(ids, 'b')).toEqual({ position: 2, total: 3, prevId: 'a', nextId: 'c' });
  });

  it('листает по кругу на краях', () => {
    expect(findNeighbors(ids, 'a')).toMatchObject({ position: 1, prevId: 'c', nextId: 'b' });
    expect(findNeighbors(ids, 'c')).toMatchObject({ position: 3, prevId: 'b', nextId: 'a' });
  });

  it('у единственной головоломки нет соседей', () => {
    expect(findNeighbors(['a'], 'a')).toEqual({ position: 1, total: 1, prevId: null, nextId: null });
  });

  it('если текущей нет в списке — навигации нет', () => {
    expect(findNeighbors(ids, 'x')).toBeNull();
    expect(findNeighbors([], 'x')).toBeNull();
  });
});
