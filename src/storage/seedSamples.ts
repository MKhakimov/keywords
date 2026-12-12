import type { ImportDeps, ImportReport, ImportSource } from './importPuzzles.ts';
import { importFiles } from './importPuzzles.ts';

export interface SeedDeps extends ImportDeps {
  readonly isEmpty: () => Promise<boolean>;
}

export async function seedIfEmpty(sources: readonly ImportSource[], deps: SeedDeps): Promise<ImportReport | null> {
  if (sources.length === 0 || !(await deps.isEmpty())) return null;
  return importFiles(sources, deps);
}
