'use strict';


/**
 * KyronixStudio
 * https://github.com/KyronixStudio
 *
 * Contributors: dray.me, 6fck
 * License: See LICENSE file
 */

import fetch from 'node-fetch';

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
  guildId?: string | null;
}

interface DiscordProfileAPIOptions {
  token: string;
  baseUrl?: string;
  logger?: (entry: APIResponse) => void;
  maxRetries?: number;
  retryBaseDelayMs?: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

class DiscordProfileAPI {
  token: string;
  baseUrl: string;
  logger: (entry: APIResponse) => void;
  maxRetries: number;
  retryBaseDelayMs: number;

  constructor({ token, baseUrl, logger, maxRetries, retryBaseDelayMs }: DiscordProfileAPIOptions) {
    this.token = token;
    this.baseUrl = baseUrl || 'https://discord.com/api/v10';
    this.logger = logger || (() => {});
    this.maxRetries = maxRetries ?? 3;
    this.retryBaseDelayMs = retryBaseDelayMs ?? 1000;
  }

  async patch(endpoint: string, body: any, options: { maxRetries?: number } = {}) {
    return this.request('PATCH', endpoint, body, options);
  }

  async get(endpoint: string, options: { maxRetries?: number } = {}) {
    return this.request('GET', endpoint, undefined, options);
  }

  private async request(method: string, endpoint: string, body: any, options: { maxRetries?: number } = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    let attempt = 0;
    const maxAttempts = (options.maxRetries ?? this.maxRetries) + 1;

    while (attempt < maxAttempts) {
      attempt++;
      const startTime = Date.now();
      let response: any;
      let raw: string;
      let parsed: any;
      let parseError: any;

      try {
        const headers: Record<string, string> = {
          'Authorization': `Bot ${this.token}`,
          'User-Agent': 'DiscordBot (https://discord.com, 1.0)'
        };

        if (method !== 'GET') {
          headers['Content-Type'] = 'application/json';
          headers['Accept'] = 'application/json';
        }

        const fetchOptions = {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined
        };

        response = await fetch(url, fetchOptions);
        raw = await response.text();

        try {
          parsed = JSON.parse(raw);
        } catch (err) {
          parseError = err;
        }
      } catch (err: any) {
        const duration = Date.now() - startTime;
        const result: APIResponse = {
          ok: false,
          status: 0,
          statusText: 'NETWORK_ERROR',
          method,
          endpoint,
          url,
          attempt,
          durationMs: duration,
          headers: {},
          retryAfterSeconds: null,
          rateLimited: false,
          raw: err.message,
          parsed: null,
          parseError: null,
          requestBody: body,
          error: {
            name: err.name,
            message: err.message,
            stack: err.stack
          }
        };
        this.logger(result);

        if (attempt < maxAttempts) {
          const delay = this.retryBaseDelayMs * (2 ** (attempt - 1));
          await sleep(delay);
          continue;
        }

        return result;
      }

      const duration = Date.now() - startTime;
      const headers = this.pickHeaders(response);
      const retryAfterSeconds = this.getRetryAfterSeconds(response, parsed);
      const rateLimited = response.status === 429;

      const result: APIResponse = {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        method,
        endpoint,
        url,
        attempt,
        durationMs: duration,
        headers,
        retryAfterSeconds,
        rateLimited,
        raw,
        parsed,
        parseError,
        requestBody: body,
        error: null
      };

      this.logger(result);

      if (rateLimited && attempt < maxAttempts) {
        const delay = retryAfterSeconds ? retryAfterSeconds * 1000 : this.retryBaseDelayMs * (2 ** (attempt - 1));
        await sleep(delay);
        continue;
      }

      const shouldRetry = [500, 502, 503, 504].includes(response.status) && attempt < maxAttempts;
      if (shouldRetry) {
        const delay = this.retryBaseDelayMs * (2 ** (attempt - 1));
        await sleep(delay);
        continue;
      }

      return result;
    }

    // Fallback in case loop ends unexpectedly
    return {
      ok: false,
      status: 0,
      statusText: 'MAX_RETRIES_EXCEEDED',
      method,
      endpoint,
      url,
      attempt: maxAttempts,
      durationMs: 0,
      headers: {},
      retryAfterSeconds: null,
      rateLimited: false,
      raw: '',
      parsed: null,
      parseError: null,
      requestBody: body,
      error: { name: 'Error', message: 'Max retries exceeded' }
    } as APIResponse;
  }

  private getRetryAfterSeconds(response: any, parsed: any): number | null {
    if (parsed?.retry_after) {
      return Number(parsed.retry_after);
    }
    const headerValue = response.headers.get('retry-after');
    if (headerValue) {
      return Number(headerValue);
    }
    return null;
  }

  private pickHeaders(response: any): Record<string, string> {
    const headers: Record<string, string> = {};
    const keys = ['content-type', 'date', 'x-ratelimit-bucket', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset', 'x-ratelimit-reset-after', 'retry-after', 'x-discord-trace-id'];
    for (const key of keys) {
      const value = response.headers.get(key);
      if (value) headers[key] = value;
    }
    return headers;
  }
}

export default DiscordProfileAPI;
