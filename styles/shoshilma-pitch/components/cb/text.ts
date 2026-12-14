// Тексты брифа для экрана ЦБ: data сцен «cb» и «freeze» (оба кадра показывают один и тот же дашборд).
import { useVideoConfig } from "remotion";
import type { Scenario } from "../../../../src/engine/types";
import type { DashText } from "./Dashboard";

export const useDashText = (): DashText => {
  const { props } = useVideoConfig();
  const sc = props as unknown as Scenario;
  const data = (shot: string) => ((sc?.scenes ?? []).find((s) => s.type === "shot" && (s as { shot?: string }).shot === shot) as { data?: Record<string, unknown> } | undefined)?.data ?? {};
  const cb = data("cb");
  const fr = data("freeze");
  const s = (v: unknown, d: string) => (typeof v === "string" && v ? v : d);
  return {
    complaint: s(cb.complaint, "жалоба"),
    watch: s(cb.watch, "под наблюдением"),
    banner: s(cb.banner, "1 жалоба → кольцо из 6 карт"),
    button: s(fr.button, "Заморозить"),
    result: s(fr.result, "Заморожено — только суммы жертв"),
  };
};
