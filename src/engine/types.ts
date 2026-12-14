// JSON-сценарий ролика. Это единственный источник правды: композиция собирается из него.
// Полная справка по полям: CLAUDE.md → «Сценарий».

export type Format = "9:16" | "16:9" | "1:1";
/** push — толчок вбок, slide — свайп вверх, zoom — проход сквозь зум, wipe — шторка, mix — чередование по сценам. */
export type TransitionType = "fade" | "slide" | "push" | "zoom" | "wipe" | "none" | "mix";

export type SceneType =
  | "title"
  | "statement"
  | "counter"
  | "chart"
  | "people"
  | "list"
  | "icons"
  | "compare"
  | "quote"
  | "cta"
  | "shot"
  | "screen"
  | "photo"
  | "story"
  | "lottie";

/** Реплика диалога: кто говорит, что и когда (секунды от начала сцены). start/end заполняет voice.py. */
export interface DialogueLine {
  speaker: string;
  text: string;
  /** Начало реплики от начала сцены, c (может выходить за конец сцены — J/L-монтаж). */
  at: number;
  /** Уложить реплику в столько секунд (темп до ×1.15). */
  fit?: number;
  /** Абсолютные тайминги в ролике (заполняет voice.py). */
  start?: number;
  end?: number;
}

/** Персонаж мультика (src/components/Character.tsx, сцена story). */
export interface StoryCharacter {
  id: string;
  /** Чей голос (ключ voice.speakers). По умолчанию = id. */
  speaker?: string;
  /** Пресет (woman, man, girl, boy, grandma, grandpa, office, student) или объект с цветами. */
  look?: string | { preset?: string; skin?: string; hair?: string; hairStyle?: "short" | "long" | "bun" | "curly" | "bald" | "ponytail"; top?: string; bottom?: string; shoes?: string; glasses?: boolean; beard?: boolean; scale?: number };
  /** Позиция по горизонтали, доля ширины 0…1. */
  x?: number;
  facing?: "left" | "right";
  pose?: "stand" | "wave" | "point" | "think" | "celebrate" | "shrug" | "walk" | "hold";
  mood?: "calm" | "happy" | "sad" | "surprised" | "angry" | "thinking";
  /** Lucide-иконка в руке: coffee, smartphone, gift, book… */
  holding?: string;
  /** Как появляется: rise (по умолчанию), left/right — входит пешком, pop, none. */
  enter?: "rise" | "left" | "right" | "pop" | "none";
  /** Задержка появления, с. */
  delay?: number;
  /** Смена позы/настроения/места по ходу сцены (at — секунды от начала сцены; x — идёт к точке). */
  beats?: { at: number; pose?: StoryCharacter["pose"]; mood?: StoryCharacter["mood"]; x?: number; facing?: "left" | "right"; holding?: string }[];
}

/** Мультик: персонажи в декорации, говорят по lines (пузыри с текстом). */
export interface StoryScene extends BaseScene {
  type: "story";
  setting?: "room" | "street" | "park" | "office" | "night" | "kitchen" | "plain";
  characters: StoryCharacter[];
  /** Пузыри с репликами (по умолчанию да; субтитры тогда лучше выключить). */
  bubbles?: boolean;
  /** Надпись-глава сверху. */
  title?: string;
  /** Где пол: доля высоты (16:9 — 0.86, 9:16 — 0.7). */
  ground?: number;
  characterHeight?: number;
  /** static — без лёгкого наезда камеры. */
  camera?: "static" | "push";
}

/** Lottie-анимация героем кадра (JSON в public/lottie/). */
export interface LottieScene extends BaseScene {
  type: "lottie";
  /** Путь в public/: lottie/<файл>.json */
  src: string;
  title?: string;
  sub?: string;
  highlight?: string[];
  side?: "left" | "right";
  loop?: boolean;
  speed?: number;
}

