import { NextResponse } from "next/server";
import { listStages } from "@/models/stage";

export const runtime = "nodejs";

export async function GET() {
  const stages = await listStages();
  return NextResponse.json({ stages });
}
