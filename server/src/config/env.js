import 'dotenv/config';

const aiApiKey = (process.env.AI_API_KEY || '').trim();

export const config = {
  port: Number(process.env.PORT) || 4000,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || '',
  aiProvider: (process.env.AI_PROVIDER || (aiApiKey ? 'gemini' : 'local')).toLowerCase(),
  aiApiKey,
  aiModel: (process.env.AI_MODEL || 'gemini-3.8-flash').trim(),
  aiTimeoutMs: Math.min(60000, Math.max(5000, Number(process.env.AI_TIMEOUT_MS) || 30000)),
};

// On Vercel the client is served from the same deployment; allow its
// production and preview origins for API calls.
for (const host of [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]) {
  if (host) config.clientOrigins.push(`https://${host}`);
}
