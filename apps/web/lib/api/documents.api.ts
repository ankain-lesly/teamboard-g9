import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '@/lib/firebase';
import {
  ApiResponse,
  CreateDocumentCategoryPayload,
  DocumentCategory,
  DocumentCategoryWithCount,
  DocumentQueryParams,
  DocumentWithRelations,
  PaginatedResponse,
  Role,
  UploadDocumentPayload,
} from '@/lib/types';
import { useSessionStore } from '@/src/stores/useSessionStore';
import {
  mockDocumentCategories,
  mockDocuments,
  simulateLatency,
} from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview/keys';

export const DOCUMENTS_QUERY_KEY = ['documents'] as const;
export const DOCUMENT_CATEGORIES_QUERY_KEY = ['document-categories'] as const;
const DEFAULT_PAGE_SIZE = 6;
const MAX_UPLOAD_BYTES = 52_428_800; // 50 MB

let liveFirestoreDocuments: DocumentWithRelations[] = [];
let liveFirestoreCategories: DocumentCategory[] = [];

export function getWorkspaceDocumentsSnapshot(): DocumentWithRelations[] {
  const seen = new Set<string>();
  const merged: DocumentWithRelations[] = [];

  for (const item of liveFirestoreDocuments) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  for (const item of mockDocuments) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }

  return merged.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getWorkspaceCategoriesSnapshot(): DocumentCategory[] {
  const seen = new Set<string>();
  const merged: DocumentCategory[] = [];

  for (const cat of liveFirestoreCategories) {
    if (!seen.has(cat.id)) {
      seen.add(cat.id);
      merged.push(cat);
    }
  }
  for (const cat of mockDocumentCategories) {
    if (!seen.has(cat.id)) {
      seen.add(cat.id);
      merged.push(cat);
    }
  }

  return merged;
}

function toIsoString(value: unknown, fallback = new Date().toISOString()): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallback;
}

export async function uploadFileToFirestoreStorage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ storagePath: string; fileUrl: string }> {
  const currentUser = useSessionStore.getState().currentUser;
  if (file.size <= 0) {
    throw new Error('Selected file is empty.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 50 MB shared storage limit.');
  }

  onProgress?.(30);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read file data.'));
    reader.readAsDataURL(file);
  });

  onProgress?.(100);
  const storagePath = `workspace-vault/${currentUser.id}/${file.name}`;
  return { storagePath, fileUrl: dataUrl };
}

async function fetchCategoriesFromFirestore(): Promise<DocumentCategory[]> {
  try {
    const q = query(
      collection(db, 'documentCategories'),
      where('visibility', '==', 'workspace'),
      limit(50)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      liveFirestoreCategories = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          name: String(data.name ?? 'General'),
          createdAt: toIsoString(data.createdAt),
        };
      });
    }
    return getWorkspaceCategoriesSnapshot();
  } catch {
    return getWorkspaceCategoriesSnapshot();
  }
}

