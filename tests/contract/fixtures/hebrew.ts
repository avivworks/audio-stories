import type { StoryDocument } from "@/schemas/story/v1/story";

const words = (n: number) => Array.from({ length: n }, () => "שקט").join(" ");

export const hebrewShape1: StoryDocument = {
  schemaVersion: 1,
  shape: "shape1",
  language: "he",
  title: "נועה והעפיפון",
  segments: {
    opening: { text: `נועה מצאה עפיפון ${words(150)}.` },
    ending1: { text: `נועה עפה גבוה ${words(120)}.` },
    ending2: { text: `נועה נשארה לצייר ${words(120)}.` },
  },
  prompts: {
    choice: {
      text: "האם נועה תעיף את העפיפון או תישאר לצייר?",
      options: [
        { label: "להעיף", icon: "kite" },
        { label: "לצייר", icon: "pencil" },
      ],
    },
  },
};
