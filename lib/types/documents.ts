import type { AnnouncementAuthor } from './announcements';

export interface DocumentCategory {
  id: string;
  name: string;
  createdAt: string;
}

export interface DocumentCategoryWithCount extends DocumentCategory {
  documentCount: number;
}

export interface Document {
  id: string;
  title: string;
  fileName: string;
  fileUrl: string;
  storagePath?: string | null;
  mimeType: string;
  fileSize: number;
  createdAt: string;
  updatedAt: string;
  categoryId: string;
  uploadedById: string;
}

export interface DocumentWithRelations extends Document {
  category: DocumentCategory;
  uploadedBy: AnnouncementAuthor | null;
}

export interface DocumentQueryParams {
  search?: string;
  categoryId?: string;
  mimeType?: string;
  page?: number;
  perPage?: number;
}

export interface UploadDocumentPayload {
  id?: string;
  title: string;
  categoryId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  fileUrl?: string;
  storagePath?: string | null;
}

export interface CreateDocumentCategoryPayload {
  name: string;
}
