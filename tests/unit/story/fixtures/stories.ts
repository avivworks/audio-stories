// Valid story documents per shape, used across domain tests.

const words = (n: number, word = "calm") => Array.from({ length: n }, () => word).join(" ");

export const linearStory = {
  schemaVersion: 1,
  shape: "linear",
  language: "en",
  title: "The Sleepy Moon",
  segments: {
    part1: { text: `Once upon a time ${words(110)}.` },
    part2: { text: `Then ${words(110)}.` },
    part3: { text: `At last ${words(110)}.` },
  },
  prompts: {},
};

export const shape1Story = {
  schemaVersion: 1,
  shape: "shape1",
  language: "en",
  title: "Maya and the Kite",
  segments: {
    opening: { text: `Maya found a kite ${words(200)}.` },
    ending1: { text: `Maya flew high ${words(150)}.` },
    ending2: { text: `Maya stayed home ${words(150)}.` },
  },
  prompts: {
    choice: {
      text: "Should Maya fly the kite, or stay and draw?",
      options: [
        { label: "fly the kite", icon: "kite" },
        { label: "stay and draw", icon: "pencil" },
      ],
    },
  },
};

export const shape3Story = {
  schemaVersion: 1,
  shape: "shape3",
  language: "en",
  title: "Noam's Big Day",
  segments: {
    opening: { text: `Noam woke up early ${words(80)}.` },
    pickA1: { text: `Noam walked into the forest ${words(60)}.` },
    pickA2: { text: `Noam walked down to the sea ${words(60)}.` },
    pickB1: { text: `A friendly dragon came along ${words(60)}.` },
    pickB2: { text: `A little rabbit came along ${words(60)}.` },
    middle: { text: `They found a shiny box ${words(80)}.` },
    ending1: { text: `They opened it together ${words(80)}.` },
    ending2: { text: `They left it for tomorrow ${words(80)}.` },
  },
  prompts: {
    pickA: {
      text: "Where should Noam go: the forest or the sea?",
      options: [
        { label: "forest", icon: "tree" },
        { label: "sea", icon: "wave" },
      ],
    },
    pickB: {
      text: "Who should come along: a dragon or a rabbit?",
      options: [
        { label: "dragon", icon: "dragon" },
        { label: "rabbit", icon: "rabbit" },
      ],
    },
    choice: {
      text: "Should they open the box now, or wait?",
      options: [
        { label: "open it", icon: "gift" },
        { label: "wait", icon: "moon" },
      ],
    },
  },
};

export const shape2Story = {
  ...shape3Story,
  shape: "shape2",
  segments: {
    opening: shape3Story.segments.opening,
    pickA1: shape3Story.segments.pickA1,
    pickA2: shape3Story.segments.pickA2,
    middle: shape3Story.segments.middle,
    ending1: shape3Story.segments.ending1,
    ending2: shape3Story.segments.ending2,
  },
  prompts: { pickA: shape3Story.prompts.pickA, choice: shape3Story.prompts.choice },
};

export const clone = <T>(value: T): T => structuredClone(value);
