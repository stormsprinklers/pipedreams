import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload(): void {
    this.load.image("shop-interior", "/assets/tiles/shop-interior.png");
    this.load.image("technician", "/assets/characters/technician.png");
    this.load.image("technician-back", "/assets/characters/technician-back.png");
    this.load.image(
      "technician-thumbs-up",
      "/assets/characters/technician-thumbs-up.png"
    );
    this.load.image(
      "technician-confused",
      "/assets/characters/technician-confused.png"
    );
    this.load.image("technician-dirty", "/assets/characters/technician-dirty.png");
    this.load.image("technician-shovel", "/assets/characters/technician-shovel.png");
    this.load.image("tool-shovel", "/assets/tools/shovel.png");
    this.load.image("tool-pipe-wrench", "/assets/tools/pipe-wrench.png");
    this.load.image("sprinkler-head", "/assets/irrigation/sprinkler-head.png");
    this.load.image("sprinkler-valve", "/assets/irrigation/sprinkler-valve.png");
    this.load.image("job-posting", "/assets/ui/job-posting.png");
  }

  create(): void {
    this.scene.start("ShopScene");
  }
}
