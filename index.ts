

/**
 * KyronixStudio
 * https://github.com/KyronixStudio
 *
 * Contributors: dray.me, 6fck
 * License: See LICENSE file
 */

import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import DiscordProfileAPI from './utils/api';

// ------------------------------
// Type Definitions
// ------------------------------
interface Style {
  font_id: number;
  effect_id: number;
  colors: number[];
}

interface StylePreset {
  key: string;
  label: string;
  style: Style | null;
}

interface EndpointCandidate {
  key: string;
  label: string;
  endpoint: string;
  endpointTemplate: string;
  guildId: string | null;
  guildScoped: boolean;
  payloadFormats: string[];
}

interface WorkingConfig {
  endpoint: string;
  endpointTemplate: string;
  endpointLabel: string;
  endpointKey: string;
  guildId: string | null;
  guildScoped: boolean;
  payloadFormat: string;
  style: Style | null;
  discoveredAt: string;
  appliedAt?: string;
  appliedGuildIds?: string[];
}

interface Report {
  title: string;
  generatedAt: string;
  endpointSupported: string;
  botTokenSupported: string;
  payloadFormat: string;
  acceptedFontIds: number[];
  acceptedEffectIds: number[];
  acceptedColors: string[];
  finalWorkingConfiguration: WorkingConfig | null;
  finalTargetConfiguration: Style | null;
  selectedStylePreset: StylePreset | null;
  availableStylePresets: any[];
  unsupportedFields: string[];
  endpoints: Record<string, Record<string, any>>;
  notes: string[];
}

interface ProfileStyleServiceOptions {
  logDir?: string;
  forceDiscovery?: boolean;
  runCompatibilityTests?: boolean;
  requestDelayMs?: number;
  maxRetries?: number;
  targetStyle?: Style | null;
  stylePreset?: string;
  styleMode?: string;
  guildId?: string;
}

// ------------------------------
// Constants
// ------------------------------
const FONTS: { label: string; id: number }[] = [
  { label: 'Bangers', id: 1 },
  { label: 'BioRhyme', id: 2 },
  { label: 'Cherry Bomb', id: 3 },
  { label: 'Chicle', id: 4 },
  { label: 'Compagnon', id: 5 },
  { label: 'Museo Moderno', id: 6 },
  { label: 'Neo-Castel', id: 7 },
  { label: 'Pixelify Sans', id: 8 },
  { label: 'Ribes', id: 9 },
  { label: 'Sinistre', id: 10 },
  { label: 'Default (GG Sans)', id: 11 },
  { label: 'Zilla Slab', id: 12 }
];

const EFFECTS: { label: string; id: number }[] = [
  { label: 'Solid', id: 1 },
  { label: 'Gradient', id: 2 },
  { label: 'Neon', id: 3 },
  { label: 'Toon', id: 4 },
  { label: 'Pop', id: 5 },
  { label: 'Glow', id: 6 }
];

const COLOR_TESTS: { label: string; colors: number[] }[] = [
  { label: 'White', colors: [16777215] },
  { label: 'Blue', colors: [5865] },
  { label: 'Pink', colors: [16711935] },
  { label: 'Purple', colors: [8388736] },
  { label: 'White to Blue Gradient', colors: [16777215, 5865] },
  { label: 'Pink to Purple Gradient', colors: [16711935, 8388736] }
];

const TARGET_STYLE: Style = Object.freeze({
  font_id: 10,
  effect_id: 3,
  colors: [16777215]
});

const DEFAULT_STYLE: Style = Object.freeze({
  font_id: 11, // Default (GG Sans)
  effect_id: 1, // Solid
  colors: [16777215] // White
});

const STYLE_PRESETS: StylePreset[] = [
  { key: 'sinistre-neon-white', label: 'Sinistre Neon White', style: { font_id: 10, effect_id: 3, colors: [16777215] } },
  { key: 'ribes-neon-pink', label: 'Ribes Neon Pink', style: { font_id: 9, effect_id: 3, colors: [16711935] } },
  { key: 'neo-castel-gradient-blue-white', label: 'Neo-Castel Blue/White Gradient', style: { font_id: 7, effect_id: 2, colors: [5865, 16777215] } },
  { key: 'pixelify-pop-purple', label: 'Pixelify Sans Pop Purple', style: { font_id: 8, effect_id: 5, colors: [8388736] } },
  { key: 'bangers-glow-pink-purple', label: 'Bangers Pink/Purple Glow', style: { font_id: 1, effect_id: 6, colors: [16711935, 8388736] } },
  { key: 'cherry-toon-white', label: 'Cherry Bomb Toon White', style: { font_id: 3, effect_id: 4, colors: [16777215] } },
  { key: 'zilla-solid-blue', label: 'Zilla Slab Solid Blue', style: { font_id: 12, effect_id: 1, colors: [5865] } }
];

