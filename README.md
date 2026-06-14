# Glow For TypeScript — Discord Display Name Styles System

> Automatically discover & apply custom fonts, neon effects, and color gradients to your Discord bot's display name using **TypeScript**!

---

## 📋 Table of Contents

- [What is this?](#-what-is-this)
- [🚀 Features](#-features)
- [⚡ Quick Start](#-quick-start)
- [📚 Full Documentation](#-full-documentation)
- [🎨 Customizing Colors (Hex to Decimal)](#-customizing-colors-hex-to-decimal)
- [Multi-Language Support](#-multi-language-support)
- [⚠️ License & Usage](#️-license--usage)
- [🆘 Support](#-support)
- [👏 Credits](#-credits)

---

## 💡 What is this?

This is a **portable TypeScript background service** that automatically discovers and applies Discord Display Name Styles — custom fonts, neon effects, and color gradients — to your Discord bot.

> 🛡️ Non-blocking & safe: your bot will never crash if the Discord API rejects the styles.

**Created & maintained by** **[KyronixStudio](https://github.com/kyronixstudio)**

---

## 🚀 Features

| Feature | Description |
|---------|-------------|
| 🔍 **Auto-Discovery** | Automatically finds working API endpoints |
| ✅ **Verification** | Actually confirms the style was applied (doesn't just trust HTTP 200) |
| 🎨 **7 Presets** | Ready-to-use styles like Sinistre Neon White, Cherry Toon White, etc. |
| 🔄 **Rollout Mode** | Each run rotates to a different preset style |
| 📝 **Diagnostic Logging** | Detailed JSONL logs + Markdown reports |
| 🧵 **Non-Blocking** | Runs as isolated background task, never crashes your bot |

---

## ⚡ Quick Start

### Step 1: Clone the repository
```bash
git clone https://github.com/kyronixstudio/GlowForTypeScript
cd GlowForTypeScript
```

### Step 2: Install dependencies
```bash
npm install
```

### Step 3: Add your Discord bot token
Create a file named `.env` in the folder and put this inside:
```
DISCORD_TOKEN=your_bot_token_here
```
> Replace `your_bot_token_here` with your actual Discord bot token from the Discord Developer Portal.

### Step 4: Run the service
```bash
npx ts-node index.ts
```

> **That's it!** The service will automatically detect the API and apply a style to your bot's display name.

### Step 5: Use in your discord.js v14 bot

```typescript
import ProfileStyleService from './index';
import { Client, GatewayIntentBits } from 'discord.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.on('ready', async () => {
  console.log(`✅ Logged in as ${client.user?.tag}`);
  const report = await ProfileStyleService.initialize(client);
  console.log(`✅ Style applied: ${report.selectedStylePreset?.label}`);
});

client.login(process.env.DISCORD_TOKEN);
```

---

## 🎨 Customizing Colors (Hex to Decimal)

Colors in Discord use **decimal values**, not hex codes. Here's how to convert:

| Hex Code | Decimal Value | Color Name |
|----------|---------------|------------|
| `#FFFFFF` | `16777215` | White |
| `#FF69B4` | `16711935` | Hot Pink |
| `#16E` | `5865` | Discord Blue |
| `#7F00FF` | `8388736` | Purple |

### How to customize

```typescript
const report = await ProfileStyleService.initialize(client, {
  targetStyle: {
    font_id: 10,
    effect_id: 3,
    colors: [16777215]
  }
});
```

| Field | What it does | Values |
|-------|-------------|--------|
| `font_id` | Choose a font | `1` to `12` (see [fonts.md](./fonts.md)) |
| `effect_id` | Choose an effect | `1` to `6` (see [effects.md](./effects.md)) |
| `colors` | Choose colors | Decimal array (see [colors.md](./colors.md)) |

> **For full customization**, read all the documentation files listed below.

---

## 📚 Full Documentation

Read these docs to fully customize your bot:

| File | What it covers |
|------|----------------|
| [📘 ts.md](./ts.md) | Complete **TypeScript** API reference & all options |
| [🎨 colors.md](./colors.md) | All colors, how to convert hex to decimal, gradients |
| [🔤 fonts.md](./fonts.md) | All 12 fonts available |
| [✨ effects.md](./effects.md) | All 6 effects (Solid, Gradient, Neon, Toon, Pop, Glow) |
| [🔌 endpoints.md](./endpoints.md) | How the API discovery works |
| [🧪 experiments.md](./experiments.md) | Experimental features & API changes |
| [🔗 compatibility.md](./compatibility.md) | How to test all font/effect/color combinations |
| [📋 CHANGELOG.md](./CHANGELOG.md) | Version history |

---

## Multi-Language Support

This system is available in **multiple languages** — pick your preferred implementation:

| Language | Repository |
|----------|------------|
| 🔷 **TypeScript** (this repo) | [github.com/kyronixstudio/GlowForTypeScript](https://github.com/kyronixstudio/GlowForTypeScript) |
| 🟨 **JavaScript** (Node.js) | [github.com/kyronixstudio/GlowForNodejs](https://github.com/kyronixstudio/GlowForNodejs) |
| 🐍 **Python** | [github.com/kyronixstudio/GlowForPython](https://github.com/kyronixstudio/GlowForPython) |

All implementations share the same core logic — auto-discovery, verification, preset rotation, and diagnostic logging. Choose the language that fits your stack.

---

## ⚠️ License & Usage

This software is provided under a **Strict Proprietary License**.

> ❌ **You MAY NOT** run this code as your own source or claim it as your own work.
>
> ✅ **You MAY** use this code for reference or educational purposes.

See the [LICENSE](./LICENSE) file for full details.

---

## 🆘 Support

Need help? Want to contribute? Have questions about customization?

- 🏢 **Visit our GitHub:** [https://github.com/kyronixstudio](https://github.com/kyronixstudio)
- 💬 **Discord Server:** [https://discord.gg/DrETV7ujDJ](https://discord.gg/DrETV7ujDJ) — **Join for help!**
- 🐛 **Report bugs** — provide `.jsonl` log files (with tokens redacted)
- 🔧 **Open Pull Requests** on GitHub
- 📖 See [CONTRIBUTING.md](./CONTRIBUTING.md) for more info
- 📘 **TypeScript docs:** [ts.md](./ts.md)

---

## 👏 Credits

| Role | Name |
|------|------|
| Main Server | **[KyronixStudio](https://github.com/kyronixstudio)** |
| Main Developer | **6fck** |
| Co-Developer | **dray.me** |

---

Made with ❤️ by [KyronixStudio](https://github.com/kyronixstudio)