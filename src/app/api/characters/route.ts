import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { characterInputSchema, createCharacter, listCharacters } from "@/models/character";

// Controller (C of MVC). Runs as a Next.js Route Handler - deployable as an
// individual serverless/edge function with no long-lived process required.
export const runtime = "nodejs";

export async function GET() {
  const characters = await listCharacters();
  return NextResponse.json({ characters });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const input = characterInputSchema.parse(body);
    const character = await createCharacter(input);
    return NextResponse.json({ character }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 422 });
    }
    console.error(error);
    return NextResponse.json({ error: "Failed to create character" }, { status: 500 });
  }
}
