import Phaser from "phaser";

const TOOL_TEXTURE_BY_ID: Record<string, string> = {
  shovel: "tool-shovel",
  valve_key: "tool-pipe-wrench",
  spray_head: "sprinkler-head",
};

export function addToolSprite(
  scene: Phaser.Scene,
  toolId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  depth = 2
): Phaser.GameObjects.Image | null {
  const texture = TOOL_TEXTURE_BY_ID[toolId];
  if (!texture) return null;

  return scene.add
    .image(x, y, texture)
    .setDisplaySize(width, height)
    .setOrigin(0.5, 0.5)
    .setDepth(depth);
}
