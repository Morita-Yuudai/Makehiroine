import { redirect } from "next/navigation";
import { getCharacter } from "@/models/character";
import { listStages } from "@/models/stage";
import { GameStageScreen } from "@/components/GameStageScreen";

export default async function GamePage({
  searchParams
}: {
  searchParams: { character?: string };
}) {
  const characterId = searchParams.character;
  if (!characterId) {
    redirect("/");
  }

  const [character, stages] = await Promise.all([getCharacter(characterId), listStages()]);

  if (!character) {
    redirect("/");
  }

  return <GameStageScreen character={character} stages={stages} />;
}