/** Фото пользователя, встроенное в композицию (src/components/Photo.tsx; подготовка — scripts/photo_prep.py). */
export interface PhotoScene extends BaseScene {
  type: "photo";
  /** Папка в public/: photos/<ролик>/<имя> (photo.jpg, cutout.png, bg.jpg). */
  src: string;
  /** meta.json из photo_prep.py: размеры, рамка объекта, палитра. */
  meta: { w: number; h: number; bbox: [number, number, number, number]; palette?: string[]; cutout?: boolean; subject?: number };
  layout?: "depth" | "split" | "frame" | "mask" | "collage";
  title?: string;
  sub?: string;
  kicker?: string;
  highlight?: string[];
  side?: "left" | "right";
  /** Для collage: ещё фото (папки photos/…). */
  items?: string[];
}

export interface BaseScene {
  type: SceneType;
  /** Диалог сцены (несколько голосов, см. voice.speakers). Вместо voiceover. */
  lines?: DialogueLine[];
  /** Длительность сцены в секундах. При озвучке пересчитывается скриптом voice.py. */
  duration: number;
  /** Текст озвучки этой сцены (русский). */
  voiceover?: string;
  /** Анимация входа сцены. По умолчанию берётся из стиля. */
  transition?: TransitionType;
  /** Переопределить акцентный цвет только для этой сцены. */
  accent?: string;
  /** Иконка (имя lucide в kebab-case: piggy-bank, wallet, plane...). */
  icon?: string;
}

export interface TitleScene extends BaseScene {
  type: "title";
  title: string;
  subtitle?: string;
  kicker?: string;
}

export interface StatementScene extends BaseScene {
  type: "statement";
  text: string;
  /** Слова (как в тексте), которые выделяются акцентом. */
  highlight?: string[];
  sub?: string;
}

export interface CounterScene extends BaseScene {
  type: "counter";
  from?: number;
  to: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  label?: string;
  sub?: string;
}

export interface ChartDatum {
  label: string;
  value: number;
}

export interface ChartScene extends BaseScene {
  type: "chart";
  chart: "bar" | "line" | "donut";
  data: ChartDatum[];
  title?: string;
  unit?: string;
  highlightIndex?: number;
}

export interface PeopleScene extends BaseScene {
  type: "people";
  count: number;
  /** Сколько человечков выделить акцентом. */
  highlight?: number;
  label?: string;
  sub?: string;
}

export interface ListScene extends BaseScene {
  type: "list";
  title?: string;
  items: string[];
  icons?: string[];
  numbered?: boolean;
}

export interface IconsScene extends BaseScene {
  type: "icons";
  title?: string;
  items: { icon: string; label: string }[];
}

export interface CompareSide {
  label: string;
  value?: string;
  icon?: string;
}

export interface CompareScene extends BaseScene {
  type: "compare";
  title?: string;
  left: CompareSide;
  right: CompareSide;
  /** Какая сторона «правильная» (выделяется). */
  winner?: "left" | "right";
}

export interface QuoteScene extends BaseScene {
  type: "quote";
  text: string;
  author?: string;
}

export interface CtaScene extends BaseScene {
  type: "cta";
  text: string;
  sub?: string;
}

/** Кадр фильма: свободная сцена, которую рисует стиль (style.shots[shot]). */
export interface ShotScene extends BaseScene {
  type: "shot";
  shot: string;
  data?: Record<string, unknown>;
}

