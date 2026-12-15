type CommandExample = {
  invocation: string;
  title: string;
  reply: string;
  context?: string;
};

// Examples use the response labels and text from Samy's command handlers.
export const commandExamples = new Map<string, CommandExample>([
  [
    "calc",
    {
      invocation: "/calc expression: 12 * 12",
      title: "Calculator",
      reply: "144",
    },
  ],
  [
    "afk",
    {
      invocation: "/afk reason: Back soon",
      title: "AFK status set",
      reply: "You're now AFK in this server · Back soon",
    },
  ],
  [
    "text",
    {
      invocation: "/text reverse text: Samy",
      title: "Reversed text",
      reply: "ymaS",
    },
  ],
  [
    "lock",
    {
      invocation: "/lock channel: #general role: @Members reason: Staff review",
      title: "Moderation",
      reply: "Locked #general for @Members.\nReason: Staff review",
    },
  ],
  [
    "purge",
    {
      invocation: "/purge bots amount: 5",
      title: "Moderation",
      reply: "No matching messages from the last 14 days were found.",
      context: "Example reply when there are no bot messages to remove.",
    },
  ],
]);
