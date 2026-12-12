import type { ImportSource } from '../../storage/importPuzzles.ts';

const files = import.meta.glob<string>('@samples/*.json', { query: '?raw', import: 'default' });

export const SAMPLE_SOURCES: readonly ImportSource[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, read]) => ({ name: path.split('/').at(-1) ?? path, read }));
