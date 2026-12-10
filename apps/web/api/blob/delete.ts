import { del } from '@vercel/blob';

export async function DELETE(request: Request): Promise<Response> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json(
      { error: 'BLOB_READ_WRITE_TOKEN is not configured on the server.' },
      { status: 503 }
    );
  }

  let url: string | undefined;
  try {
    const body = (await request.json()) as { url?: string };
    url = body.url;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (!url || !url.includes('.blob.vercel-storage.com/')) {
    return Response.json(
      { error: 'A valid Vercel Blob URL is required.' },
      { status: 400 }
    );
  }

  try {
    await del(url);
    return Response.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to delete blob.';
    return Response.json({ error: message }, { status: 500 });
  }
}
