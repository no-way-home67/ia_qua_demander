try {
  process.loadEnvFile();
} catch {}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

const EXAMPLE_VALUES = new Set(['change-me', 'change-me-too']);

function secret(name: string): string {
  const value = required(name);
  if (EXAMPLE_VALUES.has(value)) throw new Error(`${name} still has its .env.example value: set a long random secret`);
  if (value.length < 16) console.warn(`${name} is shorter than 16 characters: use a long random value`);
  return value;
}

// `Number(x ?? d)` turns '' into 0 and 'abc' into NaN (a NaN quota disables the limit), so parse strictly.
function positiveNumber(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number, got "${raw}"`);
  return value;
}

function baseUrl(name: string): string {
  return required(name).replace(/\/+$/, '');
}

export const config = {
  apiUrl: baseUrl('API_URL'),
  siteUrl: baseUrl('SITE_URL'),
  mcpToken: secret('MCP_TOKEN'),
  confirmSecret: secret('CONFIRM_SECRET'),
  port: positiveNumber('PORT', 3002),
  rateLimitPerMinute: positiveNumber('RATE_LIMIT_PER_MINUTE', 60),
  proposalsPerHour: positiveNumber('PROPOSALS_PER_HOUR', 20),
  cacheTtlSeconds: positiveNumber('CACHE_TTL_SECONDS', 300),
};