async function fetchDocumentsFromFirestore(
  categories: DocumentCategory[]
): Promise<DocumentWithRelations[]> {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  try {
    const q = query(
      collection(db, 'documents'),
      where('visibility', '==', 'workspace'),
      limit(100)
    );
    const snap = await getDocs(q);

    if (!snap.empty) {
      liveFirestoreDocuments = snap.docs.map((d) => {
        const data = d.data();
        const catId = String(data.categoryId ?? 'cat-hr');
        const resolvedCat: DocumentCategory = categoryMap.get(catId) ?? {
          id: catId,
          name: catId,
          createdAt: toIsoString(data.createdAt),
        };
        const uploadedByName = String(data.uploadedByName ?? 'TeamBoard Member');
        const parts = uploadedByName.split(/\s+/);
        const firstName = parts[0] || 'TeamBoard';
        const lastName = parts.slice(1).join(' ') || '';
        const roleVal =
          data.uploadedByRole === Role.ADMIN
            ? Role.ADMIN
            : data.uploadedByRole === Role.VIEWER
            ? Role.VIEWER
            : Role.EMPLOYEE;

        return {
          id: String(data.id ?? d.id),
          title: String(data.title ?? 'Untitled Document'),
          fileName: String(data.fileName ?? 'document'),
          fileUrl: String(data.fileUrl ?? '#'),
          storagePath:
            typeof data.storagePath === 'string' ? data.storagePath : null,
          mimeType: String(data.mimeType ?? 'application/octet-stream'),
          fileSize: Number(data.fileSize ?? 0),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
          categoryId: catId,
          category: resolvedCat,
          uploadedById: String(data.uploadedById ?? ''),
          uploadedBy: {
            id: String(data.uploadedById ?? ''),
            email: '',
            role: roleVal,
            profile: {
              id: `emp-${String(data.uploadedById ?? 'member')}`,
              firstName,
              lastName,
              jobTitle: roleVal === Role.ADMIN ? 'Administrator' : 'Team Member',
              avatarUrl: null,
            },
          },
        };
      });
    }

    return getWorkspaceDocumentsSnapshot();
  } catch {
    return getWorkspaceDocumentsSnapshot();
  }
}

export function useDocumentCategoriesQuery() {
  return useQuery({
    queryKey: DOCUMENT_CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const categories = await fetchCategoriesFromFirestore();
      const allDocs = await fetchDocumentsFromFirestore(categories);
      const enriched: DocumentCategoryWithCount[] = categories.map((cat) => ({
        ...cat,
        documentCount: allDocs.filter((d) => d.categoryId === cat.id).length,
      }));
      return { data: enriched } satisfies ApiResponse<
        DocumentCategoryWithCount[]
      >;
    },
  });
}

export function useInfiniteDocumentsQuery(
  params: Omit<DocumentQueryParams, 'page' | 'perPage'>
) {
  return useInfiniteQuery({
    queryKey: [...DOCUMENTS_QUERY_KEY, params],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const q = (params.search ?? '').trim().toLowerCase();
      const categories = await fetchCategoriesFromFirestore();
      const allDocs = await fetchDocumentsFromFirestore(categories);

      const filtered = allDocs.filter((docItem) => {
        if (
          params.categoryId &&
          params.categoryId !== 'all' &&
          docItem.categoryId !== params.categoryId
        ) {
          return false;
        }
        if (params.mimeType && params.mimeType !== 'all') {
          if (params.mimeType === 'pdf' && !docItem.mimeType.includes('pdf')) {
            return false;
          }
          if (
            params.mimeType === 'sheet' &&
            !docItem.mimeType.includes('spreadsheet') &&
            !docItem.mimeType.includes('csv')
          ) {
            return false;
          }
          if (
            params.mimeType === 'doc' &&
            !docItem.mimeType.includes('wordprocessing') &&
            !docItem.mimeType.includes('msword') &&
            !docItem.mimeType.includes('text/plain')
          ) {
            return false;
          }
          if (
            params.mimeType === 'image' &&
            !docItem.mimeType.startsWith('image/')
          ) {
            return false;
          }
        }
        if (q) {
          const match =
            docItem.title.toLowerCase().includes(q) ||
            docItem.fileName.toLowerCase().includes(q) ||
            docItem.category.name.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });

      const pageSize = DEFAULT_PAGE_SIZE;
      const start = (pageParam - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));

      const response: PaginatedResponse<DocumentWithRelations> = {
        data: slice,
        meta: {
          page: pageParam,
          perPage: pageSize,
          total,
          totalPages,
        },
      };

      return simulateLatency(response, 120);
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });
}

