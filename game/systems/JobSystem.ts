import jobsData from "../data/jobs.json";
import { playerState } from "../state/playerState";
import type { Job, RepairStep } from "../types/game";

export class JobSystem {
  private static jobs: Job[] = jobsData as Job[];

  static getAllJobs(): Job[] {
    return this.jobs;
  }

  static getJobById(id: string): Job | undefined {
    return this.jobs.find((job) => job.id === id);
  }

  static completeJob(jobId: string): void {
    const job = this.getJobById(jobId);
    if (!job) return;

    playerState.money += job.reward;
    playerState.reputation += job.reputationReward;

    if (!playerState.completedJobs.includes(jobId)) {
      playerState.completedJobs.push(jobId);
    }
  }

  static isCorrectStep(job: Job, stepIndex: number, action: RepairStep): boolean {
    return job.requiredSteps[stepIndex] === action;
  }

  static getStepLabel(job: Job, stepIndex: number): string {
    if (stepIndex >= job.requiredSteps.length) return "Complete";
    return job.requiredSteps[stepIndex];
  }
}
