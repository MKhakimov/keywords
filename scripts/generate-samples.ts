import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { RU_ALPHABET } from '../src/core/alphabet.ts';
import { dictionaryFromFile } from '../src/core/dictionary/loader.ts';
import { generatePuzzle } from '../src/core/puzzle/generatePuzzle.ts';
import type { Difficulty } from '../src/core/puzzle/types.ts';
import { verifyPuzzle } from '../src/core/puzzle/verifyPuzzle.ts';
import { createExport, exportFileName, parseExport, serializeExport } from '../src/storage/exchange.ts';

interface Sample {
  readonly number: number;
  readonly rubric: string;
  readonly heading: string;
  readonly riddle: string;
  readonly explanation: string;
  readonly answer: string;
  readonly theme: string;
  readonly difficulty: Exclude<Difficulty, 'easy'>;
}

const SAMPLES: readonly Sample[] = [
  {
    number: 1,
    rubric: 'Народная мудрость',
    heading: 'Задним числом',
    riddle: '«Что имеем — не храним, потерявши — …» Каким словом заканчивается эта пословица о запоздалом сожалении?',
    explanation: 'Её вспоминают, когда ценность привычного становится понятна только после утраты.',
    answer: 'плачем',
    theme: 'пословицы',
    difficulty: 'medium',
  },
  {
    number: 5,
    rubric: 'Народная загадка',
    heading: 'Гость без приглашения',
    riddle: 'Кто открывает ворота, не имея ни рук, ни ног?',
    explanation: 'Его не видно, зато хорошо слышно, как он гонит листья и свистит в трубе.',
    answer: 'ветер',
    theme: 'народные загадки',
    difficulty: 'medium',
  },
  {
    number: 6,
    rubric: 'Народная загадка',
    heading: 'Зелёная засада',
    riddle: 'Растёт у забора, жжётся без огня, а без перчаток её лучше не трогать. Что это?',
    explanation: 'Из неё варят весенние щи, хотя собирать её — то ещё испытание.',
    answer: 'крапива',
    theme: 'растения',
    difficulty: 'medium',
  },
  {
    number: 7,
    rubric: 'Игра слов',
    heading: 'Словарная ловушка',
    riddle: 'Какое слово в любом словаре всегда написано неверно?',
    explanation: 'Ответ спрятан в самом вопросе, если прочитать его буквально.',
    answer: 'неправильно',
    theme: 'игра слов',
    difficulty: 'hard',
  },
  {
    number: 8,
    rubric: 'Загадка',
    heading: 'Профессиональный риск',
    riddle: 'Что становится всё мокрее, чем лучше выполняет свою работу?',
    explanation: 'Висит в ванной и на кухне, а после бани без него не обойтись.',
    answer: 'полотенце',
    theme: 'быт',
    difficulty: 'medium',
  },
  {
    number: 10,
    rubric: 'Загадка',
    heading: 'То, что не удержишь',
    riddle: 'Оно легче пёрышка, но дольше пары минут его не удержит даже силач. Что это?',
    explanation: 'Его затаивают от волнения и переводят после бега.',
    answer: 'дыхание',
    theme: 'загадки',
    difficulty: 'hard',
  },
  {
    number: 11,
    rubric: 'Народная мудрость',
    heading: 'Слишком много заботы',
    riddle: '«У семи нянек дитя без …» Какое слово пропущено в пословице?',
    explanation: 'Когда ответственность делят на всех, каждый надеется на другого.',
    answer: 'глазу',
    theme: 'пословицы',
    difficulty: 'medium',
  },
  {
    number: 12,
    rubric: 'Народная мудрость',
    heading: 'Не гони лошадей',
    riddle: '«Тише едешь — … будешь». Какое слово пропущено в пословице?',
    explanation: 'Её любят повторять осторожные водители и противники спешки в любом деле.',
    answer: 'дальше',
    theme: 'пословицы',
    difficulty: 'medium',
  },
  {
    number: 13,
    rubric: 'Игра слов',
    heading: 'Арифметика гласных',
    riddle: 'В каком слове сорок гласных?',
    explanation: 'Считать гласные по одной бесполезно — надо прочитать слово по частям. Это ещё и птица.',
    answer: 'сорока',
    theme: 'игра слов',
    difficulty: 'hard',
  },
  {
    number: 15,
    rubric: 'Классика',
    heading: 'Первая строка',
    riddle: 'Каким словом заканчивается первая строка романа в стихах «Евгений Онегин»?',
    explanation: 'Роман открывается раздумьями молодого героя, который едет к тяжело больному родственнику.',
    answer: 'правил',
    theme: 'литература',
    difficulty: 'hard',
  },
  {
    number: 16,
    rubric: 'Крылатое слово',
    heading: 'Трудовые будни',
    riddle: 'Что, по известному выражению, бьёт бездельник?',
    explanation: 'Когда-то это были деревянные заготовки для ложек — работа настолько простая, что её считали почти безделицей.',
    answer: 'баклуши',
    theme: 'фразеологизмы',
    difficulty: 'hard',
  },
  {
    number: 18,
    rubric: 'Крылатое слово',
    heading: 'Неловкий момент',
    riddle: 'Куда, по известному выражению, попадает человек, оказавшийся в нелепом положении?',
    explanation: 'Когда-то так называли станок для витья верёвок, и попасть в него было по-настоящему опасно.',
    answer: 'впросак',
    theme: 'фразеологизмы',
    difficulty: 'hard',
  },
  {
    number: 19,
    rubric: 'Народная мудрость',
    heading: 'Скромник с секретом',
    riddle: '«В … черти водятся». Каких двух слов не хватает в пословице?',
    explanation: 'Так говорят о человеке, который кажется спокойным и незаметным, но способен всерьёз удивить.',
    answer: 'тихом омуте',
    theme: 'пословицы',
    difficulty: 'medium',
  },
  {
    number: 20,
    rubric: 'Крылатое слово',
    heading: 'Высокий лоб',
    riddle: 'Сколько и чего, по известному выражению, во лбу у очень умного человека?',
    explanation: 'Старинная мера длины — расстояние между растянутыми большим и указательным пальцами.',
    answer: 'семь пядей',
    theme: 'фразеологизмы',
    difficulty: 'hard',
  },
  {
    number: 22,
    rubric: 'Пушкинская биография',
    heading: 'Шесть лет за воротами',
    riddle: 'Он поступил туда в год открытия заведения, а на экзамене его стихи слушал Державин. Как называлась эта школа?',
    explanation: 'Заведение открылось в Царском Селе в 1811 году; Пушкин учился там до выпуска в 1817-м. Державин слушал его стихи на экзамене в 1815 году.',
    answer: 'лицей',
    theme: 'А.С. Пушкин',
    difficulty: 'hard',
  },
  {
    number: 23,
    rubric: 'Герой пушкинской поэмы',
    heading: 'Встреча у тёмного леса',
    riddle: 'В «Песни о вещем Олеге» навстречу князю выходит «покорный Перуну старик одному». Каким словом Пушкин называет этого прорицателя строкой выше?',
    explanation: 'Так в старину называли волхва или чародея. Именно он предсказывает князю смерть от любимого коня.',
    answer: 'кудесник',
    theme: 'А.С. Пушкин',
    difficulty: 'hard',
  },
  {
    number: 25,
    rubric: 'Пушкинская проза',
    heading: 'Венчание по ошибке',
    riddle: 'Как называется повесть из цикла «Повести Белкина», в которой дочь помещика тайно уезжает венчаться, а в церкви её обвенчивают с незнакомцем?',
    explanation: 'Настоящий жених в непогоду сбивается с дороги, а у аналоя вместо него случайно оказывается проезжий офицер. Тайна раскрывается спустя годы, при их новой встрече.',
    answer: 'Метель',
    theme: 'А.С. Пушкин',
    difficulty: 'hard',
  },
];

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'samples/dev');
const DEMO_OUT = resolve(ROOT, 'samples/demo');
const DEMO_NUMBERS: readonly number[] = [7, 8, 19, 20, 23];
const PUBLIC_ILLUSTRATIONS = resolve(ROOT, 'public/illustrations');
const ILLUSTRATION_DIRS = [PUBLIC_ILLUSTRATIONS, resolve(OUT, 'illustrations')];

