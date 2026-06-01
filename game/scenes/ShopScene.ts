import Phaser from "phaser";
import { DialogueSystem } from "../systems/DialogueSystem";
import { InteractionSystem } from "../systems/InteractionSystem";
import { InventorySystem } from "../systems/InventorySystem";
import { JobSystem } from "../systems/JobSystem";
import { playerState } from "../state/playerState";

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
    this.drawJobsBoard();
    this.createHud();
    this.add.text(400, 30, "Sprinkler Tech Shop", {
      fontSize: "22px",
      color: "#ffffff",
      fontStyle: "bold",
    }).setOrigin(0.5);

    this.add
      .text(400, 560, DialogueSystem.get("shop_greeting"), {
        fontSize: "14px",
        color: "#e0e0e0",
        wordWrap: { width: 700 },
        align: "center",
      })
      .setOrigin(0.5);
  }

  private drawShopBackground(): void {
    this.add.rectangle(400, 300, 800, 600, 0x8b7355);
    this.add.rectangle(400, 500, 800, 200, 0x6b5344);
    this.add.rectangle(400, 120, 800, 80, 0x5c4a3a);
  }

  private drawTechnician(): void {
    const tech = this.add.rectangle(200, 420, 32, 48, 0x4a90d9);
    this.add
      .text(200, 460, "You", { fontSize: "12px", color: "#ffffff" })
      .setOrigin(0.5);
    this.add.rectangle(200, 395, 24, 24, 0xf5c6a5);
    tech.setDepth(1);
  }

  private drawToolShelf(): void {
    this.add.rectangle(650, 200, 180, 120, 0x4a3728);
    this.add
      .text(650, 130, "Tool Shelf", {
        fontSize: "16px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    const tools = InventorySystem.getAllTools();
    tools.forEach((tool, index) => {
      const x = 580 + (index % 2) * 70;
      const y = 170 + Math.floor(index / 2) * 40;
      this.add.rectangle(x, y, 28, 28, 0x888888);
      this.add
        .text(x, y + 22, tool.name, { fontSize: "10px", color: "#dddddd" })
        .setOrigin(0.5);
    });
  }

  private drawJobsBoard(): void {
    const board = this.add.rectangle(400, 220, 200, 140, 0xc4a574);
    this.add
      .text(400, 160, "Jobs Board", {
        fontSize: "16px",
        color: "#3d2914",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    this.add
      .text(400, 250, "Click to view jobs", {
        fontSize: "12px",
        color: "#3d2914",
      })
      .setOrigin(0.5);

    InteractionSystem.makeClickable(board, () => this.showJobSelection());
    InteractionSystem.addHoverHighlight(board, 0xc4a574, 0xd4b584);
  }

  private createHud(): void {
    this.moneyText = this.add.text(20, 20, "", {
      fontSize: "16px",
      color: "#ffffff",
      backgroundColor: "#00000088",
      padding: { x: 8, y: 4 },
    });
    this.reputationText = this.add.text(20, 50, "", {
      fontSize: "16px",
      color: "#ffffff",
      backgroundColor: "#00000088",
      padding: { x: 8, y: 4 },
    });
    this.updateHud();
  }

  private updateHud(): void {
    this.moneyText.setText(`Money: $${playerState.money}`);
    this.reputationText.setText(`Reputation: ${playerState.reputation}`);
  }

  private showJobSelection(): void {
    if (this.overlayContainer) return;

    this.overlayContainer = this.add.container(0, 0);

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
