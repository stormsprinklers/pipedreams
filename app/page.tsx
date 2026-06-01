import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-emerald-50 px-4">
      <h1 className="text-5xl font-bold text-emerald-800 mb-3">Pipe Dreams</h1>
      <p className="text-xl text-emerald-600 mb-10">
        A cozy sprinkler repair RPG
      </p>
      <Link
        href="/play"
        className="px-8 py-4 bg-emerald-600 text-white text-lg font-semibold rounded-xl hover:bg-emerald-700 transition-colors shadow-md"
      >
        Play
      </Link>
    </main>
  );
}
