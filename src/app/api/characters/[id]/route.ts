import { NextResponse } from "next/server";
import { deleteCharacter, getCharacter } from "@/models/character";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const character = await getCharacter(params.id);
  if (!character) {
    return NextResponse.json({ error: "Character not found" }, { status: 404 });
  }
  return NextResponse.json({ character });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  await deleteCharacter(params.id);
  return NextResponse.json({ ok: true });
}
