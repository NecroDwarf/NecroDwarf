// Offline import of the reviewed 1.3 source. Never writes to the game repository.
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import { format } from "prettier";
import { paradoxRelease } from "../src/app/projects/maniac/changelogs/content/1.3.ts";

const root =
  process.env.MANIAC_SOURCE_ROOT || "E:/coding/Github/Maniac-mod-evolution";
const commit = execFileSync(
  "git",
  ["-c", `safe.directory=${root}`, "-C", root, "rev-parse", "HEAD"],
  { encoding: "utf8" },
).trim();
if (commit !== "73c914e0bfeb8eb3ec111d20baea11fe25403216")
  throw new Error("Review the new game commit before importing: " + commit);
const base = "src/app/projects/maniac/",
  data = base + "wiki/data/",
  out = data + "paradox/",
  art = base + "assets/releases/paradox/wiki/";
await mkdir(out, { recursive: true });
await mkdir(art + "characters", { recursive: true });
const java = "src/main/java/org/example/maniacrevolution/",
  resources = "src/main/resources/assets/maniacrev/";
const read = (path) => readFile(root + "/" + path, "utf8");
const json = async (path, value) =>
  writeFile(path, JSON.stringify(value, null, 2) + "\n");
const lang = JSON.parse(await read(resources + "lang/ru_ru.json"));
const evidence = (...paths) =>
  paths.map((path) => ({
    path:
      path.startsWith("src/") || path.startsWith("docs/") ? path : java + path,
  }));
const block = (name) =>
  paradoxRelease.sections
    .flatMap((s) => s.blocks)
    .find((b) => b.title === name);
const prose = (b) => [
  ...(b.lead ? [b.lead] : []),
  ...b.points.map((p) => p.label + ": " + p.text),
  ...(b.notice ? [b.notice] : []),
];
const stat = (key, label, value, unit) => ({ key, label, value, unit });
const stats = (...rows) => rows.map((r) => stat(...r));
const entities = [],
  patches = {},
  references = {},
  systems = {},
  characters = {},
  assets = [],
  changes = [];
function add(kind, slug, name, entry, paths) {
  const id = kind + ":" + slug;
  entities.push({
    id,
    kind,
    slug,
    name,
    data: entry,
    evidence: evidence(...paths),
  });
  changes.push({
    id,
    operation: "added",
    editorial: "Добавлено: " + name + ".",
    evidence: evidence(...paths),
  });
  return id;
}
function patch(id, entry, paths) {
  patches[id] = {
    data: { ...(patches[id]?.data ?? {}), ...entry },
    evidence: evidence(...paths),
  };
}
function ref(
  id,
  description,
  conditions = [],
  availability = {},
  notes = [],
  paths = [],
) {
  references[id] = {
    id,
    description,
    conditions,
    availability,
    notes,
    evidence: evidence(...paths),
  };
}
function sys(id, description, sections, notes = [], paths = []) {
  systems[id] = {
    id,
    description,
    sections,
    notes,
    evidence: evidence(...paths),
  };
}
function notesSection(title, paragraphs) {
  return { title, paragraphs };
}

