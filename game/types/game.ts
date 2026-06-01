export type RepairStep =
  | "inspect_broken_head"
  | "shut_off_zone"
  | "dig_around_head"
  | "replace_spray_head"
  | "adjust_nozzle"
  | "test_zone"
  | "replace_controller"
  | "replace_solenoid"
  | "replace_valve";

export interface Job {
  id: string;
  title: string;
  reward: number;
  reputationReward: number;
  difficulty: number;
  customer: string;
  symptom: string;
  requiredSteps: RepairStep[];
  wrongActions: RepairStep[];
}

export interface Tool {
  id: string;
  name: string;
  description: string;
}

export interface PlayerState {
  money: number;
  reputation: number;
  completedJobs: string[];
}

export const ACTION_LABELS: Record<RepairStep, string> = {
  inspect_broken_head: "Inspect Broken Head",
  shut_off_zone: "Shut Off Zone",
  dig_around_head: "Dig Around Head",
  replace_spray_head: "Replace Spray Head",
  adjust_nozzle: "Adjust Nozzle",
  test_zone: "Test Zone",
  replace_controller: "Replace Controller",
  replace_solenoid: "Replace Solenoid",
  replace_valve: "Replace Valve",
};