/** Экран продукта: скриншот/запись экрана в рамке устройства (scripts/capture.mjs). Координаты — доли 0..1 от картинки. */
export interface ScreenScene extends BaseScene {
  type: "screen";
  /** Путь в public/: captures/<id>/<имя>.png | .mp4 | .webm */
  src: string;
  /** Размер исходника в px [w, h] (из public/captures/<id>/manifest.json). */
  size?: [number, number];
  /** Рамка: phone | browser | tablet | none. По умолчанию по пропорциям. */
  device?: "phone" | "browser" | "tablet" | "none";
  /** Адресная строка для browser. */
  url?: string;
  title?: string;
  caption?: string;
  /** Наезды по очереди: область (x, y, w, h — доли), at — c от начала сцены, zoom — максимум (2.4), ring:false — без рамки. */
  focus?: { x: number; y: number; w: number; h?: number; at?: number; zoom?: number; ring?: boolean }[];
  /** Вернуться к общему плану в конце сцены. */
  zoomOut?: boolean;
  /** Прокрутка длинной страницы: from/to — доли от максимальной прокрутки. */
  scroll?: { from: number; to: number; at?: number; dur?: number };
  /** Метки-указатели: точка + подпись. */
  callouts?: { x: number; y: number; text: string; at?: number }[];
  /** Курсор: точки по времени, click — круг нажатия. */
  cursor?: { x: number; y: number; at: number; click?: boolean }[];
  /** Для видео: с какой секунды записи начинать. */
  videoFrom?: number;
}

export type Scene =
  | TitleScene
  | StatementScene
  | CounterScene
  | ChartScene
  | PeopleScene
  | ListScene
  | IconsScene
  | CompareScene
  | QuoteScene
  | CtaScene
  | ShotScene
  | ScreenScene
  | PhotoScene
  | StoryScene
  | LottieScene;

export interface CaptionWord {
  text: string;
  start: number;
  end: number;
}

export interface VoiceConfig {
  /** auto: ключ из .env → TTS, иначе файл voice.mp3; tts; file; none */
  mode?: "auto" | "tts" | "file" | "none";
  provider?: "elevenlabs" | "openai";
  voiceId?: string;
  /** Исходный файл пользователя (для mode=file), путь от корня проекта. */
  source?: string;
  /** Готовая дорожка в public/ (заполняет voice.py). */
  track?: string;
  /** Интервалы речи [start, end] в секундах (для приглушения музыки). */
  speech?: [number, number][];
  volume?: number;
  /** Интервалы [start, end] (c), где голос звучит «из телефонной трубки». */
  phoneFx?: [number, number][];
  /** Голоса персонажей для lines: имя → голос ElevenLabs и настройки. */
  speakers?: Record<string, { voiceId: string; stability?: number; style?: number; speed?: number; volume?: number }>;
}

export interface SfxCue {
  /** Файл из music/ (sfx-*.mp3). */
  file: string;
  /** Абсолютное время в ролике, c. */
  at: number;
  volume?: number;
  /** Оборвать через столько секунд (например, звонок — когда взяли трубку). */
  dur?: number;
}

export interface MusicCue {
  /** Файл из music/. */
  file: string;
  /** С какой сцены (индекс с 0) играет этот трек — до следующего cue. */
  scene: number;
  volume?: number;
  duck?: number;
}

export interface MusicConfig {
  /** Имя файла из папки music/. */
  file: string;
  /** Смена трека по сценам (кроссфейд 0.5 c). Без cues весь ролик играет file. */
  cues?: MusicCue[];
  /** Громкость без голоса, 0..1. */
  volume?: number;
  /** Громкость под голосом, 0..1. */
  duck?: number;
}

export interface Scenario {
  id: string;
  title?: string;
  /** Жанр ролика (promo, explainer, tutorial, story, …) — для журнала memory/history.jsonl. */
  genre?: string;
  /** Внешний вид одной строкой: палитра · шрифт · движение · подача. Помогает не повторяться. */
  look?: string;
  style: string;
  format: Format;
  fps?: number;
  scenes: Scene[];
  voice?: VoiceConfig | null;
  music?: MusicConfig | null;
  /** Субтитры по словам (нужна озвучка и captions). */
  subtitles?: boolean;
  /** Слова с таймингами (заполняет voice.py через whisper). */
  captions?: CaptionWord[];
  /** Звуковые эффекты (звонок, уведомление, перемотка). */
  sfx?: SfxCue[];
  /** Точечные переопределения темы стиля: { "accent": "#ff0" }. */
  theme?: Record<string, string>;
}