const newCharacters = {
  warden: {
    name: "Варден",
    abilities: ["warden-sniff", "warden-wave", "warden-melee"],
    items: [],
    mechanics: ["warden-senses"],
  },
  scp_173: {
    name: "SCP-173",
    abilities: ["scp173-tension", "scp173-blackout", "scp173-melee"],
    items: [],
    mechanics: ["scp173-gaze"],
  },
  techies: {
    name: "Течис",
    abilities: ["mine-placement", "remote-detonation"],
    items: [
      "techies-helmet",
      "techies-remote",
      "techies-mine-red",
      "techies-mine-green",
      "techies-mine-blue",
    ],
    mechanics: ["mines"],
  },
  helsing: {
    name: "Хельсинг",
    abilities: ["enchanted-blood", "prey-study"],
    items: [
      "helsing-crossbow",
      "helsing-hat",
      "helsing-iron-bolt",
      "helsing-rune-bolt",
      "helsing-silver-bolt",
      "helsing-enchanted-bolt",
    ],
    mechanics: ["helsing-hunt"],
  },
  forester: {
    name: "Лесничий",
    abilities: [],
    items: ["forester-trap", "pepper-canister", "forester-flashlight"],
    mechanics: ["forester-equipment"],
  },
  engineer: {
    name: "Инженер",
    abilities: ["engineer-workshop", "engineer-protection"],
    items: [
      "engineer-tablet",
      "engineer-remote",
      "engineer-barricade",
      "engineer-panel",
      "engineer-scrap",
    ],
    mechanics: ["engineering"],
  },
};
const browser = await chromium.launch({
  channel: process.env.MANIAC_BROWSER || "msedge",
  headless: true,
});
const page = await browser.newPage();
const sourceFiles = [];
async function picture(path, target, maxSide) {
  const bytes = await readFile(root + "/" + path);
  const rendered = await page.evaluate(
    async ({ data, maxSide }) => {
      const img = new Image();
      img.src = data;
      await img.decode();
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return {
        data: canvas.toDataURL("image/webp", 0.9),
        width: canvas.width,
        height: canvas.height,
      };
    },
    { data: "data:image/png;base64," + bytes.toString("base64"), maxSide },
  );
  const result = Buffer.from(rendered.data.split(",")[1], "base64");
  await writeFile(art + target, result);
  sourceFiles.push({
    path,
    sourceSha256: createHash("sha256").update(bytes).digest("hex"),
    target,
    sha256: createHash("sha256").update(result).digest("hex"),
  });
  return { width: rendered.width, height: rendered.height };
}
try {
  const registry = await read(java + "character/CharacterRegistry.java");
  const classes = [...registry.matchAll(/register\(new (\w+)\(\)\)/g)].map(
    (m) => m[1],
  );
  const old = JSON.parse(
    await readFile(data + "character-catalog.json", "utf8"),
  );
  const routeMeta = [];
  const frescos = [];
  for (const klass of classes) {
    const side =
      /Warden|Scp173|Pudge|Death|Agent|Ursa|PlagueDoctor|Ghost|Freddy|Keeper/.test(
        klass,
      )
        ? "maniac"
        : "survivor";
    const path = java + `character/${side}/${klass}.java`,
      code = await read(path);
    const m = code.match(
      /super\("([^"]+)",\s*"([^"]+)",\s*CharacterType\.\w+,\s*"([^"]*)",[\s\S]*?,\s*(\d+)\);/,
    );
    if (!m) throw new Error("Class parser: " + klass);
    const [, gameId, fallback, description, difficulty] = m,
      slug = gameId.replaceAll("_", "-"),
      id = "character:" + slug;
    const name = lang[`character.maniacrev.${gameId}.name`] || fallback;
    const tags = [...code.matchAll(/addTag\("([^"]+)"\)/g)].map((m) => m[1]);
    const fresh = newCharacters[gameId],
      b = fresh ? block(fresh.name) : null;
    let features = [
      ...code
        .replaceAll('" + DeathScytheItem.TELEPORT_COOLDOWN_SECONDS', '" + "70"')
        .matchAll(/addFeature\(([\s\S]*?)\);/g),
    ].map((m) => {
      const s = [...m[1].matchAll(/"((?:\\.|[^"\\])*)"/g)].map((m) =>
        JSON.parse('"' + m[1] + '"'),
      );
      return { name: s[0], description: s.slice(1).join("") };
    });
    if (b)
      features = b.points.map((p) => ({ name: p.label, description: p.text }));
    characters[id] = { gameId, features };
    const entry = {
      gameId,
      role: side,
      style: tags.slice(0, 2).join(" · "),
      sourceDescription: description,
      difficulty: Number(difficulty),
      tags,
    };
    if (gameId === "techies")
      entry.difficulty =
        (lang["character.maniacrev.techies.difficulty"]?.match(/★/g) || [])
          .length || 0;
    if (fresh) {
      add(
        "character",
        slug,
        name,
        {
          ...entry,
          description: b.lead,
          abilityIds: fresh.abilities.map((s) => "ability:" + s),
          itemIds: fresh.items.map((s) => "item:" + s),
          relatedIds: fresh.mechanics.map((s) => "mechanic:" + s),
        },
        [path, java + "character/CharacterRegistry.java"],
      );
    } else {
      patch(id, entry, [path]);
    }
    if (id === "character:death")
      patch(
        id,
        { abilityIds: ["ability:death-teleport", "ability:death-sense"] },
        [path, "death/DeathSenseManager.java"],
      );
    const original = old.find((c) => c.gameId === gameId);
    let large =
      code.match(
        /getFrescoTexture\(\)[\s\S]*?"(textures\/gui\/frescos\/[^"]+)"/,
      )?.[1] || `textures/gui/frescos/${gameId}_portrait_refresh.png`;
    let card =
      code.match(
        /getSelectionFrescoTexture\(\)[\s\S]*?"(textures\/gui\/frescos\/[^"]+)"/,
      )?.[1] || `textures/gui/frescos/${gameId}_selection_refresh.png`;
    const lg = await picture(
      resources + large,
      `characters/${gameId}-large.webp`,
      1100,
    );
    await picture(resources + card, `characters/${gameId}-card.webp`, 480);
    frescos.push({ id, gameId, ...lg });
    routeMeta.push({ id, slug, name });
  }
  await json(out + "character-meta.json", routeMeta);
  await json(out + "character-frescos.json", frescos);

  const defs = [
    [
      "warden-sniff",
      "Нюх",
      "warden",
      "passive-character",
      [],
      "Нюх",
      [
        ["prepare", "Подготовка", 0.5, "seconds"],
        ["duration", "Показ следов", 5, "seconds"],
        ["lifetime", "Жизнь следа", 10, "seconds"],
        ["cooldown", "Перезарядка", 10, "seconds"],
      ],
      "warden/WardenSniffManager.java",
    ],
    [
      "warden-wave",
      "Звуковая волна",
      "warden",
      "passive-character",
      [],
      "Звуковая волна",
      [
        ["charge-min", "Минимальный заряд", 0.2, "seconds"],
        ["charge-max", "Полный заряд", 1, "seconds"],
        ["damage-min", "Минимальный урон", 3, "damage"],
        ["damage-max", "Максимальный урон", 12, "damage"],
        ["range-min", "Минимальная дальность", 8, "blocks"],
        ["range-max", "Максимальная дальность", 40, "blocks"],
        ["cooldown", "Перезарядка", 30, "seconds"],
      ],
      "character/maniac/WardenClass.java",
    ],
    [
      "warden-melee",
      "Усиленный удар",
      "warden",
      "passive-character",
      [],
      "Усиленный удар",
      [
        ["damage", "Урон", 9, "damage"],
        ["range", "Дальность", 3, "blocks"],
        ["cooldown", "КД при контакте", 5, "seconds"],
        ["miss-cooldown", "КД при промахе", 1.5, "seconds"],
      ],
      "character/maniac/WardenClass.java",
    ],
    [
      "scp173-tension",
      "Напряжение",
      "scp_173",
      "passive-character",
      [],
      "Напряжение",
      [
        ["charge", "Накопление", 10, "seconds"],
        ["range", "Радиус", 20, "blocks"],
        ["blink", "Моргание", 0.5, "seconds"],
        ["group-blink", "При двух наблюдателях", 0.8, "seconds"],
      ],
      "character/maniac/Scp173Class.java",
    ],
    [
      "scp173-blackout",
      "Погасить свет",
      "scp_173",
      "passive-character",
      [],
      "Погасить свет",
      [
        ["duration", "Темнота", 3, "seconds"],
        ["mana", "Базовая стоимость", 10, "mana"],
        ["cooldown", "Базовая перезарядка", 180, "seconds"],
      ],
      "character/maniac/Scp173Class.java",
    ],
    [
      "scp173-melee",
      "Удар статуи",
      "scp_173",
      "passive-character",
      [],
      "Удар рукой",
      [
        ["damage", "Урон", 10, "damage"],
        ["cooldown", "КД при контакте", 5, "seconds"],
        ["miss-cooldown", "КД при промахе", 1.5, "seconds"],
      ],
      "character/maniac/Scp173Class.java",
    ],
    [
      "mine-placement",
      "Установка мин",
      "techies",
      "passive-character",
      ["techies-mine-red", "techies-mine-green", "techies-mine-blue"],
      "Установка",
      [],
      "techies/TechiesManager.java",
    ],
    [
      "remote-detonation",
      "Дистанционный подрыв",
      "techies",
      "item-action",
      ["techies-remote"],
      "Пульт",
      [["delay", "Задержка подрыва", 0.2, "seconds"]],
      "techies/TechiesManager.java",
    ],
    [
      "enchanted-blood",
      "Заговорённая кровь",
      "helsing",
      "armor-action",
      ["helsing-hat"],
      "Заговорённая кровь",
      [
        ["mana", "Стоимость", 30, "mana"],
        ["cooldown", "Перезарядка", 45, "seconds"],
        ["duration", "Защита", 15, "seconds"],
        ["range", "Дальность на союзника", 5, "blocks"],
        ["weakness", "Длительность слабости", 6, "seconds"],
        ["freeze", "Пауза перезарядок", 4, "seconds"],
      ],
      "helsing/HelsingConfig.java",
    ],
    [
      "prey-study",
      "Изучение добычи",
      "helsing",
      "passive-character",
      [],
      "Изучение добычи",
      [
        ["study", "Наблюдение", 3, "seconds"],
        ["memory", "Сохранение сведений", 2, "seconds"],
        ["range", "Дальность", 24, "blocks"],
      ],
      "helsing/HelsingConfig.java",
    ],
    [
      "engineer-workshop",
      "Мастерская инженера",
      "engineer",
      "item-action",
      ["engineer-tablet"],
      "Мастерская",
      [["install", "Сборка", 2.5, "seconds"]],
      "engineer/EngineerRules.java",
    ],
    [
      "engineer-protection",
      "Гайки на завтрак",
      "engineer",
      "item-action",
      ["engineer-scrap"],
      "Гайки на завтрак",
      [
        ["prepare", "Подготовка", 2, "seconds"],
        ["shield", "За порцию", 3, "health"],
        ["max-shield", "Максимум защиты", 20, "health"],
      ],
      "engineer/EngineerRules.java",
    ],
  ];
  for (const [
    slug,
    name,
    owner,
    abilityKind,
    itemSlugs,
    label,
    values,
    path,
  ] of defs) {
    const b = block(newCharacters[owner].name),
      p = b.points.find((p) => p.label === label);
    const description =
      p.text +
      (slug === "enchanted-blood"
        ? " " + b.points.find((p) => p.label === "Ответное проклятие").text
        : "");
    const mechanicIds = newCharacters[owner].mechanics.map(
      (s) => "mechanic:" + s,
    );
    add(
      "ability",
      slug,
      name,
      {
        description,
        abilityKind:
          abilityKind === "passive-character" && slug !== "prey-study"
            ? "character-action"
            : abilityKind,
        characterIds: ["character:" + owner.replaceAll("_", "-")],
        itemIds: itemSlugs.map((s) => "item:" + s),
        mechanicIds,
        stats: stats(...values),
      },
      [path],
    );
    ref(
      "ability:" + slug,
      description,
      [
        "Правила и базовые значения относятся к Maniac 1.3; изменённые серверные настройки могут отличаться.",
      ],
      {},
      [],
      [path],
    );
  }
  add(
    "ability",
    "death-sense",
    "Рабочие будни",
    {
      description:
        "Личная подсветка выживших с HP ниже половины текущего максимума. Видна только Смерти, сквозь стены, в активном матче.",
      abilityKind: "passive-character",
      characterIds: ["character:death"],
      itemIds: [],
      mechanicIds: [],
      stats: stats(
        ["range", "Радиус", 7, "blocks"],
        ["threshold", "Порог здоровья", 50, "percent"],
      ),
    },
    ["death/DeathSenseManager.java"],
  );
  ref(
    "ability:death-sense",
    "Смерть видит сквозь стены выживших со здоровьем строго ниже половины текущего максимума в радиусе 7 блоков. Подсветка персональная и снимается при выходе цели из условий.",
    ["Активный матч, живые участники в Survival/Adventure одной размерности."],
    {},
    [],
    ["death/DeathSenseManager.java"],
  );

  const mechanics = [
    [
      "warden-senses",
      "Звуковое зрение Вардена",
      "Варден",
      "Зрение, следы и собственный запас рывка.",
      "character/maniac/WardenClass.java",
    ],
    [
      "scp173-gaze",
      "Наблюдение и моргание",
      "SCP-173",
      "Взгляд удерживает статую, моргание разрывает контакт.",
      "character/maniac/Scp173Class.java",
    ],
    [
      "mines",
      "Мины Течиса",
      "Течис",
      "Установка, срабатывание и дистанционный подрыв трёх видов мин.",
      "techies/TechiesManager.java",
    ],
    [
      "helsing-hunt",
      "Охота Хельсинга",
      "Хельсинг",
      "Разведка, ответное проклятие и четыре типа болтов.",
      "helsing/HelsingManager.java",
    ],
    [
      "forester-equipment",
      "Ловушки Лесничего",
      "Лесничий",
      "Мини-игра капкана, перцовый дым и ослепление фонариком.",
      "forester/ForesterRules.java",
    ],
    [
      "engineering",
      "Инженерия",
      "Инженер",
      "Скрап, баррикады, ложные звуки и расходуемая защита.",
      "engineer/EngineerRules.java",
    ],
    [
      "stamina",
      "Стамина",
      "Стамина",
      "Общий ресурс спринта, прыжков и кувырка.",
      "stamina/Stamina.java",
    ],
    [
      "atmosphere",
      "Атмосфера матча",
      "Туман, свет и потеря рассудка",
      "Общее освещение, туман, эффекты рассудка и режимы графики.",
      "settings/GraphicsMode.java",
    ],
  ];
  for (const [slug, name, bn, description, path] of mechanics) {
    const b = block(bn);
    add(
      "mechanic",
      slug,
      name,
      {
        description,
        category: ["stamina", "atmosphere"].includes(slug)
          ? "core"
          : "character-system",
        relatedIds: Object.entries(newCharacters)
          .filter(([, c]) => c.mechanics.includes(slug))
          .map(([id]) => "character:" + id.replaceAll("_", "-")),
        stats: [],
      },
      [path],
    );
    sys(
      "mechanic:" + slug,
      description,
      [
        notesSection("Правила", prose(b)),
        ...(b.table
          ? [
              notesSection(
                b.table.caption,
                b.table.rows.map((row) =>
                  b.table.columns.map((c, i) => c + ": " + row[i]).join("; "),
                ),
              ),
            ]
          : []),
      ],
      [],
      [path],
    );
  }
  systems["mechanic:engineering"].sections.push(
    notesSection("Доступность и защита", [
      "Предметы работают в Creative, Survival и Adventure без выбранного класса и вне запущенного матча. Spectator не может ими пользоваться. Автоматическая выдача планшета и пульта, а также заработок за компьютеры привязаны к Инженеру в матче.",
      "В Creative скрап не расходуется и КД сборки не мешает проверке; лимиты построек и три запуска панелей сохраняются. Защита поглощает урон атак живых существ перед HP, а не любой урон окружающей среды.",
    ]),
  );
  systems["mechanic:engineering"].evidence.push({ path: "docs/engineer.md" });
  systems["mechanic:mines"].sections.push(
    notesSection("Условия установки", [
      "Установка доступна Течису в активном матче, в фазах 1–3, в Survival/Adventure. Красная и синяя мины начинают срабатывание от маньяка; зелёная запускается только пультом.",
      "Красная и синяя мины взрываются после задержки 0,5 с. Если в первые 0,2 с подготовки в области не осталось целей, активация отменяется. Стены защищают от взрыва; эффекты поражают и союзников, и владельца.",
    ]),
  );
  systems["mechanic:stamina"].sections.push(
    notesSection("Ограничения", [
      "Система применяется к живым игрокам в Survival/Adventure. Не расходует ресурс при полёте, езде на транспорте, плавании, в воде и лаве, во время сна или на лестнице. Восстановление требует земли под ногами.",
    ]),
  );
  systems["mechanic:stamina"].evidence.push({
    path: java + "stamina/StaminaMovement.java",
  });
  patch(
    "mechanic:stamina",
    {
      stats: stats(
        ["cells", "Ячеек", 10, "count"],
        ["sprint", "Спринт на ячейку", 2.5, "seconds"],
        ["regen", "Восстановление ячейки", 5, "seconds"],
        ["stationary", "Бонус в покое", 15, "percent"],
      ),
      relatedIds: ["perk:dash"],
    },
    ["stamina/Stamina.java", "stamina/StaminaManager.java"],
  );
  patch(
    "mechanic:atmosphere",
    { stats: stats(["view", "Обзор во включённых режимах", 28, "blocks"]) },
    ["settings/GraphicsMode.java"],
  );
  const itemDefs = [
    ["techies-helmet", "Каска сапёра", "techies", "armor", "Установка", null],
    [
      "techies-remote",
      "Пульт Течиса",
      "techies",
      "tool",
      "Пульт",
      "remote-detonation",
    ],
    [
      "techies-mine-red",
      "Красная мина",
      "techies",
      "tool",
      "Красная мина",
      "mine-placement",
    ],
    [
      "techies-mine-green",
      "Зелёная мина",
      "techies",
      "tool",
      "Зелёная мина",
      "mine-placement",
    ],
    [
      "techies-mine-blue",
      "Синяя мина",
      "techies",
      "tool",
      "Синяя мина",
      "mine-placement",
    ],
    [
      "helsing-crossbow",
      "Джекал",
      "helsing",
      "weapon",
      "Арбалет «Джекал»",
      null,
    ],
    [
      "helsing-hat",
      "Шляпа Хельсинга",
      "helsing",
      "armor",
      "Заговорённая кровь",
      "enchanted-blood",
    ],
    ...["iron", "rune", "silver", "enchanted"].map((s, i) => [
      "helsing-" + s + "-bolt",
      [
        "Железный болт",
        "Рунический болт",
        "Серебряный болт",
        "Заговорённый болт",
      ][i],
      "helsing",
      "consumable",
      [
        "Железные болты",
        "Рунические болты",
        "Серебряные болты",
        "Заговорённые болты",
      ][i],
      null,
    ]),
    ["forester-trap", "Капкан", "forester", "tool", "Капкан", null],
    [
      "pepper-canister",
      "Перцовая шашка",
      "forester",
      "consumable",
      "Перцовая шашка",
      null,
    ],
    [
      "forester-flashlight",
      "Фонарик Лесничего",
      "forester",
      "tool",
      "Фонарик",
      null,
    ],
    [
      "engineer-tablet",
      "Планшет инженера",
      "engineer",
      "tool",
      "Мастерская",
      "engineer-workshop",
    ],
    [
      "engineer-remote",
      "Пульт панелей",
      "engineer",
      "tool",
      "Акустические панели",
      null,
    ],
    [
      "engineer-barricade",
      "Складная баррикада",
      "engineer",
      "block",
      "Баррикады",
      null,
    ],
    [
      "engineer-panel",
      "Звуковая панель",
      "engineer",
      "block",
      "Акустические панели",
      null,
    ],
    [
      "engineer-scrap",
      "Скрап",
      "engineer",
      "resource",
      "Гайки на завтрак",
      "engineer-protection",
    ],
  ];
  for (const [slug, name, owner, category, label, ability] of itemDefs) {
    const b = block(newCharacters[owner].name);
    let description = b.points.find((p) => p.label === label).text;
    let paragraphs = [description];
    if (slug === "techies-helmet")
      description = paragraphs[0] =
        "Декоративная каска Течиса. Защиты не даёт.";
    if (slug === "forester-trap")
      paragraphs = b.points
        .filter((p) =>
          ["Капкан", "Освобождение ударом", "Повторное использование"].includes(
            p.label,
          ),
        )
        .map((p) => p.text);
    if (owner === "engineer")
      paragraphs.push(b.points.find((p) => p.label === "Мастерская").text);
    let registryId = slug.replaceAll("-", "_");
    if (/helsing-(iron|rune|silver|enchanted)-bolt/.test(slug))
      registryId = slug.replaceAll("-", "_");
    const id = add(
      "item",
      slug,
      name,
      {
        description,
        usage: paragraphs.join(" "),
        category,
        registryIds: ["maniacrev:" + registryId],
        characterIds: ["character:" + owner.replaceAll("_", "-")],
        relatedIds: newCharacters[owner].mechanics.map((s) => "mechanic:" + s),
        abilityIds: ability ? ["ability:" + ability] : [],
        mechanicIds: newCharacters[owner].mechanics.map((s) => "mechanic:" + s),
        stats: [],
        icon: "paradox-" + slug,
      },
      [
        "ModItems.java",
        `character/survivor/${owner === "helsing" ? "Helsing" : owner === "techies" ? "Techies" : owner === "engineer" ? "Engineer" : "Forester"}Class.java`,
      ],
    );
    sys(
      id,
      description,
      [
        notesSection("Применение", paragraphs),
        ...(b.table && owner === "techies"
          ? [
              notesSection(
                "Установка и стоимость",
                b.table.rows
                  .filter((r) =>
                    slug.endsWith(
                      r[0] === "Красная"
                        ? "red"
                        : r[0] === "Зелёная"
                          ? "green"
                          : "blue",
                    ),
                  )
                  .map((r) =>
                    b.table.columns.map((c, i) => c + ": " + r[i]).join("; "),
                  ),
              ),
            ]
          : []),
      ],
      b.notice ? [b.notice] : [],
      [
        "ModItems.java",
        `${owner}/${owner === "techies" ? "MineType" : owner === "helsing" ? "HelsingConfig" : owner === "forester" ? "ForesterRules" : "EngineerRules"}.java`,
      ],
    );
  }
  // Stats stay numeric, with the same keys as the old snapshot when a parameter changed.
  patch(
    "item:techies-mine-red",
    {
      stats: stats(
        ["mana", "Стоимость", 5, "mana"],
        ["install", "Установка", 1, "seconds"],
        ["cooldown", "Перезарядка", 5, "seconds"],
        ["damage", "Урон", 3, "damage"],
        ["radius", "Радиус", 2, "blocks"],
      ),
    },
    ["techies/MineType.java"],
  );
  patch(
    "item:techies-mine-green",
    {
      stats: stats(
        ["mana", "Стоимость", 10, "mana"],
        ["install", "Установка", 5, "seconds"],
        ["cooldown", "Перезарядка", 30, "seconds"],
        ["damage", "Урон", 6, "damage"],
        ["radius", "Радиус", 2, "blocks"],
      ),
    },
    ["techies/MineType.java"],
  );
  patch(
    "item:techies-mine-blue",
    {
      stats: stats(
        ["mana", "Стоимость", 20, "mana"],
        ["install", "Установка", 3, "seconds"],
        ["cooldown", "Перезарядка", 10, "seconds"],
        ["drain", "Сжигание маны", 15, "mana"],
        ["radius", "Радиус", 2, "blocks"],
      ),
    },
    ["techies/MineType.java"],
  );
  add(
    "perk",
    "dash",
    "Кувырок",
    {
      gameId: "dash",
      description: prose(block("Кувырок")).join(" "),
      team: "ALL",
      perkType: "ACTIVE",
      phases: ["ANY"],
      effects: ["Уворот и перемещение"],
      mechanicIds: ["mechanic:stamina"],
      stats: stats(
        ["cooldown", "Перезарядка", 90, "seconds"],
        ["cost", "Расход ячеек стамины", 2, "count"],
        ["range", "Дальность", 5, "blocks"],
        ["dodge", "Уворот", 0.2, "seconds"],
        ["boost", "Скорость после", 5, "percent"],
        ["boost-duration", "Длительность ускорения", 2, "seconds"],
      ),
      icon: "paradox-dash",
    },
    ["perk/perks/common/DashPerk.java", "stamina/DashMovement.java"],
  );
  ref(
    "perk:dash",
    "Кувырок вперёд до 5 блоков за две ячейки стамины. Первые 0,2 с дают уворот от прямых атак и снарядов; после движения +5% скорости на 2 с.",
    [
      "На земле, впереди есть место. Недоступен при оглушении, фиксации Хельсингом и в штрафном слоте.",
    ],
    { cooldown: "90 с" },
    [
      "Заменяет «Медаль ГТО»; старые наборы автоматически используют новый перк.",
    ],
    ["perk/perks/common/DashPerk.java", "stamina/DashMovement.java"],
  );
  patch(
    "perk:gto-medal",
    {
      description:
        "Исторический перк. В 1.3 заменён «Кувырком»; старые наборы автоматически получают новый перк.",
      stats: [],
      relatedIds: ["perk:dash"],
      effects: ["Заменён в 1.3"],
    },
    ["perk/PerkRegistry.java"],
  );
  ref(
    "perk:gto-medal",
    "В версии 1.3 «Медаль ГТО» заменена «Кувырком». Текущие параметры и правила доступны в связанной статье нового перка.",
    [],
    {},
    ["Старые наборы перков переводятся автоматически."],
    ["perk/PerkRegistry.java"],
  );
  const shriekerDescription =
    "Блок карты, реагирующий на активных выживших. Крик передаёт Вардену эхо с позой цели. По умолчанию выключен; поддерживает установку под водой.";
  add(
    "item",
    "warden-shrieker",
    "Крикун Вардена",
    {
      description: shriekerDescription,
      usage: shriekerDescription,
      category: "block",
      registryIds: ["maniacrev:warden_shrieker"],
      characterIds: ["character:warden"],
      abilityIds: [],
      mechanicIds: ["mechanic:warden-senses"],
      relatedIds: ["character:warden"],
      stats: stats(
        ["cooldown", "Восстановление", 5, "seconds"],
        ["echo", "Жизнь эха", 8, "seconds"],
      ),
    },
    [
      "ModItems.java",
      "warden/WardenShriekerRules.java",
      "warden/WardenShriekerManager.java",
    ],
  );
  sys(
    "item:warden-shrieker",
    shriekerDescription,
    [
      notesSection("Настройка", [
        "Включение: /maniacrev warden shriekers enable. Отключение: /maniacrev warden shriekers disable. Проверка: /maniacrev warden shriekers status.",
      ]),
      notesSection("Срабатывание", [
        "Нужны включённые крикуны, активный матч и живой выживший в Survival/Adventure. Крик и частицы сопровождают эхо; после срабатывания блок восстанавливается 5 с, эхо сохраняется 8 с.",
      ]),
    ],
    [],
    ["warden/WardenShriekerRules.java", "warden/WardenShriekerManager.java"],
  );
  const overrides = [
    [
      "ability:hook-throw",
      { cooldown: 25 },
      prose(block("Крюк")).join(" "),
      "item/HookItem.java",
    ],
    [
      "ability:death-teleport",
      { cooldown: 70 },
      "ПКМ: подготовка 5,65 с, затем телепортация к случайному выжившему. Цель видит предупреждение. Стоимость — 7 маны, КД — 70 с.",
      "item/DeathScytheItem.java",
    ],
    [
      "ability:damage-transfer",
      { mana: 20, duration: 20 },
      "Во время действия медицинской маски 50% входящего урона делится с ближайшим союзником в радиусе 4 блоков. Без подходящего союзника разделение не происходит. Длительность — 20 с, стоимость — 20 маны, КД — 60 с.",
      "item/armor/MedicalMaskItem.java",
    ],
    [
      "perk:catch-mistakes",
      { cooldown: 40 },
      "Промах выжившего в QTE подсвечивает его только владельцу перка на 5 с. Перезарядка — 40 с.",
      "perk/perks/maniac/CatchMistakesPerk.java",
    ],
  ];
  const catalogs = [
    ...JSON.parse(await readFile(data + "ability-catalog.json", "utf8")),
    ...JSON.parse(await readFile(data + "perk-catalog.json", "utf8")),
  ];
  for (const [id, values, description, path] of overrides) {
    const old = catalogs.find((x) => x.id === id);
    patch(
      id,
      {
        description,
        stats: old.stats.map((s) => ({
          ...s,
          value: values[s.key] ?? s.value,
        })),
      },
      [path],
    );
    ref(
      id,
      description,
      [],
      {
        ...(values.mana ? { mana: values.mana + " маны" } : {}),
        cooldown: (values.cooldown ?? 60) + " с",
      },
      [],
      [path],
    );
  }
  const sprout =
    "Личный прогресс непрерывного ремонта извлекается за 5 маны; сохраняется 85%. Посадка на другой компьютер стоит 3 маны. Минимум для извлечения — 0,5% личного прогресса. Округление до двух знаков; фазы 1–2.";
  patch(
    "perk:sber-sprout",
    {
      description: sprout,
      stats: stats(
        ["mana", "Извлечение", 5, "mana"],
        ["planting-mana", "Посадка", 3, "mana"],
        ["preserved", "Сохраняемый прогресс", 85, "percent"],
        ["minimum", "Минимум для извлечения", 0.5, "percent"],
      ),
    },
    ["perk/perks/survivor/SberSproutPerk.java"],
  );
  ref(
    "perk:sber-sprout",
    sprout,
    ["Непрерывный личный вклад в ремонт; активные фазы 1–2."],
    { mana: "5 маны на извлечение; 3 на посадку" },
    [],
    ["perk/perks/survivor/SberSproutPerk.java"],
  );
  patch("item:sber-sprout", { description: sprout, usage: sprout }, [
    "perk/perks/survivor/SberSproutPerk.java",
  ]);
  sys(
    "item:sber-sprout",
    sprout,
    [notesSection("Применение", [sprout])],
    [],
    ["perk/perks/survivor/SberSproutPerk.java"],
  );
  for (const [id, bn] of [
    ["item:hook", "Крюк"],
    ["item:medical-mask", "Медицинская маска"],
  ]) {
    const b = block(bn);
    const description =
      bn === "Крюк"
        ? prose(b).join(" ")
        : patches["ability:damage-transfer"].data.description;
    patch(id, { description, usage: description }, [
      bn === "Крюк" ? "item/HookItem.java" : "item/armor/MedicalMaskItem.java",
    ]);
    sys(
      id,
      description,
      [notesSection("Применение", [description])],
      [],
      [
        bn === "Крюк"
          ? "item/HookItem.java"
          : "item/armor/MedicalMaskItem.java",
      ],
    );
  }
  patch(
    "item:death-scythe",
    {
      description: patches["ability:death-teleport"].data.description,
      usage: patches["ability:death-teleport"].data.description,
    },
    ["item/DeathScytheItem.java"],
  );
  sys(
    "item:death-scythe",
    patches["ability:death-teleport"].data.description,
    [
      notesSection("Телепортация", [
        patches["ability:death-teleport"].data.description,
      ]),
    ],
    [],
    ["item/DeathScytheItem.java"],
  );
  for (const [id, p] of Object.entries(patches)) {
    if (entities.some((e) => e.id === id)) continue;
    if (
      !id.startsWith("character:") ||
      [
        "character:death",
        "character:keeper-of-nightmares",
        "character:scientist",
        "character:doctor",
        "character:pudge",
      ].includes(id)
    )
      changes.push({
        id,
        operation: id === "perk:gto-medal" ? "removed" : "changed",
        editorial: "Обновлены правила и параметры в 1.3.",
        evidence: p.evidence,
      });
  }
  // Illustrations are copied/normalized from the original game art, without invented assets.
  const renderIcons = {
    "techies-mine-red": "techies_mine_red.webp",
    "forester-trap": "forester_trap.webp",
    "engineer-panel": "engineer_panel.webp",
  };
  const wikiRenders = JSON.parse(
    await readFile(out + "item-renders.json", "utf8"),
  );
  if (wikiRenders.commit !== commit)
    throw new Error(
      "Render equipment icons from the reviewed source commit first.",
    );
  for (const e of entities.filter(
    (e) => e.kind === "item" || e.kind === "perk",
  )) {
    if (e.slug === "warden-shrieker") continue; // Vanilla block appearance; use the standard block glyph.
    const key = "paradox-" + e.slug;
    let path =
      resources +
      (e.kind === "perk"
        ? "textures/perks/dash.png"
        : "textures/item/" + e.slug.replaceAll("-", "_") + ".png");
    if (e.slug === "engineer-barricade")
      path = resources + "textures/block/engineer_barricade.png";
    if (e.slug === "helsing-hat")
      path = resources + "textures/armor/helsing_hat.png";
    if (e.slug.startsWith("helsing-") && e.slug.endsWith("-bolt"))
      path =
        resources +
        "textures/item/helsing_bolt_" +
        e.slug.split("-")[1] +
        "_item.png";
    const itemRender = wikiRenders.renders.find(
      (render) => render.slug === e.slug,
    );
    if (itemRender) {
      const bytes = await readFile(art + itemRender.file);
      if (
        createHash("sha256").update(bytes).digest("hex") !== itemRender.sha256
      )
        throw new Error("Re-render modified equipment icon: " + e.slug);
      assets.push({
        key,
        id: e.id,
        width: itemRender.size[0],
        height: itemRender.size[1],
        pixel: false,
      });
      sourceFiles.push({
        path: itemRender.model,
        sourceSha256: wikiRenders.sources.find(
          (source) => source.path === itemRender.model,
        ).sha256,
        target: itemRender.file,
        sha256: itemRender.sha256,
      });
    } else if (renderIcons[e.slug]) {
      await copyFile(
        base + "assets/releases/paradox/" + renderIcons[e.slug],
        art + key + ".webp",
      );
      assets.push({ key, id: e.id, width: 640, height: 640, pixel: false });
    } else {
      try {
        const size = await picture(path, key + ".webp", 256);
        assets.push({ key, id: e.id, ...size, pixel: true });
      } catch (error) {
        throw new Error(e.id + ": " + path + " " + error.message);
      }
    }
  }
  // Ability art uses original HUD icons when present; no unrelated icon is substituted.
  for (const e of entities.filter((e) => e.kind === "ability"))
    if (e.slug === "enchanted-blood") {
      const key = "paradox-" + e.slug;
      const size = await picture(
        resources + "textures/gui/abilities/helsing_blood.png",
        key + ".webp",
        256,
      );
      e.data.icon = key;
      assets.push({ key, id: e.id, ...size, pixel: false });
    }
  const codePaths = new Set(
    [
      ...entities,
      ...Object.values(patches),
      ...Object.values(references),
      ...Object.values(systems),
    ].flatMap((e) => e.evidence.map((x) => x.path)),
  );
  const codeFiles = await Promise.all(
    [...codePaths].sort().map(async (path) => {
      const bytes = await readFile(root + "/" + path);
      return {
        path,
        bytes: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    }),
  );
  const assetFiles = await Promise.all(
    assets.map(async (asset) => ({
      local: `releases/paradox/wiki/${asset.key}.webp`,
      entityId: asset.id,
      size: [asset.width, asset.height],
      sha256: createHash("sha256")
        .update(await readFile(art + asset.key + ".webp"))
        .digest("hex"),
      source:
        sourceFiles.find((f) => f.target === asset.key + ".webp")?.path ??
        `releases/paradox/${renderIcons[asset.id.split(":")[1]]}`,
    })),
  );
  await json(out + "entities.json", entities);
  await json(out + "patches.json", patches);
  await json(out + "changes.json", changes);
  await json(out + "character-articles.json", characters);
  await json(out + "reference-articles.json", references);
  await json(out + "system-articles.json", systems);
  await json(out + "assets.json", assets);
  await json(out + "provenance.json", {
    commit,
    branch: "union-version-1.3",
    reviewedOn: "2026-12-10",
    baseline: "8692f66dc76582144be85d553d43a41f189b64e7",
    note: "Local read-only source import. Base server configuration values; unchanged entities retain the audited baseline data. Historical releases are preserved.",
    codeFiles,
    files: sourceFiles,
    assetFiles,
  });
  // Only new route files are created. Existing article fragments and metadata are preserved.
  const sections = {
    ability: "abilities",
    perk: "perks",
    item: "items",
    mechanic: "mechanics",
    character: "characters",
  };
  async function createOnly(path, body) {
    const parser =
      path.endsWith(".tsx") || path.endsWith(".ts") ? "typescript" : "json";
    body = await format(body, { parser });
    let old;
    try {
      old = await readFile(path, "utf8");
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    if (old !== undefined) {
      if ((await format(old, { parser })).trim() !== body.trim())
        throw new Error(
          "Existing file preserved; review a targeted patch: " + path,
        );
      return;
    }
    await writeFile(path, body);
  }
  for (const kind of ["ability", "item", "mechanic", "perk", "character"]) {
    const list = entities
      .filter((e) => e.kind === kind)
      .map(({ id, slug, name }) => ({ id, slug, name }));
    await createOnly(
      base + `wiki/paradox-${kind}-metadata.ts`,
      `// Added in 1.3; route metadata only.\nexport const paradox${kind[0].toUpperCase() + kind.slice(1)}Meta = ${JSON.stringify(list, null, 2)} as const;\n`,
    );
  }
  for (const e of entities) {
    const section = sections[e.kind];
    let code;
    if (e.kind === "character") {
      const info = frescos.find((f) => f.id === e.id);
      code = `import article from "../../data/paradox/character-articles.json";\nimport fresco from "../../../assets/releases/paradox/wiki/characters/${info.gameId}-large.webp";\nimport { CharacterPage } from "../CharacterPage";\nexport default function Page(){return <CharacterPage id="${e.id}" article={article["${e.id}"]} fresco={{src:fresco,width:${info.width},height:${info.height}}} />;}\n`;
    } else {
      const system = ["item", "mechanic"].includes(e.kind),
        comp = system ? "SystemsArticlePage" : "ReferenceArticlePage";
      code = `import articles from "../../data/paradox/${system ? "system" : "reference"}-articles.json";\nimport { ${comp} } from "../${comp}";\nexport default function Page(){return <${comp} id="${e.id}" article={articles["${e.id}"]} />;}\n`;
    }
    await createOnly(base + `wiki/pages/${section}/${e.slug}.tsx`, code);
  }
  const effectDefs = [
    [
      "forester_trapped",
      "HARMFUL",
      "Не даёт двигаться в капкане. После задержки начинается мини-игра освобождения.",
      ["item:forester-trap"],
      "forester/ForesterEffect.java",
    ],
    [
      "pepper",
      "HARMFUL",
      "Перцовый дым вызывает слышимое чихание. Действует на обе команды и владельца, сохраняется 5 с после выхода.",
      ["item:pepper-canister"],
      "forester/ForesterEffect.java",
    ],
    [
      "forester_blind",
      "HARMFUL",
      "Белый экран от фонарика Лесничего. Только для маньяков; сохраняется 2 с после потери луча.",
      ["item:forester-flashlight"],
      "forester/ForesterEffect.java",
    ],
    [
      "helsing_protection",
      "BENEFICIAL",
      "Защита заговорённой кровью: первое прошедшее попадание маньяка накладывает на него слабость и паузу перезарядок.",
      ["ability:enchanted-blood"],
      "helsing/HelsingEffect.java",
    ],
    [
      "helsing_weakness",
      "HARMFUL",
      "Исходящий урон маньяка снижен на 25%. Накладывается заговорённым болтом или ответным проклятием.",
      ["ability:enchanted-blood", "item:helsing-enchanted-bolt"],
      "helsing/HelsingEffect.java",
    ],
    [
      "helsing_freeze",
      "HARMFUL",
      "Приостанавливает отсчёт перезарядок способностей и перков. Уже готовые способности остаются доступны.",
      ["ability:enchanted-blood"],
      "helsing/HelsingEffect.java",
    ],
    [
      "helsing_rune",
      "HARMFUL",
      "Стоимость способностей и перков маньяка увеличена в 1,5 раза на 8 с при базовых настройках болта.",
      ["item:helsing-rune-bolt"],
      "helsing/HelsingEffect.java",
    ],
    [
      "warden_armor",
      "BENEFICIAL",
      "Панцирь Вардена даёт 15 брони без предметов в слотах.",
      ["character:warden"],
      "effect/WardenArmorEffect.java",
    ],
    [
      "warden_weight",
      "HARMFUL",
      "Базовая скорость Вардена снижена на 10%.",
      ["character:warden"],
      "effect/WardenPaceEffect.java",
    ],
    [
      "warden_burst",
      "BENEFICIAL",
      "Быстрый бег Вардена: бонус скорости 60%, ограниченный собственным запасом рывка.",
      ["character:warden"],
      "effect/WardenPaceEffect.java",
    ],
    [
      "scp173_armor",
      "BENEFICIAL",
      "Каменная оболочка даёт 7 брони. Эффект можно снять.",
      ["character:scp-173"],
      "effect/Scp173ArmorEffect.java",
    ],
    [
      "jump_cooldown",
      "NEUTRAL",
      "До окончания эффекта нельзя прыгать. У Вардена перерыв между прыжками 3 с, у SCP-173 — 1 с.",
      ["character:warden", "character:scp-173"],
      "effect/JumpCooldownEffect.java",
    ],
  ];
  const effects = [];
  for (const [id, category, description, connections, path] of effectDefs) {
    const source = resources + `textures/mob_effect/${id}.png`;
    let icon = null;
    try {
      const bytes = await readFile(root + "/" + source);
      const dest = base + `assets/wiki/effects/${id}.png`;
      let existing;
      try {
        existing = await readFile(dest);
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
      if (existing && !existing.equals(bytes))
        throw new Error("Existing effect icon preserved: " + dest);
      if (!existing) await writeFile(dest, bytes);
      icon = {
        path: source,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    effects.push({
      id,
      name: lang["effect.maniacrev." + id] || id,
      category,
      description,
      connections,
      icon,
      implementation: { path: java + path },
      usages: [{ path: java + "effect/ModEffects.java" }],
    });
  }
  await json(out + "effects.json", effects);
  await createOnly(
    base + "wiki/paradox-effect-metadata.ts",
    "export const paradoxEffectMeta = " +
      JSON.stringify(
        effects.map(({ id, name, category }) => ({ id, name, category })),
        null,
        2,
      ) +
      " as const;\n",
  );
  console.log(
    `${classes.length} characters, ${entities.length} additions, ${Object.keys(patches).length} patches, ${changes.length} indexed changes, ${effects.length} new effects`,
  );
} finally {
  await browser.close();
}
