import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function localApi(): Plugin {
  return {
    name: 'growth-hub-local-api',
    apply: 'serve',
    configureServer(server) {
      const local = loadEnv(server.config.mode, server.config.root, '');
      for (const [key, value] of Object.entries(local)) {
        if (/^(SUPABASE_|HUB_SERVER_KEY$|APP_URL$|ADMIN_|UNOROUTER_|PAYFAST_)/.test(key) && process.env[key] === undefined) {
          process.env[key] = value;
        }
      }
      server.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith('/api/')) return next();
        try {
          const chunks: Buffer[] = [];
          let length = 0;
          for await (const chunk of request) {
            const part = Buffer.from(chunk);
            length += part.length;
            if (length > 100_000) { response.writeHead(413).end(); return; }
            chunks.push(part);
          }
          const headers = new Headers();
          for (const [key, value] of Object.entries(request.headers)) {
            if (typeof value === 'string') headers.set(key, value);
            else if (Array.isArray(value)) headers.set(key, value.join(','));
          }
          const { handle } = await server.ssrLoadModule('/api/[action].ts');
          const result: Response = await handle(new Request(new URL(request.url, 'http://localhost'), {
            method: request.method, headers, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
          }));
          result.headers.forEach((value, name) => response.setHeader(name, value));
          response.writeHead(result.status).end(Buffer.from(await result.arrayBuffer()));
        } catch (error) {
          server.config.logger.error(error instanceof Error ? error.message : 'Local API failed');
          response.writeHead(500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'The local API failed.' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { hmr: process.env.DISABLE_HMR !== 'true' },
});
