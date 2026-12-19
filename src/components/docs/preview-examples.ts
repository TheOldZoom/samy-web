import type { ScriptMessage } from "@/lib/script-message";

const THEOLDZOOM_ID = "1041378399005978624";
const THEOLDZOOM_AVATAR = `https://cdn.discordapp.com/avatars/${THEOLDZOOM_ID}/b632e22c0007c2a4c795733f92de9ca1.png`;
const THEOLDZOOM_MENTION = `<@${THEOLDZOOM_ID}>`;
const GUILD_ID = "987654321098765432";
const GUILD_ICON = "/samy.png";

export const previewExamples: Record<string, ScriptMessage> = {
  minimalEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "Hello!",
          description: "This is my first embed.",
          color: 5793266,
        },
      ],
    },
  },
  blurpleEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "Blurple",
          color: 5793266,
        },
      ],
    },
  },
  redEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "Red",
          color: 15548997,
        },
      ],
    },
  },
  greenEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "Green",
          color: 5763719,
        },
      ],
    },
  },
  embedWithAuthorFooter: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          author: {
            name: "Samy",
            icon_url: "https://cdn.discordapp.com/embed/avatars/0.png",
            url: "https://discord.com",
          },
          title: "With Author & Footer",
          description: "Author at top, footer at bottom.",
          thumbnail: {
            url: "https://cdn.discordapp.com/embed/avatars/1.png",
          },
          image: {
            url: "https://cdn.discordapp.com/embed/avatars/2.png",
          },
          footer: {
            text: "Made with Samy",
            icon_url: "https://cdn.discordapp.com/embed/avatars/3.png",
          },
          color: 5793266,
        },
      ],
    },
  },
  embedWithFields: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "Server Stats",
          fields: [
            { name: "Members", value: "1,234", inline: true },
            { name: "Boosts", value: "15", inline: true },
            { name: "Channels", value: "42", inline: true },
            { name: "Description", value: "This server is awesome!", inline: false },
          ],
          color: 5763719,
        },
      ],
    },
  },
  embedWithButtons: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "Useful Links",
          color: 5793266,
        },
      ],
      components: [
        {
          type: 1,
          components: [
            { type: 2, label: "Discord", url: "https://discord.com" },
            { type: 2, label: "GitHub", url: "https://github.com" },
          ],
        },
      ],
    },
  },
  completeWelcomeEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          author: {
            name: THEOLDZOOM_MENTION,
            icon_url: THEOLDZOOM_AVATAR,
          },
          title: "Welcome to My Server!",
          description: `Hey ${THEOLDZOOM_MENTION}, thanks for joining! Check out #rules and #introductions.`,
          color: 5763719,
          thumbnail: {
            url: "https://cdn.discordapp.com/embed/avatars/0.png",
          },
          fields: [
            { name: "Members", value: "1,234", inline: true },
            { name: "Boosts", value: "15", inline: true },
          ],
          footer: { text: "Enjoy your stay!" },
          timestamp: new Date().toISOString(),
        },
      ],
    },
  },
  minimalCV2: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          components: [
            { type: 10, content: "Hello world!" },
          ],
        },
      ],
    },
  },
  coloredContainer: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          accent_color: 5793266,
          components: [
            { type: 10, content: "# Announcement" },
            { type: 10, content: "We have updates!" },
          ],
        },
      ],
    },
  },
  sectionWithButton: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          components: [
            {
              type: 9,
              components: [
                { type: 10, content: "Click the button below" },
              ],
              accessory: { type: 2, label: "Open Discord", url: "https://discord.com" },
            },
          ],
        },
      ],
    },
  },
  sectionWithThumbnail: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          components: [
            {
              type: 9,
              components: [
                { type: 10, content: "# Profile" },
                { type: 10, content: "This is a profile card" },
              ],
              accessory: {
                type: 11,
                media: { url: "https://cdn.discordapp.com/embed/avatars/0.png" },
              },
            },
          ],
        },
      ],
    },
  },
  mediaGallery: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          components: [
            { type: 10, content: "# Screenshots" },
            {
              type: 12,
              items: [
                { media: { url: "https://cdn.discordapp.com/embed/avatars/0.png" } },
                { media: { url: "https://cdn.discordapp.com/embed/avatars/1.png" } },
              ],
            },
          ],
        },
      ],
    },
  },
  cv2WithButtons: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          components: [
            { type: 10, content: "Useful links" },
            { type: 2, label: "Discord", url: "https://discord.com" },
            { type: 2, label: "GitHub", url: "https://github.com" },
          ],
        },
      ],
    },
  },
  completeWelcomeCV2: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          accent_color: 5763719,
          components: [
            {
              type: 9,
              components: [
                { type: 10, content: "# Welcome to My Server!" },
                { type: 10, content: `Hey ${THEOLDZOOM_MENTION}, glad you're here!` },
              ],
              accessory: {
                type: 11,
                media: { url: "https://cdn.discordapp.com/embed/avatars/0.png" },
              },
            },
            { type: 14, divider: true },
            { type: 10, content: "Start in #general and read the rules." },
            { type: 2, label: "Rules", url: "https://discord.com" },
            { type: 14, divider: true, spacing: 2 },
            { type: 10, content: "**Quick links**" },
            { type: 2, label: "Discord", url: "https://discord.com" },
            { type: 2, label: "GitHub", url: "https://github.com" },
          ],
        },
      ],
    },
  },
  announcementEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "📢 Server Update",
          description: "We've added new features!",
          color: 5793266,
          fields: [
            { name: "What's new", value: "• Feature 1\n• Feature 2", inline: false },
          ],
          footer: { text: "Samy Bot" },
          timestamp: new Date().toISOString(),
        },
      ],
    },
  },
  rulesEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          title: "📋 Server Rules",
          description: "Please read before chatting.",
          color: 15548997,
          fields: [
            { name: "1. Be respectful", value: "No harassment, hate speech, or toxicity.", inline: false },
            { name: "2. No spam", value: "Keep messages meaningful.", inline: false },
            { name: "3. Use channels correctly", value: "Read channel topics.", inline: false },
            { name: "4. English only", value: "Use #other-languages for other languages.", inline: false },
          ],
          footer: { text: "Violations may result in mute/ban" },
        },
      ],
      components: [
        {
          type: 1,
          components: [
            { type: 2, label: "Full Rules", url: "https://discord.com" },
          ],
        },
      ],
    },
  },
  userProfileEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          author: {
            name: THEOLDZOOM_MENTION,
            icon_url: THEOLDZOOM_AVATAR,
          },
          title: "theoldzoom's Profile",
          description: "Member of My Server",
          color: 5793266,
          thumbnail: {
            url: THEOLDZOOM_AVATAR,
          },
          fields: [
            { name: "Joined", value: "June 15, 2023", inline: true },
            { name: "Roles", value: "Moderator", inline: true },
            { name: "Boosting", value: "Yes", inline: true },
          ],
          footer: { text: `User ID: ${THEOLDZOOM_ID}` },
          timestamp: new Date().toISOString(),
        },
      ],
    },
  },
  eventCV2: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          accent_color: 15418782,
          components: [
            {
              type: 9,
              components: [
                { type: 10, content: "# 🎉 Community Event!" },
                { type: 10, content: "Join us this Friday for game night!" },
              ],
              accessory: {
                type: 11,
                media: { url: "https://cdn.discordapp.com/embed/avatars/4.png" },
              },
            },
            { type: 14, divider: true },
            { type: 10, content: "**When:** Friday 7 PM UTC" },
            { type: 10, content: "**Where:** <#voice-channel-id>" },
            { type: 10, content: "**Games:** Jackbox, Among Us, more" },
            { type: 14, divider: true, spacing: 2 },
            { type: 2, label: "Add to Calendar", url: "https://calendar.google.com" },
            { type: 2, label: "RSVP", url: "https://discord.com" },
          ],
        },
      ],
    },
  },
  customBanDM: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          author: {
            name: "@Moderator",
            icon_url: "https://cdn.discordapp.com/embed/avatars/0.png",
          },
          title: "You were banned from My Server",
          description: "**Reason:** Spamming in #general\n#1234\nDuration: 1 day",
          color: 15548997,
          footer: { text: "Contact staff if this was a mistake." },
        },
      ],
    },
  },
  customJailMessage: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          accent_color: 16705372,
          components: [
            {
              type: 9,
              components: [
                { type: 10, content: `🔒 **${THEOLDZOOM_MENTION} has been jailed**` },
                { type: 10, content: "**Reason:** Spamming in #general\n#1234" },
              ],
              accessory: { type: 2, label: "View Case", url: "https://discord.com" },
            },
            { type: 14, divider: true },
            { type: 10, content: "Duration: 1 day" },
          ],
        },
      ],
    },
  },
  welcomeEmbed: {
    kind: "embed",
    body: {
      content: "",
      embeds: [
        {
          author: {
            name: THEOLDZOOM_MENTION,
            icon_url: THEOLDZOOM_AVATAR,
          },
          title: "Welcome to My Server!",
          description: `Hey ${THEOLDZOOM_MENTION}! 🎉 You're member **1,234**.`,
          color: 5763719,
          thumbnail: {
            url: GUILD_ICON,
          },
          fields: [
            { name: "Rules", value: "<#123456789>", inline: true },
            { name: "Roles", value: "<#987654321>", inline: true },
          ],
          footer: { text: "We're glad you're here!" },
          timestamp: new Date().toISOString(),
        },
      ],
    },
  },
  leaveCV2: {
    kind: "cv2",
    body: {
      content: "",
      components: [
        {
          type: 17,
          accent_color: 15548997,
          components: [
            {
              type: 9,
              components: [
                { type: 10, content: "# Goodbye, theoldzoom" },
                { type: 10, content: `${THEOLDZOOM_MENTION} left My Server.` },
              ],
              accessory: {
                type: 11,
                media: { url: THEOLDZOOM_AVATAR },
              },
            },
            { type: 14, divider: true },
            { type: 10, content: "We had 1,234 members." },
          ],
        },
      ],
    },
  },
};