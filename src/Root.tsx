import React from "react";
import { Composition } from "remotion";
import { ScenarioVideo, calculateMetadata } from "./engine/ScenarioVideo";
import type { Scenario } from "./engine/types";
import example from "../scenarios/_example.json";

// Одна универсальная композиция: всё описывает JSON-сценарий (inputProps).
// Рендер: node scripts/render.mjs scenarios/<id>.json
export const RemotionRoot: React.FC = () => (
  <Composition
    id="Scenario"
    component={ScenarioVideo as unknown as React.FC<Record<string, unknown>>}
    defaultProps={example as unknown as Record<string, unknown>}
    calculateMetadata={calculateMetadata as never}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
  />
);
