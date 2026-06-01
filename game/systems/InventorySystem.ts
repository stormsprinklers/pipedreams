import toolsData from "../data/tools.json";
import type { Tool } from "../types/game";

export class InventorySystem {
  private static tools: Tool[] = toolsData as Tool[];

  static getAllTools(): Tool[] {
    return this.tools;
  }

  static getToolById(id: string): Tool | undefined {
    return this.tools.find((tool) => tool.id === id);
  }
}
