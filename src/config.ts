try {
  process.loadEnvFile();
} catch {}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = {
  apiUrl: required('API_URL'),
  siteUrl: required('SITE_URL'),
  mcpToken: required('MCP_TOKEN'),
  confirmSecret: required('CONFIRM_SECRET'),
  port: Number(process.env.PORT ?? 3002),
  rateLimitPerMinute: Number(process.env.RATE_LIMIT_PER_MINUTE ?? 60),
};
