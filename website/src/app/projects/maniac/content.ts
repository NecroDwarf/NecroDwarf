import { characterSummaries } from "./wiki/data/character-summaries";
// Editorial summaries of the public 1.0–1.2 chronicles and Minecraft Inside.
// Sources and verified archive/mirror checksum: CONTENT_SOURCES.md.
export const download = {
  version: "1.2",
  releaseName: "Flower Cleaning",
  url: "https://drive.usercontent.google.com/download?id=1Pe_mgHtMvoVIn5-FwG5Nj_sG0xuDvY6D&export=download&confirm=t",
  // Temporary Rickroll placeholder approved by the owner; replace when the mirror returns.
  mirrorUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  minecraft: "1.20.1",
  loader: "Forge",
  note: "Если Google Drive попросит подтвердить скачивание, подтвердите его на странице сервиса. Зеркало Яндекс Диска временно недоступно — пока вместо него музыкальная заглушка.",
};

export const gameplay = {
  description:
    "Один матч — две стороны. Выжившие работают с компьютерами и выполняют цели, пока маньяки пытаются сорвать их планы. Класс, выбранные перки и действия команды меняют ход каждой погони.",
  roles: [
    {
      id: "survivors",
      label: "Выжившие",
      motto: "Держаться вместе. Думать быстрее.",
      description:
        "Взламывайте компьютеры, помогайте союзникам и ищите возможность уйти от преследования. Выбирайте класс и способности под свой стиль: работа с задачами, поддержка команды или рискованный побег.",
      actions: [
        "Работайте с компьютерами",
        "Используйте способности класса",
        "Помогайте союзникам",
      ],
    },
    {
      id: "maniacs",
      label: "Маньяки",
      motto: "Читать карту. Вести охоту.",
      description:
        "Выслеживайте выживших, мешайте взлому и контролируйте важные участки карты. У каждого маньяка свои способы давления: погоня, скрытность или способности, которые меняют правила встречи.",
      actions: [
        "Срывайте планы выживших",
        "Контролируйте карту",
        "Выбирайте момент для атаки",
      ],
    },
  ],
};

export const features = [
  {
    title: "Классы с характером",
    description:
      "Разные наборы снаряжения и способностей для маньяков и выживших. Выбор персонажа задаёт ваш подход к матчу.",
  },
  {
    title: "Перки и способности",
    description:
      "Собирайте сочетания активных и пассивных перков: для охоты, ремонта, помощи союзникам или выхода из опасной ситуации.",
  },
  {
    title: "Компьютеры под давлением",
    description:
      "Взлом с проверками реакции становится точкой столкновения двух сторон. Выжившие продвигают работу, маньяки стараются ей помешать.",
  },
  {
    title: "Матч под вашу компанию",
    description:
      "Настраивайте правила перед началом игры. Голосование за карту и подтверждение готовности помогают подготовиться к раунду.",
  },
  {
    title: "Механики, которые меняют погоню",
    description:
      "Стамина и увороты, мины и баррикады, нокдаун и помощь союзникам, кошмарные испытания и одержимость. Команда и выбранное снаряжение меняют ход погони.",
  },
];

export const characters = characterSummaries([
  "character:warden",
  "character:scp-173",
  "character:helsing",
]);

export const installation = [
  "Установите Minecraft 1.20.1 и совместимый Minecraft Forge.",
  "Скачайте архив Maniac 1.2 и распакуйте его. Внутри находятся mods.zip и world.zip.",
  "Распакуйте содержимое mods.zip в папку mods вашего игрового профиля.",
  "Создайте папку Maniac внутри saves того же профиля и распакуйте в неё содержимое world.zip: файл level.dat должен оказаться в saves/Maniac. Запустите игру с Forge.",
];
