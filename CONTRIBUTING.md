# Contributing

Thanks for taking the time to contribute to the Samy website.

Bug fixes, new features, documentation updates, and suggestions are welcome.

## Before you start

For large features or changes to the project structure, open an issue or talk to us in the [Samy Support Server](https://samy.zoomhub.xyz/discord) first.

This helps avoid duplicated work and makes sure the change fits the project.

## Branches

Work on a feature branch based on `master`. Do not commit directly to `master`; open a pull request when your changes are ready.

## Getting started

Fork the repository and clone your fork:

```bash
git clone https://github.com/TheOldZoom/samy-web.git
cd samy-web
git checkout -b describe-your-change
```

Install dependencies and create your local environment file:

```bash
bun install
cp .env.example .env.local
```

Fill in the values needed for the features you are working on. A running Samy bot API is needed for bot-backed pages and dashboard features. See the [README](README.md#environment-variables) for environment variable details, Discord OAuth callbacks, and private API setup.

Start the development server:

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The development and production commands prepare the Satoshi font automatically on first run.

## Project structure

```text
src/
├── app/                 # Next.js routes and API handlers
├── components/          # Shared UI and page components
├── content/
│   ├── docs/            # MDX documentation pages
│   └── commands.json    # Optional exported command metadata
├── hooks/               # Shared React hooks
└── lib/                 # API clients and feature logic
scripts/                 # Maintenance scripts
public/                  # Static assets
```

## Making changes

Keep each change focused. Avoid mixing unrelated features, fixes, and refactors in one pull request.

Follow the existing code style and reuse shared components and helpers where possible. Put route-specific UI in `src/app` and reusable UI in `src/components`.

### Pages and components

The site uses the Next.js App Router. Keep server-only logic on the server and do not expose secrets or private API credentials to browser code. Variables prefixed with `NEXT_PUBLIC_` are exposed to the client.

Use the existing design system and component patterns. For visible changes, check the page at desktop and mobile sizes and include screenshots in your pull request when helpful.

### Documentation

Documentation pages are MDX files in `src/content/docs`. Update relevant docs when a feature, setting, workflow, or user-facing behavior changes.

### Bot API and dashboard changes

The website's bot API client and shared API behavior live in `src/lib`. Dashboard writes are sent through the website server, and the bot performs its own permission checks. Keep credentials server-side and preserve those permission checks when changing dashboard functionality.

The bot API itself is maintained in [TheOldZoom/samy](https://github.com/TheOldZoom/samy). If a website change needs a new or changed API endpoint, coordinate and submit the corresponding bot change as well.

## Formatting and checks

Format files before opening a pull request:

```bash
bun run format .
```

Run the relevant checks:

```bash
bun run lint
bun run typecheck
bun run test
bun run build
```

The test script runs the verification-flow tests. Run a production build for changes that affect routes, rendering, or integration behavior. Include any manual testing you performed in your pull request.

## Commits

Use short, clear commit messages that explain the change.

Good examples:

```text
Add server showcase filters
Fix dashboard settings save
Update verification guide
```

Avoid vague messages such as `update`, `fix`, or `changes`.

## Pull requests

Push your feature branch to your fork and open a pull request against `master`.

Your pull request should explain:

- What changed
- Why the change is needed
- How it was tested
- Whether it changes environment variables or depends on a bot API change
- Whether documentation was updated

Screenshots or recordings are helpful for visible UI changes.

## Code review

Maintainers may ask for changes. Make updates on the same branch and push them again; the pull request will update automatically.

Once the pull request is approved, a maintainer will merge it into `master`.

Thanks for helping improve Samy!
