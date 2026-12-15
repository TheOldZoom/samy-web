# Samy website

Next.js website for the [Samy Discord bot](https://github.com/TheOldZoom/samy). The site includes public feature pages, commands, guides, live status, a server showcase, Discord login, server settings, and a message builder.

## Run locally

1. Copy `.env.example` to `.env.local` and fill in the values below.
2. Run `bun install` and `bun run dev`.
3. Open `http://localhost:3000`.

Development and production builds download Satoshi directly from Fontshare on first run and serve it locally. The font file stays outside version control under the [Fontshare license](https://www.fontshare.com/licenses/itf-ffl).

| Variable                         | Purpose                                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`           | Canonical site URL.                                                                                              |
| `BOT_API_URL`                    | Private address of the running Samy bot API.                                                                     |
| `BOT_API_SECRET`                 | Required for verification and Discord OAuth; must match `WEBSITE_API_SECRET` and contain at least 24 characters. |
| `DISCORD_CLIENT_ID`              | Samy's Discord application ID.                                                                                   |
| `DISCORD_BOT_PERMISSIONS`        | Invite permissions for Samy's current features.                                                                  |
| `SESSION_SECRET`                 | Random secret of at least 32 characters for encrypted login cookies.                                             |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key used by the verification page.                                                     |
| `TURNSTILE_SECRET_KEY`           | Server-only Cloudflare Turnstile secret used for Siteverify.                                                     |
| `NEXT_PUBLIC_SUPPORT_URL`        | Optional approved support server invite.                                                                         |

Register `http://localhost:3000/api/auth/callback` and `http://localhost:3000/api/verification/callback` for local development, and the matching `https://samy.zoomhub.xyz` callback URLs for production in the Discord application OAuth settings. Dashboard login uses the `identify` and `guilds` scopes; verification uses `identify` only and does not create a dashboard session. Discord REST requests—including OAuth exchange, identity lookup, and server listing—run through the bot API. Configure `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` on the bot; only the application ID is needed on the website for browser redirects. All dashboard writes pass through the website server and the bot rechecks permissions.

Configure a Cloudflare Turnstile widget for the website host and set its site key and secret above. Turnstile and Discord identity confirmation are mandatory for website verification. Server administrators can configure verification, its role, private alert channel, and risk checks in `/config verification` or the server dashboard. Choose a panel channel, then use **Send verification message** to post a standalone Verify button. Saving settings does not post it, and it is not part of join or welcome messages. Members receive their one-time website link privately after clicking it. Elevated-risk checks flag staff for review without denying role assignment.

Generate a random API secret of at least 24 characters (for example, `openssl rand -hex 32`) and set the same value as `BOT_API_SECRET` on the website and `WEBSITE_API_SECRET` on the bot. Discord OAuth and verification endpoints require this secret. Other private API requests can be unauthenticated if it is unset, so keep the bot API bound to loopback or a trusted private network. Keep secrets server-side; never expose them through a `NEXT_PUBLIC_` variable.

The bot must be running with its website API enabled. Public pages show unavailable states when the bot API is down. The dashboard and publishing require OAuth credentials.

## Commands and checks

- `bun run sync:commands`: optionally export command metadata from `../samy` (or `SAMY_BOT_SOURCE`) to `src/content/commands.json`.
- `bun run typecheck`: check TypeScript.
- `bun run lint`: run ESLint.
- `bun run test`: run verification-flow tests.
- `bun run build`: create the production build.

The Commands page reads `/api/v1/commands` from the running bot API and revalidates the response every 30 seconds.
