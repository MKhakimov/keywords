import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { RU_ALPHABET } from '../src/core/alphabet.ts';
import { dictionaryFromFile } from '../src/core/dictionary/loader.ts';
import { verifyPuzzle } from '../src/core/puzzle/verifyPuzzle.ts';
import { parseExport } from '../src/storage/exchange.ts';
import type { ImportSource } from '../src/storage/importPuzzles.ts';
import { PuzzleRepository } from '../src/storage/puzzleRepository.ts';
import { seedIfEmpty } from '../src/storage/seedSamples.ts';

const ROOT = resolve(import.meta.dirname, '..');
const DEV = resolve(ROOT, 'samples/dev');
const DEMO = resolve(ROOT, 'samples/demo');
const PUBLIC_ILLUSTRATIONS = resolve(ROOT, 'public/illustrations');
const DEV_ILLUSTRATIONS = resolve(DEV, 'illustrations');

const dictionary = dictionaryFromFile(JSON.parse(readFileSync(resolve(ROOT, 'public/dict/ru-nouns.v1.json'), 'utf8')), RU_ALPHABET);

const jsonFiles = (dir: string) => readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
const read = (dir: string, name: string) => readFileSync(resolve(dir, name), 'utf8');
const illustrationName = (src: string) => src.replace(/^\/illustrations\//u, '');

const sources = (dir: string): ImportSource[] =>
  jsonFiles(dir).map((name) => ({ name, read: () => Promise.resolve(read(dir, name)) }));

describe('сэмплы', () => {
  it('демо-набор — точные копии сэмплов из samples/dev', () => {
    const demo = jsonFiles(DEMO);
    expect(demo.length).toBeGreaterThan(0);
    for (const name of demo) expect(read(DEMO, name), name).toBe(read(DEV, name));
  });

  it('каждый сэмпл проходит проверку, а его картинка есть там, откуда её отдадут', () => {
    const demo = new Set(jsonFiles(DEMO));
    for (const name of jsonFiles(DEV)) {
      const parsed = parseExport(read(DEV, name), RU_ALPHABET.id);
      expect(parsed.rejected, name).toEqual([]);
      for (const item of parsed.items) {
        expect(verifyPuzzle(item.puzzle, { dictionary, alphabet: RU_ALPHABET }).valid, name).toBe(true);
        const image = illustrationName(item.puzzle.illustration.src);
        const inPublic = existsSync(resolve(PUBLIC_ILLUSTRATIONS, image));
        if (demo.has(name)) expect(inPublic, `${name}: ${image} должна быть в public/illustrations`).toBe(true);
        else expect(inPublic || existsSync(resolve(DEV_ILLUSTRATIONS, image)), `${name}: ${image}`).toBe(true);
      }
    }
  });

  it('в public/illustrations нет картинок, которые не нужны демо-набору', () => {
    const used = new Set(['placeholder.webp']);
    for (const name of jsonFiles(DEMO)) {
      for (const item of parseExport(read(DEMO, name), RU_ALPHABET.id).items) used.add(illustrationName(item.puzzle.illustration.src));
    }
    expect(readdirSync(PUBLIC_ILLUSTRATIONS).filter((file) => !used.has(file))).toEqual([]);
  });
});

describe('seedIfEmpty', () => {
  const deps = (repository: PuzzleRepository) => ({
    alphabetId: RU_ALPHABET.id,
    validate: (puzzle: Parameters<typeof verifyPuzzle>[0]) => Promise.resolve(verifyPuzzle(puzzle, { dictionary, alphabet: RU_ALPHABET })),
    store: (item: Parameters<PuzzleRepository['importItem']>[0]) => repository.importItem(item),
    isEmpty: async () => (await repository.list()).length === 0,
  });

  it('загружает сэмплы в пустую библиотеку и не трогает непустую', async () => {
    const repository = new PuzzleRepository({ dbName: 'seed-test', factory: new IDBFactory() });
    const demo = sources(DEMO);

    const first = await seedIfEmpty(demo, deps(repository));
    expect(first?.added).toHaveLength(demo.length);
    expect(first?.rejected).toEqual([]);
    expect(await repository.list()).toHaveLength(demo.length);

    const firstItem = (await repository.list())[0];
    if (firstItem) await repository.delete(firstItem.id);
    expect(await seedIfEmpty(demo, deps(repository))).toBeNull();
    expect(await repository.list()).toHaveLength(demo.length - 1);
    repository.close();
  });

  it('при одновременном запуске не создаёт дублей', async () => {
    const repository = new PuzzleRepository({ dbName: 'seed-race', factory: new IDBFactory() });
    const demo = sources(DEMO);
    await Promise.all([seedIfEmpty(demo, deps(repository)), seedIfEmpty(demo, deps(repository))]);
    expect(await repository.list()).toHaveLength(demo.length);
    repository.close();
  });
});
