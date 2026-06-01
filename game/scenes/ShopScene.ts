import Phaser from "phaser";
import { DialogueSystem } from "../systems/DialogueSystem";
import { InteractionSystem } from "../systems/InteractionSystem";
import { JobSystem } from "../systems/JobSystem";
import { playerState } from "../state/playerState";
import { addTechnicianSprite } from "../utils/technicianSprite";
import { addToolSprite } from "../utils/toolSprites";

export class ShopScene extends Phaser.Scene {
  private moneyText!: Phaser.GameObjects.Text;
  private reputationText!: Phaser.GameObjects.Text;
  private overlayContainer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super("ShopScene");
  }

  create(): void {
    this.drawShopBackground();
    this.drawTechnician();
    this.drawToolShelf();
    this.drawPegboardParts();
    this.drawJobsBoard();
    this.createHud();

    this.add
      .text(400, 575, DialogueSystem.get("shop_greeting"), {
        fontSize: "13px",
        color: "#3d2914",
        wordWrap: { width: 760 },
        align: "center",
        backgroundColor: "#ffffffaa",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(5);
  }

  private drawShopBackground(): void {
    this.add
      .image(400, 300, "shop-interior")
      .setDisplaySize(800, 600)
      .setDepth(0);
  }

  private drawTechnician(): void {
    addTechnicianSprite(this, 155, 535, 2, "back");
  }

  private drawToolShelf(): void {
    addToolSprite(this, "shovel", 128, 248, 28, 56, 1);
    addToolSprite(this, "valve_key", 128, 318, 28, 56, 1);
    addToolSprite(this, "spray_head", 175, 283, 24, 36, 1);
  }

  private drawPegboardParts(): void {
    this.add
      .image(678, 208, "sprinkler-valve")
      .setDisplaySize(44, 34)
      .setOrigin(0.5, 0.5)
      .setDepth(1);
  }

  private drawJobsBoard(): void {
    const board = this.add.rectangle(400, 285, 165, 195, 0xffffff, 0);
    board.setDepth(1);

    this.add
      .text(400, 285, "Click to view jobs", {
        fontSize: "11px",
        color: "#6b5344",
        fontStyle: "italic",
      })
      .setOrigin(0.5)
      .setDepth(2);

    InteractionSystem.makeClickable(board, () => this.showJobSelection());
    board.on("pointerover", () => board.setFillStyle(0xf5e6a3, 0.25));
    board.on("pointerout", () => board.setFillStyle(0xffffff, 0));
  }

  private createHud(): void {
    this.moneyText = this.add.text(20, 20, "", {
      fontSize: "16px",
      color: "#ffffff",
      backgroundColor: "#00000088",
      padding: { x: 8, y: 4 },
    }).setDepth(10);
    this.reputationText = this.add.text(20, 50, "", {
      fontSize: "16px",
      color: "#ffffff",
      backgroundColor: "#00000088",
      padding: { x: 8, y: 4 },
    }).setDepth(10);
    this.updateHud();
  }

  private updateHud(): void {
    this.moneyText.setText(`Money: $${playerState.money}`);
    this.reputationText.setText(`Reputation: ${playerState.reputation}`);
  }

  private showJobSelection(): void {
    if (this.overlayContainer) return;

    this.overlayContainer = this.add.container(0, 0);
    this.overlayContainer.setDepth(20);

    const backdrop = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.6);
    backdrop.setInteractive();
    this.overlayContainer.add(backdrop);

    const panel = this.add.rectangle(400, 300, 400, 300, 0xf5f0e8);
    this.overlayContainer.add(panel);

    const title = this.add
      .text(400, 180, "Available Jobs", {
        fontSize: "20px",
        color: "#2d5016",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    this.overlayContainer.add(title);

    const jobs = JobSystem.getAllJobs();
    jobs.forEach((job, index) => {
      const y = 240 + index * 60;
      const jobBtn = this.add.rectangle(400, y, 340, 44, 0x6aaa5e);
      const jobText = this.add
        .text(400, y, `${job.title} — $${job.reward}`, {
          fontSize: "14px",
          color: "#ffffff",
        })
        .setOrigin(0.5);

      InteractionSystem.makeClickable(jobBtn, () => {
        this.closeOverlay();
        this.scene.start("YardScene", { jobId: job.id });
      });
      InteractionSystem.addHoverHighlight(jobBtn, 0x6aaa5e, 0x7bbb6e);

      this.overlayContainer!.add([jobBtn, jobText]);
    });

    const closeBtn = this.add.rectangle(400, 420, 100, 36, 0x888888);
    const closeText = this.add
      .text(400, 420, "Close", { fontSize: "14px", color: "#ffffff" })
      .setOrigin(0.5);
    InteractionSystem.makeClickable(closeBtn, () => this.closeOverlay());
    this.overlayContainer.add([closeBtn, closeText]);
  }

  private closeOverlay(): void {
    if (this.overlayContainer) {
      this.overlayContainer.destroy(true);
      this.overlayContainer = null;
    }
  }
}
