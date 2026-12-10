import { upload } from '@vercel/blob/client';

const MAX_UPLOAD_BYTES = 52_428_800; // 50 MB
const MULTIPART_THRESHOLD_BYTES = 4_500_000; // 4.5 MB

export interface BlobUploadOptions {
  userId?: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export interface BlobUploadResult {
  storagePath: string;
  fileUrl: string;
  contentType: string;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

export async function uploadFileToVercelBlob(
  file: File,
  options: BlobUploadOptions = {}
): Promise<BlobUploadResult> {
  if (file.size <= 0) {
    throw new Error('Selected file is empty.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 50 MB shared storage limit.');
  }

  const ownerSegment = sanitizeFilename(options.userId ?? 'workspace');
  const safeName = sanitizeFilename(file.name);
  const pathname = `teamboard-documents/${ownerSegment}/${safeName}`;

  const blob = await upload(pathname, file, {
    access: 'public',
    handleUploadUrl: '/api/blob/upload',
    multipart: file.size > MULTIPART_THRESHOLD_BYTES,
    abortSignal: options.signal,
    onUploadProgress: ({ percentage }) => {
      options.onProgress?.(Math.min(100, Math.round(percentage)));
    },
  });

  options.onProgress?.(100);

  return {
    storagePath: blob.pathname,
    fileUrl: blob.url,
    contentType: blob.contentType,
  };
}

export async function deleteBlobFile(fileUrl: string | null | undefined): Promise<void> {
  if (!fileUrl || !fileUrl.includes('.blob.vercel-storage.com/')) {
    return;
  }

  try {
    await fetch('/api/blob/delete', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: fileUrl }),
    });
  } catch {
    // Non-fatal: metadata removal should still succeed if blob cleanup fails
  }
}
