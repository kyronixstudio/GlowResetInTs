# TypeScript Implementation Guide

> Automatic display name customization for Discord bots using **TypeScript**

---

## 📋 Table of Contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [How to Add to Your Bot](#how-to-add-to-your-bot)
- [Configuration Options](#configuration-options)
- [Style Configuration](#style-configuration)
- [Style Presets](#style-presets)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Architecture & Pipeline](#architecture--pipeline)
- [Logging & Reports](#logging--reports)
- [Troubleshooting](#troubleshooting)
- [Credits](#credits)

---

## Requirements

| Requirement | Version | Notes |
|-------------|---------|-------|
| **Node.js** | 18+ | 20+ recommended |
| **npm** | 9+ | Included with Node.js |
| **discord.js** | 14.x (optional) | Only needed if integrating with a discord.js bot |
| **TypeScript** | 5+ | Installed as dev dependency |

---

## Installation

### Method 1: Clone the Project

```bash
# Clone the repository
git clone https://github.com/kyronixstudio/GlowForTypeScript
cd GlowForTypeScript

# Install dependencies
npm install

# Configure your bot token
echo "DISCORD_TOKEN=your_bot_token_here" > .env
# Edit .env with your Discord bot token
```

### Method 2: Add to Existing TypeScript Project

```bash
# Copy the TypeScript files into your project
cp index.ts /path/to/your/project/src/
cp -r utils/ /path/to/your/project/src/

# Install dependencies
npm install dotenv node-fetch
npm install --save-dev @types/node @types/node-fetch typescript
```

---

## Quick Start

### Step 1: Add your Discord bot token

Create a file named `.env` in the folder:

```
DISCORD_TOKEN=your_bot_token_here
```

> Replace `your_bot_token_here` with your actual Discord bot token from the Discord Developer Portal.

### Step 2: Run the service

```bash
npx ts-node index.ts
```

> **That's it!** The service will automatically detect the API and apply a style to your bot's display name.

---

## How to Add to Your Bot

### 🟢 Basic — Discord.js v14

```typescript
import ProfileStyleService from './index';
import { Client, GatewayIntentBits } from 'discord.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.on('ready', async () => {
  console.log(`✅ Logged in as ${client.user?.tag}`);

  // Just call initialize — that's it!
  const report = await ProfileStyleService.initialize(client);
  console.log(`✅ Style applied: ${report.selectedStylePreset?.label}`);
});

client.login(process.env.DISCORD_TOKEN);
```

### 🟡 Custom Style — Full Control

```typescript
import ProfileStyleService from './index';
import { Client, GatewayIntentBits } from 'discord.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.on('ready', async () => {
  const report = await ProfileStyleService.initialize(client, {
    targetStyle: {
      font_id: 10,        // Sinistre font
      effect_id: 3,       // Neon effect
      colors: [16777215]  // White color
    },
    stylePreset: 'sinistre-neon-white',
    styleMode: 'rotate',     // 'rotate' | 'random' | 'fixed'
    guildId: '123456789012345678',
    forceDiscovery: true,
    requestDelayMs: 2000
  });

  // Check results
  if (report.endpointSupported === 'YES') {
    console.log(`✅ Endpoint: ${report.finalWorkingConfiguration?.endpoint}`);
    console.log(`✅ Payload format: ${report.payloadFormat}`);
  }
});

client.login(process.env.DISCORD_TOKEN);
```

### 🔴 Advanced — Multi-Guild Styles

```typescript
import ProfileStyleService from './index';
import { Client, GatewayIntentBits } from 'discord.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.on('ready', async () => {
  // Guild 1: Sinistre Neon White
  await ProfileStyleService.initialize(client, {
    targetStyle: { font_id: 10, effect_id: 3, colors: [16777215] },
    guildId: '111111111111111111'
  });

  // Guild 2: Cherry Toon White
  await ProfileStyleService.initialize(client, {
    targetStyle: { font_id: 3, effect_id: 4, colors: [16777215] },
    guildId: '222222222222222222'
  });

  // Guild 3: Pixelify Pop Purple
  await ProfileStyleService.initialize(client, {
    targetStyle: { font_id: 8, effect_id: 5, colors: [8388736] },
    guildId: '333333333333333333'
  });

  console.log('✅ Applied unique styles to 3 different guilds!');
});

client.login(process.env.DISCORD_TOKEN);
```

### 🟣 Expert — Compatibility Matrix

```typescript
import ProfileStyleService from './index';
import { Client, GatewayIntentBits } from 'discord.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.on('ready', async () => {
  const report = await ProfileStyleService.initialize(client, {
    runCompatibilityTests: true,  // Test ALL font/effect/color combinations
    forceDiscovery: true,          // Fresh discovery
    requestDelayMs: 3000           // Be nice to Discord API
  });

  // Check the full compatibility report
  console.log(`✅ Working fonts: ${report.acceptedFontIds.join(', ')}`);
  console.log(`✅ Working effects: ${report.acceptedEffectIds.join(', ')}`);
  console.log(`✅ Working colors: ${report.acceptedColors.join(' | ')}`);
});

client.login(process.env.DISCORD_TOKEN);
```

### 🟠 Master — Full Programmatic Control

```typescript
import ProfileStyleService from './index';
import { Client, GatewayIntentBits } from 'discord.js';
import * as fs from 'fs';

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.on('ready', async () => {
  const report = await ProfileStyleService.initialize(client, {
    targetStyle: { font_id: 10, effect_id: 3, colors: [16777215] },
    stylePreset: 'sinistre-neon-white',
    styleMode: 'rotate',
    guildId: '123456789012345678',
    forceDiscovery: true,
    runCompatibilityTests: true,
    logDir: 'logs/my-custom-logs',
    requestDelayMs: 2000,
    maxRetries: 3
  });

  // Save the full report
  fs.writeFileSync('my-full-report.json', JSON.stringify(report, null, 2));

  // Access every piece of data
  console.log(`📊 Endpoint: ${report.endpointSupported}`);
  console.log(`📊 Payload format: ${report.payloadFormat}`);
  console.log(`📊 Working config:`, report.finalWorkingConfiguration);
  console.log(`📊 Selected preset: ${report.selectedStylePreset?.label}`);

  // Check notes for any issues
  for (const note of report.notes) {
    console.log(`📝 ${note}`);
  }
});

client.login(process.env.DISCORD_TOKEN);
```

---

## Configuration Options

The `ProfileStyleService` accepts the following options:

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `targetStyle` | `Style` | `undefined` | Direct style object `{ font_id, effect_id, colors }` |
| `stylePreset` | `string` | `undefined` | Preset key name (e.g. `"sinistre-neon-white"`) |
| `styleMode` | `string` | `"rotate"` | `"rotate"` — cycles through presets, `"random"` — picks randomly, `"fixed"` — uses first preset |
| `guildId` | `string` | `undefined` | Apply style only to specific guild |
| `forceDiscovery` | `boolean` | `false` | Ignore cached config & re-discover endpoints |
| `runCompatibilityTests` | `boolean` | `false` | Run full font/effect/color compatibility matrix |
| `logDir` | `string` | `"logs/display-name-styles/"` | Directory for logs & reports |
| `requestDelayMs` | `number` | `1500` | Delay between API requests (ms) |
| `maxRetries` | `number` | `2` | Max retries per API request |

```typescript
interface ProfileStyleServiceOptions {
  logDir?: string;
  forceDiscovery?: boolean;
  runCompatibilityTests?: boolean;
  requestDelayMs?: number;
  maxRetries?: number;
  targetStyle?: Style;
  stylePreset?: string;
  styleMode?: string;
  guildId?: string;
}
```

---

## Style Configuration

You can configure styles in **3 ways** (priority order):

### 1️⃣ Direct Options (Highest Priority)
```typescript
await ProfileStyleService.initialize(client, {
  targetStyle: {
    font_id: 10,
    effect_id: 3,
    colors: [16777215]
  }
});
```

### 2️⃣ Environment Variables
```bash
# In your .env file
DISCORD_PROFILE_STYLE_JSON='{"font_id":10,"effect_id":3,"colors":[16777215]}'

# OR individual variables:
DISCORD_PROFILE_STYLE_FONT_ID=10
DISCORD_PROFILE_STYLE_EFFECT_ID=3
DISCORD_PROFILE_STYLE_COLORS=16777215
```

### 3️⃣ `style.json` File
Create a `style.json` in the project root:
```json
{
  "font_id": 10,
  "effect_id": 3,
  "colors": [16777215]
}
```

> Comments (lines starting with `#`) are supported in `style.json`

```json
# This is a comment
{
  "font_id": 10,  # Sinistre font — dark gothic style
  "effect_id": 3,  # Neon effect — glowing text
  "colors": [16777215]  # White — bright and clean
}
```

---

## Style Presets

Built-in presets available for quick setup:

| Key | Label | Font | Effect | Colors |
|-----|-------|------|--------|--------|
| `sinistre-neon-white` | Sinistre Neon White | Sinistre (10) | Neon (3) | White `[16777215]` |
| `ribes-neon-pink` | Ribes Neon Pink | Ribes (9) | Neon (3) | Pink `[16711935]` |
| `neo-castel-gradient-blue-white` | Neo-Castel Blue/White Gradient | Neo-Castel (7) | Gradient (2) | Blue → White `[5865, 16777215]` |
| `pixelify-pop-purple` | Pixelify Sans Pop Purple | Pixelify Sans (8) | Pop (5) | Purple `[8388736]` |
| `bangers-glow-pink-purple` | Bangers Pink/Purple Glow | Bangers (1) | Glow (6) | Pink → Purple `[16711935, 8388736]` |
| `cherry-toon-white` | Cherry Bomb Toon White | Cherry Bomb (3) | Toon (4) | White `[16777215]` |
| `zilla-solid-blue` | Zilla Slab Solid Blue | Zilla Slab (12) | Solid (1) | Blue `[5865]` |

### Preset Modes

| Mode | Behavior |
|------|----------|
| **`rotate`** (default) | Cycles through presets on each restart (persisted in `preset-rotation.json`) |
| **`random`** | Picks a random preset on each restart |
| **`fixed`** | Always uses the first preset (`sinistre-neon-white`) |

```typescript
// Use a specific preset
await ProfileStyleService.initialize(client, {
  stylePreset: 'cherry-toon-white',
  styleMode: 'fixed'
});
```

---

## Environment Variables

| Variable | Type | Default | Description |
|----------|------|---------|-------------|
| `DISCORD_TOKEN` | `string` | — | Your Discord bot token |
| `DISCORD_PROFILE_STYLE_ENABLED` | `boolean` | `true` | Set to `false` to disable |
| `DISCORD_PROFILE_STYLE_PRESET` | `string` | — | Preset key to use |
| `DISCORD_PROFILE_STYLE_MODE` | `string` | `'rotate'` | `'rotate'`, `'random'`, or `'fixed'` |
| `DISCORD_PROFILE_STYLE_GUILD_ID` | `string` | — | Apply to specific guild only |
| `DISCORD_PROFILE_STYLE_JSON` | `json` | — | Inline style JSON |
| `DISCORD_PROFILE_STYLE_FONT_ID` | `number` | — | Font ID override |
| `DISCORD_PROFILE_STYLE_EFFECT_ID` | `number` | — | Effect ID override |
| `DISCORD_PROFILE_STYLE_COLORS` | `string` | — | Comma-separated color values |
| `DISCORD_PROFILE_STYLE_FORCE_DISCOVERY` | `boolean` | `false` | Force re-discovery of endpoints |
| `DISCORD_PROFILE_STYLE_RUN_COMPATIBILITY` | `boolean` | `false` | Run compatibility matrix |
| `DISCORD_PROFILE_STYLE_REQUEST_DELAY_MS` | `number` | `1500` | Delay between requests (ms) |
| `DISCORD_PROFILE_STYLE_MAX_RETRIES` | `number` | `2` | Max retries per request |
| `DISCORD_PROFILE_STYLE_LOG_DIR` | `string` | `'logs/display-name-styles/'` | Log directory |

---

## API Reference

### ProfileStyleService

The main class for managing Discord Display Name styles.

#### Type Definitions

```typescript
interface Style {
  font_id: number;
  effect_id: number;
  colors: number[];
}

interface StylePreset {
  key: string;
  label: string;
  style: Style;
}

interface ProfileStyleServiceOptions {
  logDir?: string;
  forceDiscovery?: boolean;
  runCompatibilityTests?: boolean;
  requestDelayMs?: number;
  maxRetries?: number;
  targetStyle?: Style;
  stylePreset?: string;
  styleMode?: string;
  guildId?: string;
}

interface Report {
  title: string;
  generatedAt: string;
  endpointSupported: string;   // 'YES' | 'NO' | 'UNKNOWN'
  botTokenSupported: string;   // 'YES' | 'NO' | 'UNKNOWN'
  payloadFormat: string;       // 'A' | 'B' | 'UNKNOWN'
  acceptedFontIds: number[];
  acceptedEffectIds: number[];
  acceptedColors: string[];
  finalWorkingConfiguration: WorkingConfig | null;
  finalTargetConfiguration: Style | null;
  selectedStylePreset: StylePreset | null;
  availableStylePresets: StylePreset[];
  unsupportedFields: string[];
  endpoints: Record<string, Record<string, any>>;
  notes: string[];
}
```

#### Static Properties & Methods

| Method | Return Type | Description |
|--------|-------------|-------------|
| `ProfileStyleService.initialize(client, options?)` | `Promise<Report>` | Creates instance & starts style service |
| `ProfileStyleService.FONTS` | `{label:string,id:number}[]` | Array of all supported font objects |
| `ProfileStyleService.EFFECTS` | `{label:string,id:number}[]` | Array of all supported effect objects |
| `ProfileStyleService.COLOR_TESTS` | `{label:string,colors:number[]}[]` | Array of color test configurations |
| `ProfileStyleService.TARGET_STYLE` | `Style` | Default target style |
| `ProfileStyleService.STYLE_PRESETS` | `StylePreset[]` | Array of all style presets |

#### Instance Methods

| Method | Return Type | Description |
|--------|-------------|-------------|
| `service.run()` | `Promise<Report>` | Executes the full discovery & apply pipeline |
| `service.resolveTargetStyle()` | `Promise<void>` | Determines which style to apply |
| `service.readStyleConfig()` | `Style | null` | Reads style from `style.json` file |
| `service.getCandidateEndpoints()` | `Promise<EndpointCandidate[]>` | Gets list of API endpoints to test |
| `service.detectWorkingConfiguration()` | `Promise<WorkingConfig | null>` | Tests endpoints to find working config |
| `service.applyFinalStyle()` | `Promise<any[]>` | Applies the final confirmed style |
| `service.runCompatibilityMatrix()` | `Promise<void>` | Tests all font/effect/color combos |

### DiscordProfileAPI (Internal)

Located in `utils/api.ts` — handles raw HTTP requests to Discord's API.

| Method | Return Type | Description |
|--------|-------------|-------------|
| `api.get(endpoint, options?)` | `Promise<APIResponse>` | Sends GET request |
| `api.patch(endpoint, body, options?)` | `Promise<APIResponse>` | Sends PATCH request |

```typescript
interface APIResponse {
  ok: boolean;
  status: number;
  statusText: string;
  method: string;
  endpoint: string;
  url: string;
  attempt: number;
  durationMs: number;
  headers: Record<string, string>;
  retryAfterSeconds: number | null;
  rateLimited: boolean;
  raw: string;
  parsed: any;
  parseError: any;
  requestBody: any;
  error: { name: string; message: string; stack?: string } | null;
  verification?: any;
  verifiedStyle?: boolean;
}
```

---

## Architecture & Pipeline

The system follows a multi-stage pipeline:

```
    ┌──────────────────────────────────────────────┐
    │              ProfileStyleService              │
    │             .initialize(client)               │
    └──────────────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────┐
    │          1. Resolve Target Style              │
    │   (options → env vars → style.json → rotate)  │
    └──────────────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────┐
    │        2. Load Cached Configuration           │
    │   (working-config.json — skip if exists)      │
    └──────────────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────┐
    │       3. Discover Candidate Endpoints         │
    │  (/users/@me, /guilds/{id}/members/@me, ...)  │
    └──────────────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────┐
    │       4. Detect Working Configuration         │
    │  (test each endpoint × payload format)       │
    └──────────────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────┐
    │          5. Apply & Verify Style              │
    │   (PATCH → verify → cache config)            │
    └──────────────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────┐
    │   6. (Optional) Compatibility Matrix          │
    │  (test all fonts, effects, colors)           │
    └──────────────────────────────────────────────┘
                           │
                           ▼
    ┌──────────────────────────────────────────────┐
    │             7. Generate Report                │
    │   (JSONL logs + markdown report)             │
    └──────────────────────────────────────────────┘
```

---

## Logging & Reports

The system automatically generates detailed logs:

### Log Files
```
logs/display-name-styles/
├── YYYY-MM-DD_HH-MM-SS.jsonl     # Raw API request/response traces
├── latest-report.md               # Human-readable summary report
├── working-config.json            # Cached working configuration
└── preset-rotation.json           # Current preset rotation state
```

### JSONL Log Format
Each line contains a JSON object with:
- `type` — Log type (`api-response`, `display-name-style-test`, `summary`, etc.)
- `timestamp` — ISO timestamp
- `data` — Detailed log data (tokens are auto-redacted)

---

## Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| "No working configuration found" | API endpoint changed | Set `DISCORD_PROFILE_STYLE_FORCE_DISCOVERY=true` |
| "Rate limited" | Too many requests | Increase `requestDelayMs` (e.g., `3000`) |
| "200 OK but style not applied" | Silent rejection | Check `.jsonl` logs for verification phase |
| "401 Unauthorized" | Invalid bot token | Verify `DISCORD_TOKEN` in `.env` |
| "Compatibility matrix too slow" | Rate limit delays | Only run in development, disable in production |

### Debugging

```bash
# Force re-discovery of all endpoints
DISCORD_PROFILE_STYLE_FORCE_DISCOVERY=true npx ts-node index.ts

# Run compatibility matrix
DISCORD_PROFILE_STYLE_RUN_COMPATIBILITY=true npx ts-node index.ts

# Check latest report
type logs\display-name-styles\latest-report.md
```

---

## Credits

| Role | Name |
|------|------|
| Main Server | **[KyronixStudio](https://github.com/kyronixstudio)** |
| Main Developer | **6fck** |
| Co-Developer | **dray.me** |

---

## Related Documentation

| File | Description |
|------|-------------|
| [colors.md](./colors.md) | All supported colors |
| [fonts.md](./fonts.md) | All supported fonts |
| [effects.md](./effects.md) | All visual effects |
| [endpoints.md](./endpoints.md) | API endpoints |
| [experiments.md](./experiments.md) | Experimental features |
| [compatibility.md](./compatibility.md) | Compatibility testing |

---

Made with ❤️ by [KyronixStudio](https://github.com/kyronixstudio)