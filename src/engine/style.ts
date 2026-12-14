import type React from "react";
import type { Layout } from "./layout";
import type { Scene, SceneType, TransitionType } from "./types";
import type { SceneMusic } from "../components/Motion";

/** Токены темы. Общие компоненты читают только их, поэтому один и тот же
 *  Counter/Chart выглядит по-разному в разных стилях. */
export interface Theme {
  /** Фон кадра (CSS color/gradient). */
  bg: string;
  /** Основной цвет текста и фигур. */
  fg: string;
  /** Второстепенный текст. */
  muted: string;
  accent: string;
  accent2: string;
  /** Палитра для графиков и иконок. */
  palette: string[];
  /** Поверхность карточек/панелей. */
  surface: string;
  fontDisplay: string;
  fontBody: string;
  weightDisplay: number;
  weightBody: number;
  /** Верхний регистр для заголовков. */
  uppercase?: boolean;
  letterSpacing?: string;
  /** Свечение (glow): радиус в px при 1080 по короткой стороне, 0 = выкл. */
  glow: number;
  radius: number;
  shadow: string;
  /** Цвет человечков и выделенных человечков. */
  person: string;
  personHighlight: string;
}

export interface SceneProps<S extends Scene = Scene> {
  scene: S;
  theme: Theme;
  layout: Layout;
  /** Длительность сцены в кадрах. */
  durationInFrames: number;
  index: number;
  total: number;
  /** Абсолютный кадр начала сцены в ролике. */
  start: number;
  /** Музыка под сценой (для эквалайзера/пульса в такт: Equalizer, Pulse из Motion). */
  music?: SceneMusic;
}

export interface StyleDefinition {
  id: string;
  theme: Theme;
  /** Анимация входа сцен по умолчанию. */
  transition: TransitionType;
  /** Длина входа сцены и нахлёста с предыдущей в кадрах. */
  enterFrames: number;
  /** Устарело: выход теперь идёт в нахлёст с входом следующей сцены (длина = enterFrames). */
  exitFrames: number;
  /** Сила камеры (наезд + дрейф внутри сцены): 0 = выкл, 1 = обычно. По умолчанию 1. */
  camera?: number;
  /** Сквозной фон под всеми сценами (не перезапускается между сценами). */
  Background?: React.FC<{ theme: Theme; layout: Layout }>;
  /** Слой поверх сцен (виньетка, зерно). */
  Overlay?: React.FC<{ theme: Theme; layout: Layout }>;
  /** Карточка/панель, в которую generic-сцены кладут контент. */
  Panel?: React.FC<{ theme: Theme; layout: Layout; children: React.ReactNode; style?: React.CSSProperties }>;
  /** Кадры фильма для сцен type "shot": имя → компонент. */
  shots?: Record<string, React.FC<SceneProps<any>>>;
  /** Сцены стиля. Чего нет — берётся из generic-сцен движка. */
  scenes: Partial<Record<SceneType, React.FC<SceneProps<any>>>>;
  /** Шрифты: [family, файл в public/fonts без суффикса, веса]. */
  fonts: { family: string; file: string; weights: number[] }[];
  /** Музыка по умолчанию (файл из music/). */
  music?: string;
  /** Субтитры: позиция и вид. */
  subtitles?: { position?: "bottom" | "center"; box?: boolean; active?: string };
}
