<div align="center">

# Samy Website

**The home for Samy's Discord bot.**

Explore commands and guides, browse server listings, manage your server, and build messages.

[![Website](https://img.shields.io/badge/Website-samy.zoomhub.xyz-000000?logo=googlechrome&logoColor=white)](https://samy.zoomhub.xyz/)
[![Add to Discord](https://img.shields.io/badge/Add%20to%20Discord-5865F2?logo=discord&logoColor=white)](https://samy.zoomhub.xyz/invite)
[![Bot source](https://img.shields.io/badge/Bot%20source-GitHub-181717?logo=github&logoColor=white)](https://github.com/TheOldZoom/samy)

[Visit the website](https://samy.zoomhub.xyz/) · [Documentation](https://samy.zoomhub.xyz/docs) · [Support Server](https://samy.zoomhub.xyz/discord)

</div>

---

## About

The Samy website is the companion site for [Samy](https://github.com/TheOldZoom/samy), an open-source Discord bot. It brings the bot's commands, documentation, server showcase, verification flow, and server dashboard together in one place.

## Features

- **Command directory** - browse Samy's available commands and options
- **Documentation** - guides for moderation, utilities, social features, and more
- **Server dashboard** - manage configuration, messages, verification, logs, analytics, and showcase settings
- **Server showcase** - discover and list communities
- **Message Builder** - create and preview messages, embeds, and Components V2
- **Website verification** - verify Discord users with Turnstile and Discord identity confirmation
- **Live status** - view bot and shard availability

## Tech Stack

The website is built with:

- **[TypeScript](https://www.typescriptlang.org/)** - language
- **[Bun](https://bun.sh/)** - package manager and runtime
- **[Next.js](https://nextjs.org/)** - web framework
- **[React](https://react.dev/)** - UI library
- **[Tailwind CSS](https://tailwindcss.com/)** - styling

## Status

> The website is under active development. Features and interfaces may change.

- **Website:** [samy.zoomhub.xyz](https://samy.zoomhub.xyz/)
- **Bot source:** [TheOldZoom/samy](https://github.com/TheOldZoom/samy)
- **Support:** [Samy Support Server](https://samy.zoomhub.xyz/discord)
- **Suggestions:** have an idea or found a bug? [Open an issue](https://github.com/TheOldZoom/samy/issues)

## Getting Started

You will need [Bun](https://bun.sh/) and access to a running Samy bot API for bot-backed features.

```bash
git clone https://github.com/TheOldZoom/samy-web.git
cd samy-web
bun install
cp .env.example .env.local
```

Set the required values in `.env.local`, then start the development server:

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The development and production commands prepare the Satoshi font on first run; the font is downloaded from Fontshare and kept out of version control. See the [Fontshare license](https://www.fontshare.com/licenses/itf-ffl).

## Commands and Documentation

The website reads the command directory from `/api/v1/commands` on the running bot API and revalidates it every 30 seconds. To export command metadata locally:

```bash
bun run sync:commands
```

The script reads from `../samy` by default; set `SAMY_BOT_SOURCE` to use another bot source directory.

The documentation source is in [`src/content/docs`](src/content/docs). The website API is maintained by the [Samy bot repository](https://github.com/TheOldZoom/samy).

## Contributing

Bug fixes, features, documentation updates, and suggestions are welcome.

Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before contributing. It covers the development workflow, project structure, checks, and pull requests.

For questions or help, visit the [Samy Support Server](https://samy.zoomhub.xyz/discord).