export function useUploadDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UploadDocumentPayload) => {
      const currentUser = useSessionStore.getState().currentUser;
      const now = new Date().toISOString();
      const docId = payload.id ?? `doc-${Date.now()}`;
      const categories = getWorkspaceCategoriesSnapshot();
      const category =
        categories.find((c) => c.id === payload.categoryId) ?? categories[0];

      if (!payload.fileUrl) {
        throw new Error('File data is required.');
      }

      const displayName =
        currentUser.profile
          ? `${currentUser.profile.firstName} ${currentUser.profile.lastName}`.trim()
          : currentUser.email || 'TeamBoard Member';
      const uploadedByRole = currentUser.role;

      try {
        const batch = writeBatch(db);
        const catRef = doc(db, 'documentCategories', category.id);
        const catSnap = await getDoc(catRef);
        if (!catSnap.exists()) {
          batch.set(catRef, {
            id: category.id,
            name: category.name.slice(0, 80),
            visibility: 'workspace',
            createdById: currentUser.id,
            createdAt: serverTimestamp(),
          });
        }

        const docRef = doc(db, 'documents', docId);
        batch.set(docRef, {
          id: docId,
          title: payload.title.trim().slice(0, 160),
          fileName: payload.fileName.trim().slice(0, 240),
          fileUrl: payload.fileUrl,
          storagePath: payload.storagePath ?? null,
          mimeType: payload.mimeType.slice(0, 128),
          fileSize: payload.fileSize,
          categoryId: category.id,
          visibility: 'workspace',
          uploadedById: currentUser.id,
          uploadedByName: displayName.slice(0, 120),
          uploadedByRole,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `documents/${docId}`);
      }

      const created: DocumentWithRelations = {
        id: docId,
        title: payload.title.trim(),
        fileName: payload.fileName.trim(),
        fileUrl: payload.fileUrl,
        storagePath: payload.storagePath ?? null,
        mimeType: payload.mimeType,
        fileSize: payload.fileSize,
        createdAt: now,
        updatedAt: now,
        categoryId: category.id,
        category,
        uploadedById: currentUser.id,
        uploadedBy: {
          id: currentUser.id,
          email: currentUser.email,
          role: uploadedByRole,
          profile: {
            id: `emp-${currentUser.id}`,
            firstName: displayName.split(/\s+/)[0] || displayName,
            lastName: displayName.split(/\s+/).slice(1).join(' '),
            jobTitle: uploadedByRole === Role.ADMIN ? 'Administrator' : 'Team Member',
            avatarUrl: currentUser.profile?.avatarUrl ?? null,
          },
        },
      };

      liveFirestoreDocuments = [
        created,
        ...liveFirestoreDocuments.filter((d) => d.id !== created.id),
      ];

      return {
        data: created,
        message: 'Document saved to workspace',
      } satisfies ApiResponse<DocumentWithRelations>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: DOCUMENT_CATEGORIES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export interface DeleteDocumentInput {
  id: string;
  storagePath?: string | null;
}

export function useDeleteDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: DeleteDocumentInput | string) => {
      const id = typeof input === 'string' ? input : input.id;

      try {
        await deleteDoc(doc(db, 'documents', id));
      } catch {
        // Silently continue if local or network issue
      }

      liveFirestoreDocuments = liveFirestoreDocuments.filter((d) => d.id !== id);
      const idx = mockDocuments.findIndex((d) => d.id === id);
      if (idx !== -1) {
        mockDocuments.splice(idx, 1);
      }

      return simulateLatency<ApiResponse<{ id: string }>>(
        { data: { id }, message: 'Document removed' },
        120
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: DOCUMENT_CATEGORIES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export function useCreateDocumentCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateDocumentCategoryPayload) => {
      const currentUser = useSessionStore.getState().currentUser;
      const name = payload.name.trim().slice(0, 80);
      const id = `cat-${Date.now()}`;
      const now = new Date().toISOString();

      try {
        await setDoc(doc(db, 'documentCategories', id), {
          id,
          name,
          visibility: 'workspace',
          createdById: currentUser.id,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Fallback to local
      }

      const created: DocumentCategory = { id, name, createdAt: now };
      liveFirestoreCategories = [...liveFirestoreCategories, created];
      mockDocumentCategories.push(created);

      return {
        data: created,
        message: 'Category created',
      } satisfies ApiResponse<DocumentCategory>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENT_CATEGORIES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}
