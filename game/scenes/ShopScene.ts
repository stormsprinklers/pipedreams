import Phaser from "phaser";
import { DialogueSystem } from "../systems/DialogueSystem";
import { InteractionSystem } from "../systems/InteractionSystem";
import { JobSystem } from "../systems/JobSystem";
import { playerState } from "../state/playerState";
import type { Job } from "../types/game";
import { addTechnicianSprite } from "../utils/technicianSprite";
import { addToolSprite } from "../utils/toolSprites";

const BOARD_PAPER_WIDTH = 88;
const BOARD_PAPER_HEIGHT = 108;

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
    const jobs = JobSystem.getAllJobs();
    const boardCenterX = 400;
    const boardCenterY = 288;

    jobs.forEach((job, index) => {
      const offsetX = (index - (jobs.length - 1) / 2) * 50;
      const x = boardCenterX + offsetX;
      const y = boardCenterY;

      const paper = this.add
        .image(x, y, "job-posting")
        .setDisplaySize(BOARD_PAPER_WIDTH, BOARD_PAPER_HEIGHT)
        .setOrigin(0.5, 0.5)
        .setDepth(2);

      this.add
        .text(x, y - 26, job.title, {
          fontSize: "10px",
          color: "#3d2914",
          fontStyle: "bold",
          align: "center",
          wordWrap: { width: 72 },
        })
        .setOrigin(0.5)
        .setDepth(3);

      this.add
        .text(x, y + 4, `$${job.reward}`, {
          fontSize: "11px",
          color: "#2d5016",
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setDepth(3);

      this.add
        .text(x, y + 22, job.customer, {
          fontSize: "9px",
          color: "#6b5344",
        })
        .setOrigin(0.5)
        .setDepth(3);

      InteractionSystem.makeClickable(paper, () => this.showJobPosting(job));
      paper.on("pointerover", () =>
        paper.setDisplaySize(
          BOARD_PAPER_WIDTH * 1.05,
          BOARD_PAPER_HEIGHT * 1.05
        )
      );
      paper.on("pointerout", () =>
        paper.setDisplaySize(BOARD_PAPER_WIDTH, BOARD_PAPER_HEIGHT)
      );
    });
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

  private showJobPosting(job: Job): void {
    if (this.overlayContainer) return;

    this.overlayContainer = this.add.container(0, 0);
    this.overlayContainer.setDepth(20);

    const backdrop = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.6);
    backdrop.setInteractive();
    this.overlayContainer.add(backdrop);

    const paper = this.add
      .image(400, 270, "job-posting")
      .setDisplaySize(220, 270)
      .setOrigin(0.5, 0.5);
    this.overlayContainer.add(paper);

    const title = this.add
      .text(400, 175, job.title, {
        fontSize: "18px",
        color: "#3d2914",
        fontStyle: "bold",
        align: "center",
        wordWrap: { width: 180 },
      })
      .setOrigin(0.5);
    this.overlayContainer.add(title);

    const customer = this.add
      .text(400, 215, job.customer, {
        fontSize: "13px",
        color: "#6b5344",
      })
      .setOrigin(0.5);
    this.overlayContainer.add(customer);

    const symptom = this.add
      .text(400, 265, `"${job.symptom}"`, {
        fontSize: "12px",
        color: "#3d2914",
        wordWrap: { width: 170 },
        align: "center",
        fontStyle: "italic",
      })
      .setOrigin(0.5);
    this.overlayContainer.add(symptom);

    const reward = this.add
      .text(
        400,
        330,
        `Pay: $${job.reward}  ·  +${job.reputationReward} Rep`,
        { fontSize: "13px", color: "#2d5016", fontStyle: "bold" }
      )
      .setOrigin(0.5);
    this.overlayContainer.add(reward);

    const takeJobBtn = this.add.rectangle(400, 400, 160, 40, 0x6aaa5e);
    const takeJobText = this.add
      .text(400, 400, "Take Job", {
        fontSize: "15px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    InteractionSystem.makeClickable(takeJobBtn, () => {
      this.closeOverlay();
      this.scene.start("YardScene", { jobId: job.id });
    });
    InteractionSystem.addHoverHighlight(takeJobBtn, 0x6aaa5e, 0x7bbb6e);
    this.overlayContainer.add([takeJobBtn, takeJobText]);

    const closeBtn = this.add.rectangle(400, 450, 100, 32, 0x888888);
    const closeText = this.add
      .text(400, 450, "Close", { fontSize: "13px", color: "#ffffff" })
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
