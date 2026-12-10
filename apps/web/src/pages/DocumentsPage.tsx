import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  uploadFileToVercelBlob,
  useCreateDocumentCategoryMutation,
  useDeleteDocumentMutation,
  useDocumentCategoriesQuery,
  useInfiniteDocumentsQuery,
  useUploadDocumentMutation,
} from '@/lib/api/documents.api';
import { DocumentWithRelations } from '@/lib/types';
import { useIntersectionObserver } from '../hooks/useIntersectionObserver';
import { useDocumentsFilterStore } from '../stores/usePageFiltersStore';
import { usePermissions, useSessionStore } from '../stores/useSessionStore';
import { useUiStore } from '../stores/useUiStore';

const MAX_FILE_SIZE_BYTES = 52_428_800; // 50 MB

function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) {
    return `${(bytes / 1_000_000).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getFileTypeMeta(mimeType: string) {
  if (mimeType.includes('pdf')) {
    return {
      label: 'PDF',
      colorClass: 'bg-[#EF4444]/12 text-[#DC2626] dark:text-[#F87171]',
      icon: FileText,
    };
  }
  if (mimeType.startsWith('image/')) {
    return {
      label: 'IMG',
      colorClass: 'bg-[#A855F7]/12 text-[#9333EA] dark:text-[#C084FC]',
      icon: FileImage,
    };
  }
  if (mimeType.includes('spreadsheet') || mimeType.includes('csv')) {
    return {
      label: 'XLSX',
      colorClass: 'bg-[#22C55E]/12 text-[#16A34A] dark:text-[#4ADE80]',
      icon: FileSpreadsheet,
    };
  }
  return {
    label: 'DOCX',
    colorClass: 'bg-[#4B8DF8]/12 text-[#2563EB] dark:text-[#6CA6FF]',
    icon: FileText,
  };
}

function resolveMimeType(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.xlsx')) {
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  }
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lower.endsWith('.doc')) return 'application/msword';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
}

export function DocumentsPage() {
  const {
    search,
    categoryId,
    mimeFilter,
    setSearch,
    setCategoryId,
    setMimeFilter,
    reset,
  } = useDocumentsFilterStore();
  const {
    canUploadDocument,
    canDeleteAnyDocument,
    canManageDocumentCategories,
  } = usePermissions();
  const currentUser = useSessionStore((s) => s.currentUser);
  const showToast = useUiStore((s) => s.showToast);

  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<DocumentWithRelations | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  // Preview & download state
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Upload form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategoryId, setDocCategoryId] = useState('cat-hr');
  const [uploadStage, setUploadStage] = useState<
    'idle' | 'uploading' | 'saving'
  >('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  // Category form
  const [newCategoryName, setNewCategoryName] = useState('');

  const { data: categoriesData } = useDocumentCategoriesQuery();
  const categories = categoriesData?.data ?? [];

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteDocumentsQuery({
    search: search || undefined,
    categoryId: categoryId === 'all' ? undefined : categoryId,
    mimeType: mimeFilter === 'all' ? undefined : mimeFilter,
  });

  const uploadDoc = useUploadDocumentMutation();
  const deleteDoc = useDeleteDocumentMutation();
  const createCategory = useCreateDocumentCategoryMutation();

  const documents = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data]
  );
  const totalCount = data?.pages[0]?.meta.total ?? documents.length;

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId) ?? null,
    [documents, selectedDocId]
  );

  const sentinelRef = useIntersectionObserver({
    enabled: Boolean(hasNextPage && !isFetchingNextPage),
    onIntersect: () => fetchNextPage(),
  });

  const hasActiveFilters =
    search.trim().length > 0 || categoryId !== 'all' || mimeFilter !== 'all';

  function openUploadDialog() {
    setSelectedFile(null);
    setDocTitle('');
    setDocCategoryId(categories[0]?.id ?? 'cat-hr');
    setUploadStage('idle');
    setUploadProgress(0);
    setUploadError(null);
    setUploadOpen(true);
  }

  function applySelectedFile(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    if (file.size <= 0) {
      setUploadError('The selected file is empty.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('File exceeds the 50 MB shared storage limit.');
      return;
    }
    setSelectedFile(file);
    if (!docTitle.trim()) {
      setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  }

  function handleFilePickerChange(e: React.ChangeEvent<HTMLInputElement>) {
    applySelectedFile(e.target.files?.[0]);
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragging(false);
    applySelectedFile(e.dataTransfer.files?.[0]);
  }

  async function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUploadError(null);

    if (!selectedFile) {
      setUploadError('Choose a file from your device to upload.');
      return;
    }
    if (!docTitle.trim()) {
      setUploadError('Document title is required.');
      return;
    }

    const docId = `doc-${Date.now()}`;
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadStage('uploading');
    setUploadProgress(0);

    try {
      const { storagePath, fileUrl } = await uploadFileToVercelBlob(
        selectedFile,
        {
          userId: currentUser.id,
          onProgress: setUploadProgress,
          signal: controller.signal,
        }
      );

      setUploadStage('saving');
      setUploadProgress(100);

      await uploadDoc.mutateAsync({
        id: docId,
        title: docTitle.trim(),
        categoryId: docCategoryId,
        fileName: selectedFile.name,
        mimeType: resolveMimeType(selectedFile),
        fileSize: selectedFile.size,
        fileUrl,
        storagePath,
      });

      setUploadOpen(false);
      showToast(`Uploaded "${docTitle.trim()}" to shared documents`);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload document.'
      );
    } finally {
      uploadAbortRef.current = null;
      setUploadStage('idle');
    }
  }

  function handleCancelUpload() {
    uploadAbortRef.current?.abort();
  }

  function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    createCategory.mutate(
      { name: newCategoryName.trim() },
      {
        onSuccess: () => {
          showToast(`Created category "${newCategoryName.trim()}"`);
          setNewCategoryName('');
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Unable to create category.',
            'info'
          );
        },
      }
    );
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    deleteDoc.mutate(
      { id: target.id, storagePath: target.storagePath },
      {
        onSuccess: () => {
          setDeleteTarget(null);
          if (selectedDocId === target.id) {
            setSelectedDocId(null);
          }
          showToast(`Removed "${target.title}" from shared library`, 'info');
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Failed to delete document.',
            'info'
          );
        },
      }
    );
  }

  async function handleDownload(docItem: DocumentWithRelations) {
    if (!docItem.fileUrl.startsWith('data:') && !docItem.fileUrl.startsWith('https://')) {
      showToast(
        `${docItem.fileName} is a sample catalog record. Upload a file to download.`,
        'info'
      );
      return;
    }

    setDownloadingId(docItem.id);
    try {
      const anchor = document.createElement('a');
      anchor.href = docItem.fileUrl;
      anchor.download = docItem.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      showToast(`Downloaded ${docItem.fileName}`);
    } catch {
      showToast(`Failed to trigger download for ${docItem.fileName}`, 'info');
    } finally {
      setDownloadingId(null);
    }
  }

  function canDeleteItem(docItem: DocumentWithRelations) {
    return canDeleteAnyDocument || docItem.uploadedById === currentUser.id;
  }

  function handleSelectDocument(docItem: DocumentWithRelations) {
    setSelectedDocId(docItem.id);
    const supportsEmbed =
      (docItem.fileUrl.startsWith('https://') || docItem.fileUrl.startsWith('data:')) &&
      (docItem.mimeType.includes('pdf') || docItem.mimeType.startsWith('image/'));
    setPreviewLoading(supportsEmbed);
  }

  const mimeFilterLabel =
    mimeFilter === 'all'
      ? 'All File Types'
      : mimeFilter === 'pdf'
      ? 'PDF Files'
      : mimeFilter === 'doc'
      ? 'Word Docs'
      : 'Spreadsheets';

  const isUploading = uploadStage !== 'idle';

  return (
    <div
      aria-label="Shared Documents"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-fluid-title font-semibold tracking-tight text-[var(--text-primary)]">
            Shared Documents
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
            {totalCount} {totalCount === 1 ? 'document' : 'documents'} ·{' '}
            {categories.length} categories
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {canManageDocumentCategories && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setCategoriesOpen(true)}
              className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] px-3.5 text-xs"
            >
              <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
              Categories
            </Button>
          )}
          {canUploadDocument && (
            <Button
              type="button"
              onClick={openUploadDialog}
              className="h-9 rounded-full bg-[var(--accent-blue)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Upload Document
            </Button>
          )}
        </div>
      </div>

      {/* Category Tabs + Search/Type Filter */}
      <section className="flex flex-col gap-3 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryId('all')}
            className={`h-8 rounded-full px-3.5 text-xs font-medium transition-colors ${
              categoryId === 'all'
                ? 'bg-[#111318] text-white dark:bg-white dark:text-[#111215]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(cat.id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                categoryId === cat.id
                  ? 'bg-[#111318] text-white dark:bg-white dark:text-[#111215]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-[10.5px] opacity-75 tabular-nums">
                {cat.documentCount}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents by title, filename, or category..."
              aria-label="Search documents"
              className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={mimeFilter}
              onValueChange={(v) => {
                if (
                  v === 'all' ||
                  v === 'pdf' ||
                  v === 'doc' ||
                  v === 'sheet'
                ) {
                  setMimeFilter(v);
                }
              }}
            >
              <SelectTrigger className="h-9 min-w-[145px] rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                <SelectValue>{mimeFilterLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                <SelectItem value="all">All File Types</SelectItem>
                <SelectItem value="pdf">PDF Files</SelectItem>
                <SelectItem value="doc">Word Docs</SelectItem>
                <SelectItem value="sheet">Spreadsheets</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Documents Table */}
      {isLoading ? (
        <div className="space-y-3 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-10 text-center">
          <FileText className="h-9 w-9 text-[var(--text-muted)]" />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            No matching documents
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
            Clear your filters or upload a new company resource.
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              onClick={reset}
              className="mt-4 rounded-full text-xs"
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-muted)]">
                  <th className="px-5 py-3.5 font-medium">Document</th>
                  <th className="hidden px-4 py-3.5 font-medium sm:table-cell">
                    Category
                  </th>
                  <th className="hidden px-4 py-3.5 font-medium md:table-cell">
                    Size
                  </th>
                  <th className="hidden px-4 py-3.5 font-medium lg:table-cell">
                    Uploaded By
                  </th>
                  <th className="px-5 py-3.5 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {documents.map((docItem) => {
                  const meta = getFileTypeMeta(docItem.mimeType);
                  const FileIcon = meta.icon;
                  const uploaderName = docItem.uploadedBy?.profile
                    ? `${docItem.uploadedBy.profile.firstName} ${docItem.uploadedBy.profile.lastName}`.trim()
                    : docItem.uploadedBy?.email || 'TeamBoard';

                  return (
                    <tr
                      key={docItem.id}
                      onClick={() => handleSelectDocument(docItem)}
                      className="cursor-pointer transition-colors hover:bg-[var(--bg-elevated)]/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.colorClass}`}
                          >
                            <FileIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--text-primary)]">
                              {docItem.title}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              {docItem.fileName} · {meta.label}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="hidden px-4 py-3.5 text-[var(--text-secondary)] sm:table-cell">
                        {docItem.category.name}
                      </td>

                      <td className="hidden px-4 py-3.5 text-[var(--text-secondary)] tabular-nums md:table-cell">
                        {formatBytes(docItem.fileSize)}
                      </td>

                      <td className="hidden px-4 py-3.5 lg:table-cell">
                        <p className="font-medium text-[var(--text-primary)]">
                          {uploaderName}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {formatDate(docItem.createdAt)}
                        </p>
                      </td>

                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Download ${docItem.title}`}
                            disabled={downloadingId === docItem.id}
                            onClick={() => handleDownload(docItem)}
                            className="h-8 w-8 rounded-full text-[var(--text-secondary)] hover:text-[var(--accent-blue)]"
                          >
                            {downloadingId === docItem.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          {canDeleteItem(docItem) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${docItem.title}`}
                              onClick={() => setDeleteTarget(docItem)}
                              className="h-8 w-8 rounded-full text-[var(--text-secondary)] hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Infinite Scroll Sentinel */}
      {documents.length > 0 && (
        <div
          ref={sentinelRef}
          className="flex items-center justify-center py-3 text-xs text-[var(--text-muted)]"
        >
          {isFetchingNextPage ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-blue)]" />
              Loading more files...
            </span>
          ) : hasNextPage ? (
            <button
              type="button"
              onClick={() => fetchNextPage()}
              className="rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Load more documents
            </button>
          ) : (
            <span className="tabular-nums">
              Showing all {documents.length} documents
            </span>
          )}
        </div>
      )}

      {/* Document Embedded Preview & Detail Sheet */}
      <Sheet
        open={Boolean(selectedDoc)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDocId(null);
            setPreviewLoading(false);
          }
        }}
      >
        <SheetContent
          side="right"
          className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-lg"
        >
          {selectedDoc && (
            <>
              <SheetHeader className="border-b border-[var(--border-subtle)] px-6 py-5">
                <SheetTitle className="pr-6 font-display text-base font-semibold">
                  {selectedDoc.title}
                </SheetTitle>
                <SheetDescription className="text-xs text-[var(--text-secondary)]">
                  {selectedDoc.fileName} · {selectedDoc.category.name}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
                <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4">
                  <div className="flex items-center justify-between py-3">
                    <span className="text-[var(--text-secondary)]">Format</span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {getFileTypeMeta(selectedDoc.mimeType).label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="text-[var(--text-secondary)]">Size</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatBytes(selectedDoc.fileSize)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="text-[var(--text-secondary)]">
                      Uploaded by
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {selectedDoc.uploadedBy?.profile
                        ? `${selectedDoc.uploadedBy.profile.firstName} ${selectedDoc.uploadedBy.profile.lastName}`.trim()
                        : selectedDoc.uploadedBy?.email || 'TeamBoard'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="text-[var(--text-secondary)]">Date</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatDate(selectedDoc.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Embedded Preview Frame */}
                {selectedDoc.fileUrl.startsWith('data:') || selectedDoc.fileUrl.startsWith('https://') ? (
                  selectedDoc.mimeType.includes('pdf') ? (
                    <div className="space-y-2">
                      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        {previewLoading && (
                          <Skeleton className="absolute inset-0 h-[340px] w-full rounded-none" />
                        )}
                        <iframe
                          src={selectedDoc.fileUrl}
                          title={`Preview of ${selectedDoc.title}`}
                          onLoad={() => setPreviewLoading(false)}
                          className="h-[340px] w-full bg-white"
                        />
                      </div>
                      <a
                        href={selectedDoc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open preview in new tab
                      </a>
                    </div>
                  ) : selectedDoc.mimeType.startsWith('image/') ? (
                    <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2">
                      {previewLoading && (
                        <Skeleton className="h-56 w-full rounded-xl" />
                      )}
                      <img
                        src={selectedDoc.fileUrl}
                        alt={selectedDoc.title}
                        onLoad={() => setPreviewLoading(false)}
                        className={`max-h-[340px] w-full rounded-xl object-contain ${
                          previewLoading ? 'hidden' : 'block'
                        }`}
                      />
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[var(--border-card)] bg-[var(--bg-elevated)]/60 p-6 text-center">
                      <p className="font-medium text-[var(--text-primary)]">
                        Ready for Direct Download
                      </p>
                      <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                        {getFileTypeMeta(selectedDoc.mimeType).label} files open
                        locally after download to keep internal formatting
                        intact.
                      </p>
                    </div>
                  )
                ) : (
                  <div className="rounded-2xl border border-dashed border-[var(--border-card)] bg-[var(--bg-elevated)]/60 p-6 text-center">
                    <p className="font-medium text-[var(--text-primary)]">
                      Sample Workspace Record
                    </p>
                    <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                      Upload a real file via Upload Document to enable inline
                      preview and direct download.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={downloadingId === selectedDoc.id}
                    onClick={() => handleDownload(selectedDoc)}
                    className="flex-1 rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
                  >
                    {downloadingId === selectedDoc.id ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    {downloadingId === selectedDoc.id
                      ? 'Downloading...'
                      : 'Download File'}
                  </Button>

                  {canDeleteItem(selectedDoc) && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDeleteTarget(selectedDoc)}
                      className="rounded-full text-xs text-destructive hover:text-destructive"
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Upload Document Dialog */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          if (!open && isUploading) {
            handleCancelUpload();
          }
          setUploadOpen(open);
        }}
      >
        <DialogContent className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              Upload Shared Document
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Upload a document to the shared workspace library.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-3.5 pt-1">
            {uploadError && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {uploadError}
              </p>
            )}

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed px-4 py-5 text-center transition-colors ${
                isDragging
                  ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/8'
                  : 'border-[var(--border-card)] bg-[var(--bg-elevated)] hover:border-[var(--accent-blue)]'
              }`}
            >
              <Upload className="h-5 w-5 text-[var(--accent-blue)]" />
              <span className="max-w-full truncate text-xs font-medium text-[var(--text-primary)]">
                {selectedFile
                  ? `${selectedFile.name} · ${formatBytes(selectedFile.size)}`
                  : 'Choose or drag a file from your device'}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                PDF, DOCX, XLSX, CSV, PNG, or JPG · Up to 50 MB
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
                onChange={handleFilePickerChange}
                disabled={isUploading}
                className="sr-only"
              />
            </label>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Document Title
              </label>
              <Input
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                disabled={isUploading}
                placeholder="e.g., Q1 Remote Equipment Stipend Guide"
                className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <Select
                value={docCategoryId}
                onValueChange={(v) => {
                  if (v) setDocCategoryId(v);
                }}
                disabled={isUploading}
              >
                <SelectTrigger className="h-9 w-full rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                  <SelectValue>
                    {categories.find((c) => c.id === docCategoryId)?.name ??
                      'Category'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isUploading && (
              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[var(--text-primary)]">
                    {uploadStage === 'uploading'
                      ? 'Uploading file...'
                      : 'Saving document record...'}
                  </span>
                  <span className="font-semibold text-[var(--accent-blue)] tabular-nums">
                    {uploadProgress}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-card)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-blue)] transition-[width] duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (isUploading) {
                    handleCancelUpload();
                  } else {
                    setUploadOpen(false);
                  }
                }}
                className="rounded-full text-xs"
              >
                {isUploading ? 'Cancel Upload' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={isUploading || !selectedFile || !docTitle.trim()}
                className="rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
              >
                {isUploading ? 'Uploading...' : 'Upload Document'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deletion Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteDoc.isPending) {
            setDeleteTarget(null);
          }
        }}
      >
        <DialogContent className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          <DialogHeader>
            <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-xl bg-destructive/12 text-destructive">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <DialogTitle className="font-display text-base font-semibold">
              Delete Shared Document?
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              {deleteTarget
                ? `This permanently removes "${deleteTarget.title}" (${deleteTarget.fileName}) from TeamBoard. This action cannot be undone.`
                : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleteDoc.isPending}
              onClick={() => setDeleteTarget(null)}
              className="rounded-full text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteDoc.isPending}
              onClick={handleConfirmDelete}
              className="rounded-full text-xs font-semibold"
            >
              {deleteDoc.isPending ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage Categories Dialog (Admin Only) */}
      <Dialog open={categoriesOpen} onOpenChange={setCategoriesOpen}>
        <DialogContent className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              Document Categories
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Organize shared files into structured folders.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5">
              {categories.map((cat) => (
                <li
                  key={cat.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <span className="font-medium text-[var(--text-primary)]">
                    {cat.name}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {cat.documentCount} files
                  </span>
                </li>
              ))}
            </ul>

            <form onSubmit={handleCreateCategory} className="flex gap-2">
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New category name..."
                className="h-9 flex-1 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
              <Button
                type="submit"
                disabled={createCategory.isPending || !newCategoryName.trim()}
                className="h-9 rounded-full bg-[var(--accent-blue)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
              >
                Add
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
