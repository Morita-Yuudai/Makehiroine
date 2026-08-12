import { listCharacters } from "@/models/character";
import { CharacterSelectScreen } from "@/components/CharacterSelectScreen";

// Server component (V, rendered through the M layer directly) - fetches the
// initial roster server-side so the first paint has no client round-trip.
export default async function Home() {
  const characters = await listCharacters();
  return <CharacterSelectScreen initialCharacters={characters} />;
}
