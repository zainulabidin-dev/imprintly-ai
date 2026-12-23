import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 4000,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || '',
  aiProvider: (process.env.AI_PROVIDER || 'local').toLowerCase(),
  // Reserved for a future real AI provider; the shipped local template
  // assistant does not read or need this key.
  aiApiKey: process.env.AI_API_KEY || '',
};

// On Vercel the client is served from the same deployment; allow its
// production and preview origins for API calls.
for (const host of [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]) {
  if (host) config.clientOrigins.push(`https://${host}`);
}
