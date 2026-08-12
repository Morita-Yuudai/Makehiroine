import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Stage } from "@prisma/client";

// New stages are "generated" purely as data: insert a row with a `key`
// that a StageEnvironment renderer (src/components/three) knows how to
// build, no code deploy required. Ship the renderer ahead of the data if
// the key is new, ship the data ahead of the renderer if it should fall
// back to a generic environment (see UNKNOWN_STAGE fallback in the view).
export const stageInputSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_]+$/, "key は英小文字・数字・アンダースコアのみ"),
  name: z.string().trim().min(1).max(40),
  description: z.string().trim().min(1).max(200),
  sortOrder: z.number().int().default(0)
});

export type StageInput = z.infer<typeof stageInputSchema>;

export async function listStages(): Promise<Stage[]> {
  return prisma.stage.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function getStageByKey(key: string): Promise<Stage | null> {
  return prisma.stage.findUnique({ where: { key } });
}

export async function createStage(input: StageInput): Promise<Stage> {
  const data = stageInputSchema.parse(input);
  return prisma.stage.create({ data });
}
