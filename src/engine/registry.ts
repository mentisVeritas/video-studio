import type { StyleDefinition } from "./style";

// Все стили из styles/<имя>/index.tsx подключаются автоматически (webpack require.context).
// Новый стиль = новая папка с index.tsx, экспортирующим `default` StyleDefinition.
declare const require: {
  context(dir: string, recursive: boolean, re: RegExp): { keys(): string[]; (id: string): { default: StyleDefinition } };
};

const ctx = require.context("../../styles", true, /^\.\/[^/]+\/index\.tsx$/);

export const STYLES: Record<string, StyleDefinition> = Object.fromEntries(
  ctx.keys().map((k) => {
    const def = ctx(k).default;
    return [def.id, def];
  }),
);

export const getStyle = (id: string): StyleDefinition => {
  const s = STYLES[id];
  if (!s) throw new Error(`Стиль "${id}" не найден. Есть: ${Object.keys(STYLES).join(", ")}`);
  return s;
};
