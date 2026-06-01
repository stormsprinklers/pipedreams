import Phaser from "phaser";

type ClickableObject = Phaser.GameObjects.GameObject & {
  setInteractive(
    config?: Phaser.Types.Input.InputConfiguration
  ): Phaser.GameObjects.GameObject;
  on(event: string, fn: () => void): Phaser.GameObjects.GameObject;
};

export class InteractionSystem {
  static makeClickable(
    gameObject: Phaser.GameObjects.GameObject,
    callback: () => void
  ): void {
    const interactive = gameObject as ClickableObject;
    interactive.setInteractive({ useHandCursor: true });
    interactive.on("pointerdown", callback);
  }

  static addHoverHighlight(
    gameObject: Phaser.GameObjects.Shape,
    normalColor: number,
    hoverColor: number
  ): void {
    gameObject.on("pointerover", () => gameObject.setFillStyle(hoverColor));
    gameObject.on("pointerout", () => gameObject.setFillStyle(normalColor));
  }
}