const PAYLOAD_FORMATS: Record<string, (style: Style | null) => any> = Object.freeze({
  A: (style: Style | null) => ({ display_name_styles: null }),
  B: (style: Style | null) => ({
    display_name_font_id: null,
    display_name_effect_id: null,
    display_name_colors: null
  })
});

const SUPPORTED_ERROR_STATUSES: Set<number> = new Set([400, 401, 403, 404, 405, 409, 429, 500, 502, 503, 504]);
const DEFAULT_LOG_DIR = path.join(process.cwd(), 'logs', 'display-name-styles');
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const DEFAULT_REQUEST_DELAY = 500; // Faster but safe delay (0.5s) between requests

// ------------------------------
// ProfileStyleService Class
// ------------------------------
class ProfileStyleService {
  public static readonly FONTS = FONTS;
  public static readonly EFFECTS = EFFECTS;
  public static readonly COLOR_TESTS = COLOR_TESTS;
  public static readonly TARGET_STYLE = TARGET_STYLE;
  public static readonly STYLE_PRESETS = STYLE_PRESETS;

  client: any;
  options: ProfileStyleServiceOptions & { logDir: string; forceDiscovery: boolean; runCompatibilityTests: boolean; requestDelayMs: number; maxRetries: number; styleMode: string; targetStyle?: Style | null };
  report: Report;
  runId: string;
  logFile: string;
  reportFile: string;
  cacheFile: string;
  rotationFile: string;
  api!: DiscordProfileAPI; // Assert initialized later
  selectedStylePreset!: StylePreset; // Assert initialized later

  constructor(client: any, options: ProfileStyleServiceOptions = {}) {
    this.client = client;
    this.options = {
      logDir: options.logDir || process.env.DISCORD_PROFILE_STYLE_LOG_DIR || DEFAULT_LOG_DIR,
      forceDiscovery: options.forceDiscovery || process.env.DISCORD_PROFILE_STYLE_FORCE_DISCOVERY === 'true',
      runCompatibilityTests: options.runCompatibilityTests || process.env.DISCORD_PROFILE_STYLE_RUN_COMPATIBILITY === 'true',
      requestDelayMs: Number(process.env.DISCORD_PROFILE_STYLE_REQUEST_DELAY_MS ?? options.requestDelayMs ?? DEFAULT_REQUEST_DELAY),
      maxRetries: Number(process.env.DISCORD_PROFILE_STYLE_MAX_RETRIES || options.maxRetries || 2),
      targetStyle: options.targetStyle || undefined,
      stylePreset: options.stylePreset || process.env.DISCORD_PROFILE_STYLE_PRESET || undefined,
      styleMode: options.styleMode || process.env.DISCORD_PROFILE_STYLE_MODE || 'rotate',
      guildId: options.guildId || process.env.DISCORD_PROFILE_STYLE_GUILD_ID || undefined
    };

    this.report = this.createEmptyReport();
    this.runId = new Date().toISOString().replace(/[:.]/g, '-');
    this.logFile = path.join(this.options.logDir, `${this.runId}.jsonl`);
    this.reportFile = path.join(this.options.logDir, 'latest-report.md');
    this.cacheFile = path.join(this.options.logDir, 'working-config.json');
    this.rotationFile = path.join(this.options.logDir, 'preset-rotation.json');
  }

  static async initialize(client: any, options: ProfileStyleServiceOptions = {}) {
    const service = new ProfileStyleService(client, options);
    return service.run();
  }