const numberOf = (name: string) => /^(\d{2})-/u.exec(name.normalize('NFC'))?.[1];

async function illustrationFiles(): Promise<Map<number, string>> {
  const files = new Map<number, string>();
  for (const dir of ILLUSTRATION_DIRS) {
    for (const name of await readdir(dir)) {
      const match = /^(\d{2})-.+\.(jpe?g|png|webp)$/iu.exec(name.normalize('NFC'));
      if (match) files.set(Number(match[1]), match[0]);
    }
  }
  return files;
}

async function copyDemoSet(): Promise<void> {
  await mkdir(DEMO_OUT, { recursive: true });
  for (const name of await readdir(DEMO_OUT)) {
    if (name.endsWith('.json')) await rm(resolve(DEMO_OUT, name));
  }
  const files = (await readdir(OUT)).filter((name) => name.endsWith('.json'));
  const publicImages = new Set((await readdir(PUBLIC_ILLUSTRATIONS)).map((name) => numberOf(name)));
  for (const number of DEMO_NUMBERS) {
    if (!publicImages.has(String(number).padStart(2, '0'))) {
      throw new Error(`Картинка демо-сэмпла ${number} должна лежать в public/illustrations, иначе её не будет в сборке`);
    }
    const name = files.find((file) => Number(numberOf(file)) === number);
    if (!name) throw new Error(`Демо-сэмпл ${number} не найден в samples/dev`);
    await copyFile(resolve(OUT, name), resolve(DEMO_OUT, name));
  }
  console.log(`Демо-набор: ${DEMO_NUMBERS.join(', ')} → samples/demo`);
}

