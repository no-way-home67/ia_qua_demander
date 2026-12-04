import { timingSafeEqual } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { wakeApi } from './api.js';
import { config } from './config.js';
import { createServer } from './server.js';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const expected = Buffer.from(`Bearer ${config.mcpToken}`);
  const received = Buffer.from(header);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

const limiter = rateLimit({ windowMs: 60_000, limit: config.rateLimitPerMinute });
// /health is public and each call hits the museum API, so it gets its own small budget.
const healthLimiter = rateLimit({ windowMs: 60_000, limit: 10 });

app.get('/', (_req, res) => {
  res.json({ name: 'musee-reussites-humanite', mcp: '/mcp' });
});

app.get('/health', healthLimiter, async (_req, res) => {
  const api = await wakeApi().catch(() => false);
  res.status(api ? 200 : 503).json({ mcp: 'ok', api: api ? 'ok' : 'unreachable' });
});

app.post('/mcp', limiter, authenticate, async (req, res) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => {
    transport.close();
    server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('MCP request failed', error);
    if (!res.headersSent) {
      res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null });
    }
  }
});

app.all('/mcp', (_req, res) => {
  res.status(405).json({ error: 'Method not allowed' });
});

app.listen(config.port, () => {
  console.log(`MCP server listening on port ${config.port}`);
  wakeApi().catch(() => {});
});