  async run(): Promise<Report> {
    await this.ensureLogDirectory();

    try {
      // Always run, ignore DISCORD_PROFILE_STYLE_ENABLED for resetting

      const token = this.client?.token || process.env.DISCORD_TOKEN || this.client?.config?.token;
      if (!token) {
        await this.writeSummary('No Discord bot token available for Display Name Styles startup task.');
        return this.report;
      }

      this.api = new DiscordProfileAPI({
        token,
        maxRetries: this.options.maxRetries,
        logger: (entry) => this.logApiResponse(entry)
      });

      await this.resolveTargetStyle();

      this.report.botTokenSupported = 'UNKNOWN';
      this.report.selectedStylePreset = this.selectedStylePreset;
      this.report.availableStylePresets = STYLE_PRESETS.map(({ key, label, style }) => ({ key, label, style }));
      this.report.finalTargetConfiguration = this.options.targetStyle || null;

      const cached = await this.loadWorkingConfig();
      if (cached && !this.options.forceDiscovery) {
        await this.writeSummary('Using saved Display Name Styles configuration from a previous successful run.');
        const responses = await this.applyCachedConfiguration(cached);
        const applied = responses.some((response) => this.isStyleConfirmed(response, this.options.targetStyle!));
        if (applied) {
          await this.saveWorkingConfig(this.report.finalWorkingConfiguration || cached);
          await this.finalizeReport('Applied saved working configuration.');
          return this.report;
        }
        await this.writeSummary('Saved Display Name Styles configuration failed verification; running fresh discovery.');
      }

      const endpoints = await this.getCandidateEndpoints();
      await this.writeSummary(`Starting Display Name Styles discovery with ${endpoints.length} endpoint(s).`);

      const working = await this.detectWorkingConfiguration(endpoints);
      if (working) {
        await this.applyFinalStyle(working);
        await this.saveWorkingConfig(this.report.finalWorkingConfiguration || working);

        if (this.options.runCompatibilityTests) {
          await this.runCompatibilityMatrix(working);
          await this.applyFinalStyle(working);
        }
      } else {
        this.report.endpointSupported = 'NO';
        this.report.botTokenSupported = this.report.botTokenSupported === 'YES' ? 'YES' : 'NO';
      }

      await this.finalizeReport(working ? 'Display Name Styles startup task completed.' : 'No working Display Name Styles configuration was found.');
    } catch (err: any) {
      await this.logEvent('fatal-error', {
        message: err.message,
        stack: err.stack
      });
      await this.finalizeReport('Display Name Styles startup task failed safely; bot startup continued.');
    }

    return this.report;
  }

  private createEmptyReport(): Report {
    return {
      title: 'Display Name Styles Report',
      generatedAt: new Date().toISOString(),
      endpointSupported: 'UNKNOWN',
      botTokenSupported: 'UNKNOWN',
      payloadFormat: 'UNKNOWN',
      acceptedFontIds: [],
      acceptedEffectIds: [],
      acceptedColors: [],
      finalWorkingConfiguration: null,
      finalTargetConfiguration: null,
      selectedStylePreset: null,
      availableStylePresets: [],
      unsupportedFields: [],
      endpoints: {},
      notes: []
    };
  }

  private async resolveTargetStyle(): Promise<void> {
    // Fully reset by sending null to remove all styles
    this.options.targetStyle = null as any; // Use null to reset completely
    this.selectedStylePreset = { key: 'reset', label: 'Full Reset', style: null as any };
    await this.writeSummary('Fully resetting display name styles (removing all fonts, glows, colors).');
  }

  private readStyleConfig(): Style | null {
    try {
      const configPath = path.resolve(process.cwd(), 'style.json');
      if (fs.existsSync(configPath)) {
        const raw = fs.readFileSync(configPath, 'utf8');
        const cleaned = raw.split('\n').filter(line => !line.trim().startsWith('#')).join('\n');
        const style = JSON.parse(cleaned);
        if (this.validateStyle(style)) {
          return style;
        } else {
          this.report.notes.push('style.json was present but invalid style.');
        }
      }
    } catch (err: any) {
      this.report.notes.push(`style.json could not be parsed: ${err.message}`);
    }
    return null;
  }

  private parseEnvironmentStyle(): Style | null {
    if (process.env.DISCORD_PROFILE_STYLE_JSON) {
      try {
        const style = JSON.parse(process.env.DISCORD_PROFILE_STYLE_JSON);
        if (this.validateStyle(style)) return style;
        this.report.notes.push('DISCORD_PROFILE_STYLE_JSON was present but invalid.');
      } catch (err) {
        this.report.notes.push(`DISCORD_PROFILE_STYLE_JSON could not be parsed: ${(err as Error).message}`);
      }
    }

    const fontId = Number(process.env.DISCORD_PROFILE_STYLE_FONT_ID);
    const effectId = Number(process.env.DISCORD_PROFILE_STYLE_EFFECT_ID);
    const colors = this.parseColorList(process.env.DISCORD_PROFILE_STYLE_COLORS);
    const style = { font_id: fontId, effect_id: effectId, colors };

    return this.validateStyle(style) ? style : null;
  }

  private parseColorList(value?: string): number[] | null {
    if (!value) return null;
    return value.split(',')
      .map((color) => Number(color.trim()))
      .filter((color) => Number.isInteger(color));
  }

  private async selectPreset(): Promise<StylePreset> {
    const presetKey = (this.options.stylePreset || '').trim().toLowerCase();
    if (presetKey) {
      const preset = STYLE_PRESETS.find((entry) => entry.key === presetKey || entry.label.toLowerCase() === presetKey);
      if (preset) return preset;
      this.report.notes.push(`Unknown Display Name Style preset '${this.options.stylePreset}', falling back to rotation mode.`);
    }

    const mode = this.options.styleMode.toLowerCase();
    if (mode === 'random') {
      return STYLE_PRESETS[Math.floor(Math.random() * STYLE_PRESETS.length)];
    }

    if (mode === 'fixed') return STYLE_PRESETS[0];

    const state = await this.loadRotationState();
    const index = Number.isInteger(state?.nextIndex) ? (state.nextIndex as number) % STYLE_PRESETS.length : 1;
    const preset = STYLE_PRESETS[index];
    await this.saveRotationState({
      nextIndex: (index + 1) % STYLE_PRESETS.length,
      lastPresetKey: preset.key,
      updatedAt: new Date().toISOString()
    });
    return preset;
  }

