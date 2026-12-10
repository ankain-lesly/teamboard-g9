import { del } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { Hono } from 'hono';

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

const app = new Hono();

app.post('/api/blob/upload', async (c) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return c.json(
      { error: 'BLOB_READ_WRITE_TOKEN is not configured on the server.' },
      503
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await c.req.json()) as HandleUploadBody;
  } catch {
    return c.json({ error: 'Invalid JSON request body.' }, 400);
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request: c.req.raw,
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
      onUploadCompleted: async ({ blob }) => {
        console.info('Vercel Blob upload completed:', blob.pathname);
      },
    });

    return c.json(jsonResponse);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to process blob upload.';
    return c.json({ error: message }, 400);
  }
});

app.delete('/api/blob/delete', async (c) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return c.json(
      { error: 'BLOB_READ_WRITE_TOKEN is not configured on the server.' },
      503
    );
  }

  let url: string | undefined;
  try {
    const body = (await c.req.json()) as { url?: string };
    url = body.url;
  } catch {
    return c.json({ error: 'Invalid JSON request body.' }, 400);
  }

  if (!url || !url.includes('.blob.vercel-storage.com/')) {
    return c.json({ error: 'A valid Vercel Blob URL is required.' }, 400);
  }

  try {
    await del(url);
    return c.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to delete blob.';
    return c.json({ error: message }, 500);
  }
});

export default app;
