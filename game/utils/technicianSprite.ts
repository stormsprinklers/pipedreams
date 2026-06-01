import Phaser from "phaser";

const TECHNICIAN_HEIGHT = 112;

export type TechnicianVariant =
  | "front"
  | "back"
  | "thumbs-up"
  | "confused"
  | "dirty"
  | "shovel";

export const TEXTURE_BY_VARIANT: Record<TechnicianVariant, string> = {
  front: "technician",
  back: "technician-back",
  "thumbs-up": "technician-thumbs-up",
  confused: "technician-confused",
  dirty: "technician-dirty",
  shovel: "technician-shovel",
};

export function addTechnicianSprite(
  scene: Phaser.Scene,
  x: number,
  y: number,
  depth = 2,
  variant: TechnicianVariant = "front"
): Phaser.GameObjects.Image {
  return scene.add
    .image(x, y, TEXTURE_BY_VARIANT[variant])
    .setScale(TECHNICIAN_HEIGHT / 1024)
    .setOrigin(0.5, 1)
    .setDepth(depth);
}

export function setTechnicianVariant(
  sprite: Phaser.GameObjects.Image,
  variant: TechnicianVariant
): void {
  sprite.setTexture(TEXTURE_BY_VARIANT[variant]);
}
