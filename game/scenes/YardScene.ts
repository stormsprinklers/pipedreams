import Phaser from "phaser";
import { DialogueSystem } from "../systems/DialogueSystem";
import { InteractionSystem } from "../systems/InteractionSystem";
import { JobSystem } from "../systems/JobSystem";
import { playerState } from "../state/playerState";
import {
  ACTION_LABELS,
  type Job,
  type RepairStep,
} from "../types/game";
import { addTechnicianSprite, setTechnicianVariant } from "../utils/technicianSprite";

export class YardScene extends Phaser.Scene {
  private job!: Job;
  private currentStepIndex = 0;
  private progressText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private actionMenuContainer: Phaser.GameObjects.Container | null = null;
  private completeOverlay: Phaser.GameObjects.Container | null = null;
  private moneyText!: Phaser.GameObjects.Text;
  private reputationText!: Phaser.GameObjects.Text;
  private waterSpray!: Phaser.GameObjects.Graphics;
  private zoneValve!: Phaser.GameObjects.Image;
  private sprinklerHead!: Phaser.GameObjects.Image;
  private readonly sprinklerX = 420;
  private readonly sprinklerY = 400;
  private readonly sprinklerHeight = 48;
  private technicianSprite!: Phaser.GameObjects.Image;
  private confusedResetTimer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super("YardScene");
  }

  init(data: { jobId: string }): void {
    const job = JobSystem.getJobById(data.jobId);
    if (!job) {
      console.error("Job not found:", data.jobId);
      this.scene.start("ShopScene");
      return;
    }
    this.job = job;
    this.currentStepIndex = 0;
  }

  create(): void {
    this.drawYard();
    this.drawHouse();
    this.drawTechnician();
    this.drawBrokenSprinkler();
    this.drawZoneValve();
    this.createHud();
    this.createProgressDisplay();

    this.add
      .text(400, 30, `${this.job.customer}'s Yard`, {
        fontSize: "20px",
        color: "#ffffff",
        fontStyle: "bold",
        backgroundColor: "#00000066",
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5);

    this.add
      .text(400, 60, `${DialogueSystem.get("symptom_prefix")} "${this.job.symptom}"`, {
        fontSize: "13px",
        color: "#ffffff",
        wordWrap: { width: 700 },
        align: "center",
        backgroundColor: "#00000066",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5);

    this.updateProgressText();
    this.refreshTechnicianVariant();
  }

  private drawYard(): void {
    this.add.rectangle(400, 300, 800, 600, 0x5a9e4b);
    this.add.rectangle(400, 520, 800, 160, 0x4a8a3b);
  }

  private drawHouse(): void {
    this.add.rectangle(650, 280, 180, 140, 0xd4b896);
    this.add.triangle(650, 210, 560, 280, 740, 280, 650, 180, 0xb85c38);
    this.add.rectangle(620, 310, 30, 40, 0x87ceeb);
    this.add.rectangle(680, 310, 30, 40, 0x87ceeb);
    this.add
      .text(650, 360, "House", { fontSize: "12px", color: "#3d2914" })
      .setOrigin(0.5);
  }

  private drawTechnician(): void {
    this.technicianSprite = addTechnicianSprite(this, 130, 500, 2);
  }

  private drawBrokenSprinkler(): void {
    this.sprinklerHead = this.add
      .image(this.sprinklerX, this.sprinklerY, "sprinkler-head")
      .setDisplaySize(32, this.sprinklerHeight)
      .setOrigin(0.5, 1)
      .setDepth(2);

    this.waterSpray = this.add.graphics().setDepth(3);
    this.drawWaterSpray(this.sprinklerX, this.getSprinklerSprayY());

    this.add
      .text(this.sprinklerX, this.sprinklerY + 12, "Broken Sprinkler", {
        fontSize: "11px",
        color: "#ffffff",
        backgroundColor: "#00000066",
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(2);

    InteractionSystem.makeClickable(this.sprinklerHead, () => this.showActionMenu());
  }

  private drawZoneValve(): void {
    this.zoneValve = this.add
      .image(520, 418, "sprinkler-valve")
      .setDisplaySize(52, 40)
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.add
      .text(520, 448, "Zone Valve", {
        fontSize: "10px",
        color: "#ffffff",
        backgroundColor: "#00000066",
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(2);
  }

  private getSprinklerSprayY(): number {
    return this.sprinklerY - this.sprinklerHeight;
  }

  private drawWaterSpray(x: number, y: number): void {
    this.waterSpray.clear();
    this.waterSpray.fillStyle(0x66ccff, 0.7);
    this.waterSpray.fillRect(x - 3, y - 80, 6, 80);
    this.waterSpray.fillStyle(0x88ddff, 0.4);
    this.waterSpray.fillCircle(x, y - 85, 8);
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

  private createProgressDisplay(): void {
    this.progressText = this.add.text(400, 90, "", {
      fontSize: "14px",
      color: "#ffffff",
      backgroundColor: "#00000088",
      padding: { x: 10, y: 6 },
    }).setOrigin(0.5);

    this.feedbackText = this.add.text(400, 540, "", {
      fontSize: "14px",
      color: "#ffffcc",
      wordWrap: { width: 700 },
      align: "center",
    }).setOrigin(0.5);
  }

  private updateProgressText(): void {
    const total = this.job.requiredSteps.length;
    const current = Math.min(this.currentStepIndex + 1, total);
    const stepId = this.job.requiredSteps[this.currentStepIndex];

    if (this.currentStepIndex >= total) {
      this.progressText.setText("Repair complete!");
      return;
    }

    this.progressText.setText(
      `Step ${current}/${total}: ${ACTION_LABELS[stepId]}`
    );
    this.refreshTechnicianVariant();
  }

  private showActionMenu(): void {
    if (this.completeOverlay || this.currentStepIndex >= this.job.requiredSteps.length) {
      return;
    }

    if (this.actionMenuContainer) {
      this.actionMenuContainer.destroy(true);
    }

    this.actionMenuContainer = this.add.container(0, 0);

    const backdrop = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.4);
    backdrop.setInteractive();
    this.actionMenuContainer.add(backdrop);

    const panel = this.add.rectangle(400, 320, 420, 320, 0xf5f0e8);
    this.actionMenuContainer.add(panel);

    const title = this.add
      .text(400, 180, "Choose Repair Action", {
        fontSize: "18px",
        color: "#2d5016",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    this.actionMenuContainer.add(title);

    const actions: RepairStep[] = [
      ...this.job.requiredSteps,
      ...this.job.wrongActions,
    ];

    actions.forEach((action, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = 290 + col * 220;
      const y = 230 + row * 44;

      const btn = this.add.rectangle(x, y, 200, 36, 0x6aaa5e);
      const label = this.add
        .text(x, y, ACTION_LABELS[action], {
          fontSize: "12px",
          color: "#ffffff",
        })
        .setOrigin(0.5);

      InteractionSystem.makeClickable(btn, () => this.handleAction(action));
      InteractionSystem.addHoverHighlight(btn, 0x6aaa5e, 0x7bbb6e);

      this.actionMenuContainer!.add([btn, label]);
    });

    const closeBtn = this.add.rectangle(400, 450, 100, 32, 0x888888);
    const closeText = this.add
      .text(400, 450, "Cancel", { fontSize: "13px", color: "#ffffff" })
      .setOrigin(0.5);
    InteractionSystem.makeClickable(closeBtn, () => this.closeActionMenu());
    this.actionMenuContainer.add([closeBtn, closeText]);
  }

  private closeActionMenu(): void {
    if (this.actionMenuContainer) {
      this.actionMenuContainer.destroy(true);
      this.actionMenuContainer = null;
    }
  }

  private handleAction(action: RepairStep): void {
    this.closeActionMenu();

    if (JobSystem.isCorrectStep(this.job, this.currentStepIndex, action)) {
      this.confusedResetTimer?.remove();
      this.confusedResetTimer = null;

      if (action === "inspect_broken_head") {
        this.feedbackText.setText(DialogueSystem.get("inspect_feedback"));
      } else if (action === "shut_off_zone") {
        this.waterSpray.clear();
        this.feedbackText.setText("Water shut off. Safe to work now.");
      } else if (action === "dig_around_head") {
        this.feedbackText.setText("That was a slog... you're covered in mud.");
      } else if (action === "test_zone") {
        this.drawWaterSpray(this.sprinklerX, this.getSprinklerSprayY());
        this.feedbackText.setText("Sprinkler tested — nice even spray pattern!");
      } else {
        this.feedbackText.setText(`Done: ${ACTION_LABELS[action]}`);
      }

      this.currentStepIndex++;
      this.refreshTechnicianVariant();

      if (this.currentStepIndex >= this.job.requiredSteps.length) {
        this.showJobComplete();
      } else {
        this.updateProgressText();
      }
    } else {
      this.feedbackText.setText(DialogueSystem.get("wrong_action"));
      this.showConfusedReaction();
    }
  }

  private showConfusedReaction(): void {
    this.confusedResetTimer?.remove();
    setTechnicianVariant(this.technicianSprite, "confused");
    this.confusedResetTimer = this.time.delayedCall(1800, () => {
      if (this.technicianSprite.active && this.technicianSprite.visible) {
        this.refreshTechnicianVariant();
      }
      this.confusedResetTimer = null;
    });
  }

  private isDirtyFromWork(): boolean {
    const digIndex = this.job.requiredSteps.indexOf("dig_around_head");
    return digIndex >= 0 && this.currentStepIndex > digIndex;
  }

  private isOnDigStep(): boolean {
    return this.job.requiredSteps[this.currentStepIndex] === "dig_around_head";
  }

  private refreshTechnicianVariant(): void {
    if (!this.technicianSprite.active || !this.technicianSprite.visible) {
      return;
    }

    let variant: "front" | "dirty" | "shovel" = "front";
    if (this.isDirtyFromWork()) {
      variant = "dirty";
    } else if (this.isOnDigStep()) {
      variant = "shovel";
    }

    setTechnicianVariant(this.technicianSprite, variant);
  }

  private showJobComplete(): void {
    JobSystem.completeJob(this.job.id);
    this.updateHud();
    this.updateProgressText();
    this.technicianSprite.setVisible(false);

    this.completeOverlay = this.add.container(0, 0);
    this.completeOverlay.setDepth(20);

    const backdrop = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.7);
    backdrop.setInteractive();
    this.completeOverlay.add(backdrop);

    const panel = this.add.rectangle(380, 300, 420, 280, 0xf5f0e8);
    this.completeOverlay.add(panel);

    const title = this.add
      .text(380, 210, "Job Complete!", {
        fontSize: "28px",
        color: "#2d5016",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    this.completeOverlay.add(title);

    const reward = this.add
      .text(
        380,
        265,
        `+$${this.job.reward}  |  +${this.job.reputationReward} Reputation`,
        { fontSize: "16px", color: "#3d2914" }
      )
      .setOrigin(0.5);
    this.completeOverlay.add(reward);

    const message = this.add
      .text(380, 305, DialogueSystem.get("job_complete"), {
        fontSize: "14px",
        color: "#555555",
        wordWrap: { width: 360 },
        align: "center",
      })
      .setOrigin(0.5);
    this.completeOverlay.add(message);

    const returnBtn = this.add.rectangle(380, 370, 180, 44, 0x6aaa5e);
    const returnText = this.add
      .text(380, 370, "Return to Shop", {
        fontSize: "16px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    InteractionSystem.makeClickable(returnBtn, () => {
      this.scene.start("ShopScene");
    });
    InteractionSystem.addHoverHighlight(returnBtn, 0x6aaa5e, 0x7bbb6e);

    this.completeOverlay.add([returnBtn, returnText]);

    const celebrateTech = addTechnicianSprite(this, 580, 440, 21, "thumbs-up");
    this.completeOverlay.add(celebrateTech);
  }
}
