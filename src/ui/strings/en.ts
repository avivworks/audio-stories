// Parent-facing text. Kept out of components so a Hebrew parent UI can be added later (plan R26).
export const strings = {
  appName: "Audio Stories",
  signIn: {
    title: "Sign in",
    intro: "Enter the email address you were invited with and we'll send you a sign-in link.",
    email: "Email",
    submit: "Send sign-in link",
    sent: "Check your email for a sign-in link.",
    notInvited: "We couldn't send a link to that address. The pilot is invitation-only.",
    linkFailed: "That sign-in link didn't work or has expired. Please ask for a new one.",
  },
  consent: {
    title: "Before you start",
    intro:
      "To write and narrate stories, we send the story details you enter to these AI providers. We send your child's nickname, age and story preferences, and nothing else about your child.",
    accept: "I agree",
  },
  parent: {
    title: "Your children",
    empty: "Add a child to start making stories.",
    addChild: "Add a child",
    nickname: "Nickname",
    age: "Age",
    preferences: "What they like (optional)",
    preferencesHint: "For example: dinosaurs, the sea, their teddy bear Momo.",
    create: "Add child",
    signOut: "Sign out",
  },
} as const;
