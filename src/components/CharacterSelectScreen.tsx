"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Character } from "@prisma/client";
import { ACCENT_COLORS, HAIR_COLORS } from "@/models/character";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { StudentModel } from "@/components/three/StudentModel";

type Gender = "MALE" | "FEMALE";

export function CharacterSelectScreen({ initialCharacters }: { initialCharacters: Character[] }) {
  const router = useRouter();
  const [characters, setCharacters] = useState(initialCharacters);
  const [selectedId, setSelectedId] = useState<string | null>(initialCharacters[0]?.id ?? null);
  const [mode, setMode] = useState<"select" | "create">(initialCharacters.length ? "select" : "create");

  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender>("FEMALE");
  const [hairColor, setHairColor] = useState<(typeof HAIR_COLORS)[number]["key"]>(HAIR_COLORS[0].key);
  const [accentColor, setAccentColor] = useState<(typeof ACCENT_COLORS)[number]["key"]>(ACCENT_COLORS[0].key);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hairHex = useMemo(() => HAIR_COLORS.find((c) => c.key === hairColor)?.hex ?? "#1b1b1f", [hairColor]);
  const accentHex = useMemo(
    () => ACCENT_COLORS.find((c) => c.key === accentColor)?.hex ?? "#ef5b8c",
    [accentColor]
  );

  const selected = characters.find((c) => c.id === selectedId) ?? null;

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, gender, hairColor, accentColor, uniformVariant: "STANDARD" })
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.formErrors?.join(", ") ?? "作成に失敗しました");
      }
      const created: Character = payload.character;
      setCharacters((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setMode("select");
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "作成に失敗しました");
    } finally {
      setSubmitting(false);
    }
  }

  function handleStart() {
    if (!selected) return;
    router.push(`/game?character=${selected.id}`);
  }

  return (
    <main className="min-h-screen bg-makeine-navy text-makeine-cream">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-10">
        <header>
          <p className="text-sm tracking-widest text-makeine-pink">MAKEHIROINE // CHARACTER GENERATION</p>
          <h1 className="mt-1 text-2xl font-bold">キャラクターを選ぶ・つくる</h1>
        </header>

        <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
          <div className="rounded-xl border border-white/10 bg-black/20">
            <div className="h-72 md:h-96">
              <SceneCanvas cameraPosition={[0, 1.4, 3.4]}>
                <StudentModel
                  gender={mode === "create" ? gender : (selected?.gender as Gender) ?? "FEMALE"}
                  hairColorHex={
                    mode === "create"
                      ? hairHex
                      : HAIR_COLORS.find((c) => c.key === selected?.hairColor)?.hex ?? hairHex
                  }
                  accentColorHex={
                    mode === "create"
                      ? accentHex
                      : ACCENT_COLORS.find((c) => c.key === selected?.accentColor)?.hex ?? accentHex
                  }
                  spin
                />
              </SceneCanvas>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode("select")}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  mode === "select" ? "bg-makeine-pink text-makeine-navy" : "bg-white/10 text-white/70"
                }`}
              >
                既存キャラ
              </button>
              <button
                type="button"
                onClick={() => setMode("create")}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  mode === "create" ? "bg-makeine-pink text-makeine-navy" : "bg-white/10 text-white/70"
                }`}
              >
                新規生成
              </button>
            </div>

            {mode === "select" ? (
              <div className="flex flex-col gap-3">
                {characters.length === 0 && (
                  <p className="text-sm text-white/60">キャラクターがまだいません。「新規生成」から作成してください。</p>
                )}
                <ul className="flex flex-col gap-2">
                  {characters.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(c.id)}
                        className={`w-full rounded-lg border px-4 py-3 text-left transition ${
                          c.id === selectedId
                            ? "border-makeine-pink bg-makeine-pink/10"
                            : "border-white/10 bg-white/5 hover:border-white/30"
                        }`}
                      >
                        <div className="font-semibold">{c.name}</div>
                        <div className="text-xs text-white/60">
                          {c.gender === "MALE" ? "男子" : "女子"} ・ 制服: {c.uniformVariant}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={handleStart}
                  className="mt-2 rounded-lg bg-makeine-pink px-4 py-3 font-bold text-makeine-navy disabled:opacity-40"
                >
                  このキャラでゲーム開始
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1 text-sm">
                  名前
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={20}
                    placeholder="キャラクター名"
                    className="rounded-md border border-white/20 bg-white/5 px-3 py-2 text-white outline-none focus:border-makeine-pink"
                  />
                </label>

                <fieldset className="flex flex-col gap-1 text-sm">
                  <legend className="mb-1">性別</legend>
                  <div className="flex gap-2">
                    {(["FEMALE", "MALE"] as Gender[]).map((g) => (
                      <button
                        type="button"
                        key={g}
                        onClick={() => setGender(g)}
                        className={`rounded-md border px-3 py-1.5 ${
                          gender === g ? "border-makeine-pink bg-makeine-pink/10" : "border-white/20"
                        }`}
                      >
                        {g === "FEMALE" ? "女子高校生" : "男子高校生"}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-1 text-sm">
                  <legend className="mb-1">髪色</legend>
                  <div className="flex gap-2">
                    {HAIR_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c.key}
                        onClick={() => setHairColor(c.key)}
                        title={c.label}
                        style={{ backgroundColor: c.hex }}
                        className={`h-8 w-8 rounded-full border-2 ${
                          hairColor === c.key ? "border-makeine-pink" : "border-white/30"
                        }`}
                      />
                    ))}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-1 text-sm">
                  <legend className="mb-1">アクセントカラー(リボン/ネクタイ)</legend>
                  <div className="flex gap-2">
                    {ACCENT_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c.key}
                        onClick={() => setAccentColor(c.key)}
                        title={c.label}
                        style={{ backgroundColor: c.hex }}
                        className={`h-8 w-8 rounded-full border-2 ${
                          accentColor === c.key ? "border-makeine-pink" : "border-white/30"
                        }`}
                      />
                    ))}
                  </div>
                </fieldset>

                {error && <p className="text-sm text-red-400">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-makeine-pink px-4 py-3 font-bold text-makeine-navy disabled:opacity-40"
                >
                  {submitting ? "生成中..." : "キャラクターを生成"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