  private async loadRotationState(): Promise<{ nextIndex?: number; lastPresetKey?: string; updatedAt?: string }> {
    try {
      return JSON.parse(await fs.promises.readFile(this.rotationFile, 'utf8'));
    } catch {
      return {};
    }
  }

  private async saveRotationState(state: { nextIndex: number; lastPresetKey: string; updatedAt: string }): Promise<void> {
    await fs.promises.writeFile(this.rotationFile, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  }

  private validateStyle(style: any): style is Style {
    return Boolean(style)
      && Number.isInteger(style.font_id)
      && Number.isInteger(style.effect_id)
      && Array.isArray(style.colors)
      && style.colors.length >= 1
      && style.colors.every((color: number) => Number.isInteger(color) && color >= 0 && color <= 0xffffff);
  }

  private async getCandidateEndpoints(): Promise<EndpointCandidate[]> {
    const guildIds = await this.getGuildIdsAsync();
    const guildId = this.options.guildId || guildIds[0] || null;
    const endpoints: EndpointCandidate[] = [];

    if (guildId) {
      endpoints.push({
        key: 'guild-members-me',
        label: 'PATCH /guilds/{guild_id}/members/@me',
        endpoint: `/guilds/${guildId}/members/@me`,
        endpointTemplate: '/guilds/{guild_id}/members/@me',
        guildId,
        guildScoped: true,
        payloadFormats: ['B', 'A']
      });
      endpoints.push({
        key: 'guild-profile-me',
        label: 'PATCH /guilds/{guild_id}/profile/@me',
        endpoint: `/guilds/${guildId}/profile/@me`,
        endpointTemplate: '/guilds/{guild_id}/profile/@me',
        guildId,
        guildScoped: true,
        payloadFormats: ['B', 'A']
      });
    } else {
      this.report.notes.push('No guild id was available, so guild-specific profile endpoints were skipped.');
    }

    endpoints.push({
      key: 'users-me',
      label: 'PATCH /users/@me',
      endpoint: '/users/@me',
      endpointTemplate: '/users/@me',
      guildId: null,
      guildScoped: false,
      payloadFormats: ['B', 'A']
    });

    return endpoints;
  }

  private getGuildIds(): string[] {
    const cache = this.client?.guilds?.cache;
    if (!cache) return [];
    if (typeof cache.map === 'function') return cache.map((guild: any) => guild.id).filter(Boolean);
    if (typeof cache.values === 'function') return Array.from(cache.values()).map((guild: any) => guild.id).filter(Boolean);
    return [];
  }

  private async getGuildIdsAsync(): Promise<string[]> {
    let ids = this.getGuildIds();
    if (ids.length === 0) {
      const response = await this.api.get('/users/@me/guilds');
      if (response.ok && Array.isArray(response.parsed)) {
        ids = response.parsed.map((g: any) => g.id).filter(Boolean);
      }
    }
    return ids;
  }

  private endpointForGuild(working: WorkingConfig, guildId?: string | null): string {
    if (!working.guildScoped || !guildId) return working.endpoint;
    return (working.endpointTemplate || working.endpoint).replace('{guild_id}', guildId);
  }

  private async detectWorkingConfiguration(endpoints: EndpointCandidate[]): Promise<WorkingConfig | null> {
    for (const endpoint of endpoints) {
      for (const payloadFormat of endpoint.payloadFormats || Object.keys(PAYLOAD_FORMATS)) {
        const payload = this.buildPayload(payloadFormat, this.options.targetStyle!);
        if (!this.validatePayload(payloadFormat, payload)) continue;

        const response = await this.testPayload({
          phase: 'endpoint-discovery',
          endpoint,
          payloadFormat,
          payload,
          style: this.options.targetStyle!,
          label: null
        });

        this.recordEndpointResult(endpoint, payloadFormat, response);
        if (this.isStyleConfirmed(response, this.options.targetStyle!)) {
          const working: WorkingConfig = {
            endpoint: endpoint.endpoint,
            endpointTemplate: endpoint.endpointTemplate,
            endpointLabel: endpoint.label,
            endpointKey: endpoint.key,
            guildId: endpoint.guildId,
            guildScoped: endpoint.guildScoped,
            payloadFormat,
            style: this.options.targetStyle!,
            discoveredAt: new Date().toISOString()
          };

          this.report.endpointSupported = 'YES';
          this.report.botTokenSupported = 'YES';
          this.report.payloadFormat = payloadFormat;
          this.report.finalWorkingConfiguration = working;
          return working;
        }

        if (response.ok) this.report.notes.push(`${endpoint.label} returned ${response.status}, but the response did not confirm Display Name Styles were applied.`);
        this.captureUnsupportedFields(response);
        await sleep(this.options.requestDelayMs);
      }
    }

    return null;
  }

  private async runCompatibilityMatrix(working: WorkingConfig): Promise<void> {
    await this.writeSummary('Running Display Name Styles compatibility matrix for known fonts, effects, and colors.');

    for (const font of FONTS) {
      const response = await this.testStyleVariant(working, 'font', font.label, {
        ...this.options.targetStyle!,
        font_id: font.id
      });
      if (response.ok) this.addUnique(this.report.acceptedFontIds, font.id);
      await sleep(this.options.requestDelayMs);
    }

    for (const effect of EFFECTS) {
      const response = await this.testStyleVariant(working, 'effect', effect.label, {
        ...this.options.targetStyle!,
        effect_id: effect.id
      });
      if (response.ok) this.addUnique(this.report.acceptedEffectIds, effect.id);
      await sleep(this.options.requestDelayMs);
    }

    for (const colorTest of COLOR_TESTS) {
      const response = await this.testStyleVariant(working, 'color', colorTest.label, {
        ...this.options.targetStyle!,
        effect_id: colorTest.colors.length > 1 ? 2 : this.options.targetStyle!.effect_id,
        colors: colorTest.colors
      });
      if (response.ok) this.addUnique(this.report.acceptedColors, colorTest.colors.join(','));
      await sleep(this.options.requestDelayMs);
    }
  }

  private async testStyleVariant(working: WorkingConfig, category: string, label: string, style: Style): Promise<any> {
    const payload = this.buildPayload(working.payloadFormat, style);
    return this.testPayload({
      phase: `compatibility-${category}`,
      endpoint: {
        key: working.endpointKey,
        label: working.endpointLabel,
        endpoint: working.endpoint,
        guildId: working.guildId
      },
      payloadFormat: working.payloadFormat,
      payload,
      style,
      label
    });
  }

  private async applyFinalStyle(working: WorkingConfig): Promise<any[]> {
    const presetLabel = this.selectedStylePreset?.label || 'Custom Display Name Style';
    await this.writeSummary(`Applying final target Display Name Style: ${presetLabel}.`);
    const responses = await this.applyStyleToConfiguredScope(working, this.options.targetStyle!, 'final-apply', presetLabel);
    const confirmed = responses.filter((response) => this.isStyleConfirmed(response, this.options.targetStyle!));

    if (confirmed.length > 0) {
      this.report.finalWorkingConfiguration = {
        ...working,
        style: this.options.targetStyle!,
        appliedAt: new Date().toISOString(),
        appliedGuildIds: working.guildScoped ? confirmed.map((response) => response.guildId).filter(Boolean) : []
      };
      await this.saveWorkingConfig(this.report.finalWorkingConfiguration);
    }

    return responses;
  }

  private async applyCachedConfiguration(cached: WorkingConfig): Promise<any[]> {
    const style = this.options.targetStyle!;
    const responses = await this.applyStyleToConfiguredScope(cached, style, 'cached-apply', 'Saved Working Configuration');

    if (responses.some((response) => this.isStyleConfirmed(response, style))) {
      this.report.endpointSupported = 'YES';
      this.report.botTokenSupported = 'YES';
      this.report.payloadFormat = cached.payloadFormat;
      this.report.finalWorkingConfiguration = {
        ...cached,
        style,
        appliedAt: new Date().toISOString()
      };
    } else {
      for (const response of responses) this.captureUnsupportedFields(response);
    }

    return responses;
  }

  private async getGuildsWithNames(): Promise<{ id: string; name: string }[]> {
    const response = await this.api.get('/users/@me/guilds');
    if (response.ok && Array.isArray(response.parsed)) {
      return response.parsed.map((g: any) => ({ id: g.id, name: g.name || `Unknown (${g.id})` }));
    }
    return [];
  }

  private async applyStyleToConfiguredScope(working: WorkingConfig, style: Style | null, phase: string, label: string): Promise<any[]> {
    const guilds = await this.getGuildsWithNames();
    const guildIds = working.guildScoped
      ? Array.from(new Set([working.guildId, ...guilds.map(g => g.id)].filter(Boolean)))
      : [null];
    const responses: any[] = [];
    
    console.log(`\n📊 Fetched ${guilds.length} total guilds!`);
    console.log(`📋 Guild list: ${guilds.map(g => `- ${g.name}`).join('\n')}\n`);
    let processed = 0;

    for (const guildId of guildIds) {
      processed++;
      const guild = guilds.find(g => g.id === guildId);
      const guildLabel = guild ? guild.name : "Global";
      console.log(`🔄 [${processed}/${guildIds.length}] Processing ${guildLabel}...`);
      
      const payload = this.buildPayload(working.payloadFormat, style);
      const endpoint = {
        key: working.endpointKey,
        label: working.endpointLabel,
        endpoint: this.endpointForGuild(working, guildId),
        guildId,
        guildScoped: working.guildScoped
      };

      const response = await this.testPayload({
        phase,
        endpoint,
        payloadFormat: working.payloadFormat,
        payload,
        style,
        label
      });
      response.guildId = guildId;
      responses.push(response);
      
      if (response.ok) {
        console.log(`✅ [${processed}/${guildIds.length}] ✨ Successfully reset ${guildLabel} — styles removed!`);
      } else {
        console.log(`❌ [${processed}/${guildIds.length}] Failed to reset ${guildLabel}: ${response.statusText || response.status}`);
      }
      
      await sleep(this.options.requestDelayMs);
    }

    console.log(`\n🎉 Done! Processed ${processed} guilds!`);
    return responses;
  }

  private isStyleConfirmed(response: any, expectedStyle: Style | null): boolean {
    if (!response?.ok) return false;
    // For reset, just confirm response is ok
    if (expectedStyle === null) return true;
    return response.verifiedStyle === true || this.responseContainsStyle(response, expectedStyle);
  }

  private responseContainsStyle(response: any, expectedStyle: Style): boolean {
    return this.objectContainsStyle(response?.parsed, expectedStyle);
  }

  private objectContainsStyle(value: any, expectedStyle: Style, seen = new Set()): boolean {
    if (!value || typeof value !== 'object') return false;
    if (seen.has(value)) return false;
    seen.add(value);

    if (this.styleMatches(value.display_name_styles, expectedStyle)) return true;
    if (this.styleMatches(value, expectedStyle)) return true;

    if (value.display_name_font_id === expectedStyle.font_id
      && value.display_name_effect_id === expectedStyle.effect_id
      && this.colorsMatch(value.display_name_colors, expectedStyle.colors)) {
      return true;
    }

    return Object.values(value).some((child) => this.objectContainsStyle(child, expectedStyle, seen));
  }

  private styleMatches(value: any, expectedStyle: Style): boolean {
    return Boolean(value)
      && value.font_id === expectedStyle.font_id
      && value.effect_id === expectedStyle.effect_id
      && this.colorsMatch(value.colors, expectedStyle.colors);
  }

  private colorsMatch(actual: any, expected: number[]): boolean {
    return Array.isArray(actual)
      && Array.isArray(expected)
      && actual.length === expected.length
      && actual.every((color: number, index: number) => color === expected[index]);
  }

  private async testPayload({ phase, endpoint, payloadFormat, payload, style, label }: {
    phase: string;
    endpoint: any;
    payloadFormat: string;
    payload: any;
    style: Style | null;
    label: string | null;
  }): Promise<any> {
    await this.logDisplayNameStyleTest({ phase, endpoint, payloadFormat, payload, style, label, status: 'STARTED' });
    const response = await this.api.patch(endpoint.endpoint, payload);

    if (style !== null && response.ok && !this.responseContainsStyle(response, style)) {
      response.verification = await this.verifyAppliedStyle(endpoint, style);
      response.verifiedStyle = response.verification.some((entry: any) => entry.confirmed);
    } else {
      response.verifiedStyle = style === null ? response.ok : this.responseContainsStyle(response, style);
    }

    await this.logDisplayNameStyleTest({
      phase,
      endpoint,
      payloadFormat,
      payload,
      style,
      label,
      status: response.status,
      response,
      result: this.isStyleConfirmed(response, style) ? 'SUCCESS_CONFIRMED' : (response.ok ? 'SUCCESS_UNCONFIRMED' : 'FAILURE')
    });

    if (!response.ok && SUPPORTED_ERROR_STATUSES.has(response.status)) {
      this.report.notes.push(`${endpoint.label} returned ${response.status} during ${phase}.`);
    }

    return response;
  }

  private async verifyAppliedStyle(endpoint: any, style: Style): Promise<any[]> {
    const userId = this.client?.user?.id;
    const checks: string[] = ['/users/@me'];
    if (userId) {
      const query = endpoint.guildId ? `?guild_id=${endpoint.guildId}` : '';
      checks.push(`/users/${userId}/profile${query}`);
    }

    const results: any[] = [];
    for (const checkEndpoint of checks) {
      const response = await this.api.get(checkEndpoint, { maxRetries: 1 });
      results.push({
        endpoint: checkEndpoint,
        status: response.status,
        confirmed: this.responseContainsStyle(response, style),
        response
      });
    }

    return results;
  }

  private buildPayload(format: string, style: Style | null): any {
    return PAYLOAD_FORMATS[format](style);
  }

  private validatePayload(format: string, payload: any): boolean {
    if (!PAYLOAD_FORMATS[format]) return false;
    // For reset, null is valid
    const isReset = (format === 'A' && payload.display_name_styles === null) ||
                    (format === 'B' && payload.display_name_font_id === null && payload.display_name_effect_id === null && payload.display_name_colors === null);
    if (isReset) return true;

    const style = format === 'A'
      ? payload.display_name_styles
      : {
          font_id: payload.display_name_font_id,
          effect_id: payload.display_name_effect_id,
          colors: payload.display_name_colors
        };

    const valid = this.validateStyle(style);

    if (!valid) this.report.notes.push(`Skipped invalid payload format ${format}.`);
    return valid;
  }

  private recordEndpointResult(endpoint: any, payloadFormat: string, response: any): void {
    if (!this.report.endpoints[endpoint.label]) this.report.endpoints[endpoint.label] = {};
    this.report.endpoints[endpoint.label][payloadFormat] = {
      status: response.status,
      supported: this.isStyleConfirmed(response, this.options.targetStyle!) ? 'YES' : (response.ok ? 'UNCONFIRMED' : 'NO'),
      rateLimited: response.rateLimited,
      errorCode: response.parsed?.code || null,
      message: response.parsed?.message || response.statusText || null
    };
  }

  private captureUnsupportedFields(response: any): void {
    const fields = this.extractErrorFields(response.parsed?.errors);
    for (const field of fields) this.addUnique(this.report.unsupportedFields, field);
  }

  private extractErrorFields(errors: any, prefix = ''): string[] {
    if (!errors || typeof errors !== 'object') return [];

    const fields: string[] = [];
    for (const [key, value] of Object.entries(errors)) {
      if (key === '_errors') continue;
      const next = prefix ? `${prefix}.${key}` : key;
      if ((value as any)?._errors) fields.push(next);
      fields.push(...this.extractErrorFields(value, next));
    }
    return fields;
  }

  private async ensureLogDirectory(): Promise<void> {
    await fs.promises.mkdir(this.options.logDir, { recursive: true });
  }

  private async logApiResponse(entry: any): Promise<void> {
    await this.logEvent('api-response', this.sanitizeLogEntry(entry));
  }

  private async logDisplayNameStyleTest(entry: any): Promise<void> {
    await this.logEvent('display-name-style-test', this.sanitizeLogEntry({
      separator: '━━━━━━━━━━━━━━━━━━',
      title: 'Display Name Style Test',
      ...entry
    }));
  }

  private async writeSummary(message: string): Promise<void> {
    this.report.notes.push(message);
    await this.logEvent('summary', { message });
    console.log(`[DisplayNameStyles] ${message} | Main: KyronixStudio | Contributors: dray.me, 6fck`);
  }

  private async logEvent(type: string, data: any): Promise<void> {
    const entry = {
      type,
      timestamp: new Date().toISOString(),
      data
    };
    await fs.promises.appendFile(this.logFile, `${JSON.stringify(entry)}\n`, 'utf8');
  }

  private sanitizeLogEntry(entry: any): any {
    if (!entry || typeof entry !== 'object') return entry;
    return JSON.parse(JSON.stringify(entry, (_key, value) => {
      if (typeof _key === 'string' && _key.toLowerCase().includes('authorization')) return '[REDACTED]';
      return value;
    }));
  }

  private async loadWorkingConfig(): Promise<WorkingConfig | null> {
    try {
      const raw = await fs.promises.readFile(this.cacheFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed?.endpoint && parsed?.payloadFormat && parsed?.style) return this.normalizeWorkingConfig(parsed);
    } catch {
      // Ignore errors
    }
    return null;
  }

  private async saveWorkingConfig(config: WorkingConfig): Promise<void> {
    await fs.promises.writeFile(this.cacheFile, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  }

  private normalizeWorkingConfig(config: any): WorkingConfig {
    const normalized = { ...config } as WorkingConfig;

    if (normalized.endpoint?.startsWith('/guilds/') && normalized.endpoint?.includes('/members/@me')) {
      normalized.guildScoped = true;
      normalized.endpointTemplate = normalized.endpointTemplate || '/guilds/{guild_id}/members/@me';
      normalized.endpointLabel = normalized.endpointLabel || 'PATCH /guilds/{guild_id}/members/@me';
      normalized.endpointKey = normalized.endpointKey || 'guild-members-me';
    }

    if (normalized.endpoint?.startsWith('/guilds/') && normalized.endpoint?.includes('/profile/@me')) {
      normalized.guildScoped = true;
      normalized.endpointTemplate = normalized.endpointTemplate || '/guilds/{guild_id}/profile/@me';
      normalized.endpointLabel = normalized.endpointLabel || 'PATCH /guilds/{guild_id}/profile/@me';
      normalized.endpointKey = normalized.endpointKey || 'guild-profile-me';
    }

    if (normalized.endpoint === '/users/@me') {
      normalized.guildScoped = false;
      normalized.endpointTemplate = normalized.endpointTemplate || '/users/@me';
      normalized.endpointLabel = normalized.endpointLabel || 'PATCH /users/@me';
      normalized.endpointKey = normalized.endpointKey || 'users-me';
    }

    return normalized;
  }

  private async finalizeReport(message: string): Promise<void> {
    this.report.generatedAt = new Date().toISOString();
    this.report.notes.push(message);
    await fs.promises.writeFile(this.reportFile, this.renderReport(), 'utf8');
    await this.logEvent('report', this.report);
    console.log(`[DisplayNameStyles] ${message} | Powered by KyronixStudio | Contributors: dray.me, 6fck`);
  }

  private renderReport(): string {
    return [
      '# Display Name Styles Report',
      '',
      '## Credits',
      '- **Main Server**: KyronixStudio',
      '- **Developer**: !! Ꭾ ᴀ ʀ ᴀ ᴅ ᴏ ꪎ ༒ 𓂃',
      '',
      `Generated At: ${this.report.generatedAt}`,
      '',
      `Endpoint Supported: ${this.report.endpointSupported}`,
      `Bot Token Supported: ${this.report.botTokenSupported}`,
      `Payload Format: ${this.report.payloadFormat}`,
      `Selected Preset: ${this.report.selectedStylePreset?.label || 'UNKNOWN'} (${this.report.selectedStylePreset?.key || 'UNKNOWN'})`,
      `Accepted Font IDs: ${this.report.acceptedFontIds.length ? this.report.acceptedFontIds.join(', ') : 'UNKNOWN'}`,
      `Accepted Effect IDs: ${this.report.acceptedEffectIds.length ? this.report.acceptedEffectIds.join(', ') : 'UNKNOWN'}`,
      `Accepted Colors: ${this.report.acceptedColors.length ? this.report.acceptedColors.join(' | ') : 'UNKNOWN'}`,
      `Unsupported Fields: ${this.report.unsupportedFields.length ? this.report.unsupportedFields.join(', ') : 'NONE DETECTED'}`,
      '',
      '## Final Working Configuration',
      '```json',
      JSON.stringify(this.report.finalWorkingConfiguration, null, 2),
      '```',
      '',
      '## Final Target Configuration',
      '```json',
      JSON.stringify({ display_name_styles: this.options.targetStyle }, null, 2),
      '```',
      '',
      '## Available Style Presets',
      '```json',
      JSON.stringify(this.report.availableStylePresets, null, 2),
      '```',
      '',
      '## Endpoint Results',
      '```json',
      JSON.stringify(this.report.endpoints, null, 2),
      '```',
      '',
      '## Notes',
      ...this.report.notes.map((note) => `- ${note}`),
      ''
    ].join('\n');
  }

  private addUnique<T>(target: T[], value: T): void {
    if (!target.includes(value)) target.push(value);
  }
}

// ====================================================================
// 🚀 Entry Point — Run directly with: npx ts-node index.ts
// ====================================================================
if (require.main === module) {
  (async () => {
    const botToken = process.env.DISCORD_TOKEN;
    if (!botToken) {
      console.log('\u274C DISCORD_TOKEN not found in .env file!');
      console.log('   Create a .env file with: DISCORD_TOKEN=your_bot_token_here');
      process.exit(1);
    }

    const client = { token: botToken };

    console.log('\n' + '━'.repeat(40));
    console.log('  \u2728 Glow Reset In Ts Starting...');
    console.log('  KyronixStudio | Developer: !! Ꭾ ᴀ ʀ ᴀ ᴅ ᴏ ꪎ ༒ 𓂃');
    console.log('━'.repeat(40) + '\n');

    const report = await ProfileStyleService.initialize(client, {
      forceDiscovery: !fs.existsSync(
        path.join(process.cwd(), 'logs', 'display-name-styles', 'working-config.json')
      )
    });

    console.log('\n--- FINAL REPORT ---');
    console.log(JSON.stringify(report, null, 2));
    console.log(`\n\u2705 Done! Style: ${report.selectedStylePreset?.label || 'Applied'}`);
  })().catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}

export default ProfileStyleService;
