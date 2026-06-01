import Link from "next/link";
import PhaserGame from "@/components/PhaserGame";

export default function PlayPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-emerald-950 px-4 py-8">
      <div className="mb-4 text-center">
        <Link
          href="/"
          className="text-emerald-400 hover:text-emerald-300 text-sm mb-2 inline-block"
        >
          ← Back to Home
        </Link>
        <h1 className="text-2xl font-bold text-emerald-100">Pipe Dreams</h1>
      </div>
      <PhaserGame />
    </main>
  );
}
