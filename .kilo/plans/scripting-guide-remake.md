# Remake Scripting Reference & Variable System

## Goal
1. **Variable System** - Already uses desired format (`{user.id}`, `{user.username}`, `{guild.id}`, `{guild.icon}`, `{user.avatar}`, `{user}` for mention, `{guild.name}`). Just need to document properly.
2. **Scripting Guide** - Completely rewrite to be beginner-friendly with clear examples, explanations, and a variable reference table.

## Current State Analysis

### Variables Available (in `/home/zoom/Projects/samy/src/libs/scripting/variables.ts`)
- **User**: `{user}`, `{user.mention}`, `{user.id}`, `{user.username}`, `{user.displayname}`, `{user.tag}`, `{user.avatar}`, `{user.createdat}`, `{user.createdtimestamp}`, `{user.bot}`
- **Member**: `{member.nickname}`, `{member.displayname}`, `{member.mention}`, `{member.joinedat}`, `{member.jointimestamp}`, `{member.color}`, `{member.highestrole}`, `{member.boosting}`
- **Guild**: `{guild}`, `{guild.name}`, `{server}`, `{guild.id}`, `{guild.icon}`, `{guild.banner}`, `{guild.splash}`, `{guild.description}`, `{guild.membercount}`, `{memberCount}`, `{guild.boostcount}`, `{guild.boosttier}`, `{guild.ownerid}`, `{guild.createdat}`, `{guild.createdtimestamp}`, `{guild.vanityurlcode}`, `{guild.verificationlevel}`
- **Time**: `{date}`, `{time}`
- **Invoke-specific** (from `invokeMessages.ts`): `{reason}`, `{case}`, `{case.number}`, `{duration}`, `{action}`, `{action.label}`, `{moderator}`, `{moderator.username}`, `{moderator.displayname}`

### Issues to Fix
1. **Guide is too technical** - Uses jargon like "parameters", "CV2", "embed" without explanation
2. **No variable reference table** - Users don't know what variables exist
3. **No beginner examples** - No step-by-step "hello world" style tutorials
4. **No visual examples** - Hard to understand what output looks like
5. **Invoke messages use different variables** - Not documented in main guide

## Plan

### 1. Update Variable System (Minimal)
The variables already match the desired format. Just ensure consistency:
- Add invoke-specific variables to main variables.ts so they're documented and available everywhere (they'll be empty when not in invoke context)
- Add `{user.globalname}` alias for `{user.displayname}`
- Add `{user.name}` alias for `{user.username}` (for clarity)
- Add `{member.name}` alias for `{member.nickname}`/`{member.displayname}`

Invoke variables to add:
- `{reason}` - Moderation reason
- `{case}` - Formatted case number (e.g., "#1234")
- `{case.number}` - Raw case number (e.g., "1234")
- `{duration}` - Duration string (e.g., "1 day")
- `{action}` - Action name (e.g., "ban")
- `{action.label}` - Capitalized action (e.g., "Ban")
- `{moderator}` - Moderator mention
- `{moderator.username}` - Moderator username
- `{moderator.displayname}` - Moderator display name

### 2. Rewrite Scripting Guide (`/home/zoom/Projects/samy/docs/scripting.md`)

#### New Structure:
1. **Quick Start** - "Hello World" in 30 seconds (copy-paste, see live preview)
2. **What is a Script?** - Simple explanation without jargon (analogy: fill-in-the-blank template)
3. **Variables Cheat Sheet** - Complete table with all variables, descriptions, example outputs, and context availability
4. **Embed Messages Tutorial** - Step-by-step with interactive previews at each step
5. **Components V2 (Modern Layouts) Tutorial** - Step-by-step with interactive previews
6. **Invoke Messages (Moderation DMs)** - Special variables for ban/jail/kick/mute/warn messages
7. **Welcome/Leave Messages** - Special variables for member join/leave events
8. **Common Patterns** - Copy-paste recipes (announcements, rules, profiles, etc.)
9. **Troubleshooting** - Common errors and fixes with examples

#### Interactive Preview Implementation:
In MDX, import the preview component:
```mdx
import { DiscordMessagePreview } from '@/components/discord-message-preview';
import { buildScriptMessage } from '@/libs/scripting';
```

Then use it next to code blocks:
```mdx
<div className="flex gap-4">
  <pre>...script...</pre>
  <DiscordMessagePreview preview={buildScriptMessage('{embed}$v{title: Hello}').message.body} />
</div>
```

For static examples, pre-compile the preview data to avoid client-side compilation.

#### Key Improvements:
- Use "fill-in-the-blank" style examples
- **Interactive script previews** - Live Discord message preview next to each example script using `<DiscordMessagePreview>` React component imported directly in MDX
- Show "Before" (script) and "After" (Discord preview) side by side using flex/grid layout
- Explain every term in plain English
- Add "Try it now" copy-paste blocks with copy button
- Group variables by category with icons
- Include invoke-specific variables section
- **Complete variable reference table** with all available variables, descriptions, and example outputs
- **Beginner tutorials** - Step-by-step "create your first embed" and "create your first CV2 message"

### 3. Add Variable Reference to Web Dashboard
- Add tooltip/popover in invoke messages editor showing available variables
- Link to full guide

## Files to Modify

1. `/home/zoom/Projects/samy-web/src/content/docs/scripting.mdx` - Complete rewrite with interactive preview components
2. `/home/zoom/Projects/samy/src/libs/scripting/variables.ts` - Minor additions (invoke variables, aliases)
3. `/home/zoom/Projects/samy-web/src/components/dashboard-invoke-messages.tsx` - Add variable reference helper
4. `/home/zoom/Projects/samy-web/src/components/discord-message-preview.tsx` - Reuse for docs previews (create a client-safe wrapper if needed)

## Validation
- Build passes
- Guide renders correctly on docs site
- Variable reference shows all available variables
- Non-technical user can create basic embed from guide alone
- **Interactive previews work** - Users can see live Discord rendering of example scripts
- **Copy buttons work** - Users can copy example scripts to clipboard