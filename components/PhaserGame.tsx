"use client";

import { useEffect, useRef } from "react";
import type Phaser from "phaser";

export default function PhaserGame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    let destroyed = false;

    const initGame = async () => {
      const { createGame } = await import("@/game/main");
      if (destroyed || !containerRef.current) return;
      gameRef.current = createGame(containerRef.current);
    };

    initGame();

    return () => {
      destroyed = true;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="phaser-game"
      className="rounded-lg overflow-hidden shadow-xl border border-emerald-800/30"
    />
  );
}
