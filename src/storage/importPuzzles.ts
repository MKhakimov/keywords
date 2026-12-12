import type { Puzzle } from '../core/puzzle/types.ts';
import type { ValidationReport } from '../core/validate/report.ts';
import type { ExportItem, RejectedItem } from './exchange.ts';
import { ExchangeError, parseExport } from './exchange.ts';

export interface ImportDeps {
  readonly alphabetId: string;
  readonly validate: (puzzle: Puzzle) => Promise<ValidationReport>;
  readonly store: (item: ExportItem) => Promise<'added' | 'exists'>;
}

export interface ImportReport {
  readonly added: readonly string[];
  readonly skipped: readonly string[];
  readonly rejected: readonly RejectedItem[];
}

export interface ImportSource {
  readonly name: string;
  readonly read: () => Promise<string>;
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

const headingOf = (puzzle: Puzzle) => `«${puzzle.editorial.heading || puzzle.meta.title || puzzle.meta.id}»`;

export async function importPuzzles(text: string, deps: ImportDeps): Promise<ImportReport> {
  const parsed = parseExport(text, deps.alphabetId);
  const added: string[] = [];
  const skipped: string[] = [];
  const rejected: RejectedItem[] = [...parsed.rejected];

  for (const item of parsed.items) {
    const label = headingOf(item.puzzle);
    let report: ValidationReport;
    try {
      report = await deps.validate(item.puzzle);
    } catch (error) {
      rejected.push({ label, reason: `проверка не выполнена: ${errorText(error)}` });
      continue;
    }
    if (!report.valid) {
      const reasons = report.issues.map((issue) => issue.message);
      const failed = report.checks.filter((c) => c.status !== 'passed').map((c) => c.title);
      rejected.push({ label, reason: `не прошла проверку: ${(reasons.length ? reasons : failed).slice(0, 3).join('; ')}` });
      continue;
    }
    const result = await deps.store({ ...item, puzzle: { ...item.puzzle, validation: report } });
    (result === 'added' ? added : skipped).push(label);
  }

  return { added, skipped, rejected };
}

export async function importFiles(sources: readonly ImportSource[], deps: ImportDeps): Promise<ImportReport> {
  const added: string[] = [];
  const skipped: string[] = [];
  const rejected: RejectedItem[] = [];
  const several = sources.length > 1;

  for (const source of sources) {
    const fail = (error: unknown) => rejected.push({ label: source.name, reason: `файл не прочитан — ${errorText(error)}` });
    let text: string;
    try {
      text = await source.read();
    } catch (error) {
      fail(error);
      continue;
    }
    let report: ImportReport;
    try {
      report = await importPuzzles(text, deps);
    } catch (error) {
      if (!(error instanceof ExchangeError)) throw error;
      fail(error);
      continue;
    }
    added.push(...report.added);
    skipped.push(...report.skipped);
    rejected.push(...(several ? report.rejected.map((r) => ({ ...r, label: `${source.name}, ${r.label}` })) : report.rejected));
  }

  return { added, skipped, rejected };
}
