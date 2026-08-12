"use client";

import { useState } from "react";
import Link from "next/link";
import type { Character, Stage } from "@prisma/client";
import { ACCENT_COLORS, HAIR_COLORS } from "@/models/character";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { StudentModel } from "@/components/three/StudentModel";
import { StageEnvironment } from "@/components/three/StageEnvironment";

export function GameStageScreen({ character, stages }: { character: Character; stages: Stage[] }) {
  const [stageIndex, setStageIndex] = useState(0);
  const currentStage = stages[stageIndex] ?? null;

  function cycleStage() {
    setStageIndex((prev) => (stages.length === 0 ? 0 : (prev + 1) % stages.length));
  }

  const hairHex = HAIR_COLORS.find((c) => c.key === character.hairColor)?.hex ?? "#1b1b1f";
  const accentHex = ACCENT_COLORS.find((c) => c.key === character.accentColor)?.hex ?? "#ef5b8c";

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-makeine-navy text-makeine-cream">
      <div className="absolute inset-0">
        <SceneCanvas cameraPosition={[0, 1.6, 5]} allowOrbit>
          <StageEnvironment stageKey={currentStage?.key ?? "unknown"} />
          <StudentModel gender={character.gender as "MALE" | "FEMALE"} hairColorHex={hairHex} accentColorHex={accentHex} />
        </SceneCanvas>
      </div>

      {/* top-left: back + character */}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1">
        <Link
          href="/"
          className="pointer-events-auto w-fit rounded-full bg-black/40 px-3 py-1 text-xs text-white/80 backdrop-blur hover:bg-black/60"
        >
          ← キャラ選択に戻る
        </Link>
        <p className="rounded-md bg-black/40 px-3 py-1 text-sm font-semibold backdrop-blur">{character.name}</p>
      </div>

      {/* top-right: stage switcher */}
      <div className="absolute right-4 top-4 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={cycleStage}
          disabled={stages.length === 0}
          className="rounded-full bg-makeine-pink px-4 py-2 text-sm font-bold text-makeine-navy shadow-lg transition hover:brightness-105 disabled:opacity-40"
        >
          ステージ切替 ▸
        </button>
        {currentStage && (
          <div className="max-w-xs rounded-lg bg-black/50 px-3 py-2 text-right backdrop-blur">
            <p className="text-sm font-bold">{currentStage.name}</p>
            <p className="text-xs text-white/70">{currentStage.description}</p>
          </div>
        )}
      </div>

      {/* bottom: placeholder for future dialogue/choice UI */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-4">
        <p className="rounded-md bg-black/30 px-3 py-1 text-xs text-white/50">
          会話・選択肢・発現モードは次のフェーズで実装予定
        </p>
      </div>
    </main>
  );
}
