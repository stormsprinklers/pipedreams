import dialogueData from "../data/dialogue.json";

type DialogueKey = keyof typeof dialogueData;

export class DialogueSystem {
  static get(key: DialogueKey): string {
    return dialogueData[key];
  }
}
