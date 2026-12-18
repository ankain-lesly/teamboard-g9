import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { del } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { defineConfig, type Plugin } from 'vite';

const MAX_UPLOAD_BYTES = 52_428_800; // 50 MB
const ALLOWED_CONTENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/csv',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
];

function loadBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return process.env.BLOB_READ_WRITE_TOKEN;
  }
  const candidates = [
    path.resolve(import.meta.dirname, '.env.local'),
    path.resolve(import.meta.dirname, '.env'),
    path.resolve(import.meta.dirname, '../../.env.local'),
  ];
  for (const envFile of candidates) {
    if (fs.existsSync(envFile)) {
      const parsed = dotenv.parse(fs.readFileSync(envFile));
      if (parsed.BLOB_READ_WRITE_TOKEN) {
        process.env.BLOB_READ_WRITE_TOKEN = parsed.BLOB_READ_WRITE_TOKEN;
        return parsed.BLOB_READ_WRITE_TOKEN;
      }
    }
  }
  return undefined;
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function localVercelBlobDevPlugin(): Plugin {
  return {
    name: 'local-vercel-blob-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/blob/upload', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        const token = loadBlobToken();
        if (!token) {
          return sendJson(res, 503, {
            error: 'BLOB_READ_WRITE_TOKEN is not configured in .env.local.',
          });
        }
        try {
          const body = (await readJsonBody(req)) as HandleUploadBody;
          const origin = `http://${req.headers.host || 'localhost:3000'}`;
          const webRequest = new Request(`${origin}/api/blob/upload`, {
            method: 'POST',
            headers: req.headers as HeadersInit,
            body: JSON.stringify(body),
          });
          const jsonResponse = await handleUpload({
            body,
            request: webRequest,
            token,
            onBeforeGenerateToken: async (pathname, clientPayload) => {
              if (!pathname.startsWith('teamboard-documents/')) {
                throw new Error('Invalid upload path.');
              }
              return {
                allowedContentTypes: ALLOWED_CONTENT_TYPES,
                maximumSizeInBytes: MAX_UPLOAD_BYTES,
                addRandomSuffix: true,
                tokenPayload: clientPayload ?? undefined,
              };
            },
            onUploadCompleted: async () => {},
          });
          return sendJson(res, 200, jsonResponse);
        } catch (err) {
          return sendJson(res, 400, {
            error: err instanceof Error ? err.message : 'Blob upload failed.',
          });
        }
      });

      server.middlewares.use('/api/blob/delete', async (req, res, next) => {
        if (req.method !== 'DELETE') return next();
        const token = loadBlobToken();
        if (!token) {
          return sendJson(res, 503, {
            error: 'BLOB_READ_WRITE_TOKEN is not configured in .env.local.',
          });
        }
        try {
          const body = (await readJsonBody(req)) as { url?: string };
          if (!body.url || !body.url.includes('.blob.vercel-storage.com/')) {
            return sendJson(res, 400, {
              error: 'A valid Vercel Blob URL is required.',
            });
          }
          await del(body.url, { token });
          return sendJson(res, 200, { deleted: true });
        } catch (err) {
          return sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Blob delete failed.',
          });
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      localVercelBlobDevPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor',
                test: /node_modules[\\/]/,
                minSize: 0,
                maxSize: 350_000,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api/v1': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
  };
});
