import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Character } from "@prisma/client";

// Domain-level validation for the character-generation form. Kept separate
// from the Prisma schema so the M layer can validate input before it ever
// reaches the database.
export const GENDERS = ["MALE", "FEMALE"] as const;
export const UNIFORM_VARIANTS = ["STANDARD", "SUMMER", "WINTER"] as const;

export const HAIR_COLORS = [
  { key: "black", label: "黒", hex: "#1b1b1f" },
  { key: "navy", label: "紺", hex: "#25325c" },
  { key: "brown", label: "栗色", hex: "#5b3a29" },
  { key: "ash", label: "灰",  hex: "#7d8597" }
] as const;

export const ACCENT_COLORS = [
  { key: "pink", label: "ピンク", hex: "#ef5b8c" },
  { key: "sky", label: "スカイ", hex: "#4fb0e0" },
  { key: "gold", label: "ゴールド", hex: "#e0b23c" },
  { key: "green", label: "グリーン", hex: "#4caf7d" }
] as const;

export const characterInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "名前を入力してください")
    .max(20, "名前は20文字以内で入力してください"),
  gender: z.enum(GENDERS),
  hairColor: z.enum(HAIR_COLORS.map((c) => c.key) as [string, ...string[]]),
  accentColor: z.enum(ACCENT_COLORS.map((c) => c.key) as [string, ...string[]]),
  uniformVariant: z.enum(UNIFORM_VARIANTS).default("STANDARD")
});

export type CharacterInput = z.infer<typeof characterInputSchema>;

export async function listCharacters(): Promise<Character[]> {
  return prisma.character.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getCharacter(id: string): Promise<Character | null> {
  return prisma.character.findUnique({ where: { id } });
}

export async function createCharacter(input: CharacterInput): Promise<Character> {
  const data = characterInputSchema.parse(input);
  return prisma.character.create({ data });
}

export async function deleteCharacter(id: string): Promise<void> {
  await prisma.character.delete({ where: { id } });
}
