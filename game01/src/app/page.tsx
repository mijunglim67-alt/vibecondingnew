import { ShooterGame } from "@/components/game/shooter-game";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-3 [@media(max-height:500px)]:p-1">
      <ShooterGame />
    </main>
  );
}
