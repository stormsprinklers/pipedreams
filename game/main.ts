import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { ShopScene } from "./scenes/ShopScene";
import { YardScene } from "./scenes/YardScene";

export function createGame(parent: HTMLElement): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent,
    backgroundColor: "#87ceeb",
    scene: [BootScene, ShopScene, YardScene],
  };

  return new Phaser.Game(config);
}