async function main(): Promise<void> {
  const raw: unknown = JSON.parse(await readFile(resolve(ROOT, 'public/dict/ru-nouns.v1.json'), 'utf8'));
  const dictionary = dictionaryFromFile(raw, RU_ALPHABET);
  await mkdir(OUT, { recursive: true });
  const images = await illustrationFiles();

  let failures = 0;
  const startNumber = Number(process.argv[2] ?? 1);
  if (!SAMPLES.some((sample) => sample.number === startNumber)) {
    throw new Error(`Начальный номер должен быть одним из: ${SAMPLES.map((sample) => sample.number).join(', ')}`);
  }

  for (const sample of SAMPLES) {
    if (sample.number < startNumber) continue;
    const now = new Date();
    const result = generatePuzzle(
      {
        id: randomUUID(),
        title: sample.heading,
        theme: sample.theme,
        difficulty: sample.difficulty,
        seed: 999 + sample.number,
        createdAt: now.toISOString(),
        editorial: {
          rubric: sample.rubric,
          heading: sample.heading,
          riddle: sample.riddle,
          explanation: sample.explanation,
          answer: sample.answer,
        },
        illustration: images.has(sample.number)
          ? {
              src: `/illustrations/${images.get(sample.number)}`,
              alt: `Иллюстрация к загадке «${sample.heading}»`,
              prompt: '',
              placeholder: false,
            }
          : {
              src: '/illustrations/placeholder.webp',
              alt: 'Иллюстрация-заглушка: двое беседуют в комнате',
              prompt: '',
              placeholder: true,
            },
      },
      { dictionary, alphabet: RU_ALPHABET },
    );
    const number = String(sample.number).padStart(2, '0');
    if (result.status !== 'ok') {
      failures += 1;
      console.error(`${number} «${sample.answer}»: ${result.reason}`);
      continue;
    }

    const record = {
      id: result.puzzle.meta.id,
      puzzle: result.puzzle,
      progress: {},
      solved: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    const text = serializeExport(createExport([record], now));

    const parsed = parseExport(text, RU_ALPHABET.id);
    const item = parsed.items[0];
    const report = item ? verifyPuzzle(item.puzzle, { dictionary, alphabet: RU_ALPHABET }) : null;
    if (parsed.rejected.length > 0 || !report?.valid) {
      failures += 1;
      console.error(`${number} «${sample.answer}»: файл не прошёл повторную проверку`);
      continue;
    }

    const fileName = `${number}-${exportFileName([record], now).replace(/^keywords-/, '').replace(/-\d{4}-\d{2}-\d{2}\.json$/, '')}.json`;
    await writeFile(resolve(OUT, fileName), text);
    const p = result.puzzle;
    console.log(
      `${number} ${sample.difficulty.padEnd(6)} ${p.answerParts.map((a) => a.text).join(' ').padEnd(12)} слов ${p.words.length}, подсказок ${p.givens.length}, картинка ${p.illustration.src} → samples/dev/${fileName}`,
    );
  }

  if (failures > 0) {
    console.error(`Не удалось: ${failures}`);
    process.exitCode = 1;
    return;
  }
  await copyDemoSet();
}

await main();
