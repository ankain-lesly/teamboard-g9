import React, { useMemo, useState } from 'react';
import {
  Download,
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
  if (mimeType.includes('spreadsheet')) {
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

const MIME_MAP: Record<
  'pdf' | 'doc' | 'sheet',
  { mime: string; ext: string }
> = {
  pdf: { mime: 'application/pdf', ext: 'pdf' },
  doc: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ext: 'docx',
  },
  sheet: {
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ext: 'xlsx',
  },
};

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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  // Upload form
  const [docTitle, setDocTitle] = useState('');
  const [docCategoryId, setDocCategoryId] = useState('cat-hr');
  const [docFileName, setDocFileName] = useState('');
  const [docFormat, setDocFormat] = useState<'pdf' | 'doc' | 'sheet'>('pdf');
  const [docFileSize, setDocFileSize] = useState(540_000);
  const [uploadError, setUploadError] = useState<string | null>(null);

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
    setDocTitle('');
    setDocCategoryId(categories[0]?.id ?? 'cat-hr');
    setDocFileName('');
    setDocFormat('pdf');
    setDocFileSize(540_000);
    setUploadError(null);
    setUploadOpen(true);
  }

  function handleFilePickerChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocFileName(file.name);
    setDocFileSize(file.size || 240_000);
    if (!docTitle.trim()) {
      setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    if (file.name.endsWith('.xlsx') || file.type.includes('spreadsheet')) {
      setDocFormat('sheet');
    } else if (
      file.name.endsWith('.docx') ||
      file.name.endsWith('.doc') ||
      file.type.includes('word')
    ) {
      setDocFormat('doc');
    } else {
      setDocFormat('pdf');
    }
  }

  function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!docTitle.trim()) {
      setUploadError('Document title is required.');
      return;
    }

    const mapped = MIME_MAP[docFormat];
    const resolvedFileName =
      docFileName.trim() ||
      `${docTitle
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}.${mapped.ext}`;

    uploadDoc.mutate(
      {
        title: docTitle,
        categoryId: docCategoryId,
        fileName: resolvedFileName,
        mimeType: mapped.mime,
        fileSize: docFileSize,
      },
      {
        onSuccess: () => {
          setUploadOpen(false);
          showToast(`Uploaded "${docTitle.trim()}"`);
        },
      }
    );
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
      }
    );
  }

  function handleDeleteDoc(id: string) {
    deleteDoc.mutate(id, {
      onSuccess: () => {
        setConfirmDeleteId(null);
        if (selectedDocId === id) setSelectedDocId(null);
        showToast('Document removed from shared library', 'info');
      },
    });
  }

  function handleDownload(doc: DocumentWithRelations) {
    showToast(`Downloading ${doc.fileName} (${formatBytes(doc.fileSize)})`);
  }

  function canDeleteItem(doc: DocumentWithRelations) {
    return canDeleteAnyDocument || doc.uploadedById === currentUser.id;
  }

  const mimeFilterLabel =
    mimeFilter === 'all'
      ? 'All File Types'
      : mimeFilter === 'pdf'
      ? 'PDF Files'
      : mimeFilter === 'doc'
      ? 'Word Docs'
      : 'Spreadsheets';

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
        <div className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 space-y-3">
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
                  <th className="hidden sm:table-cell px-4 py-3.5 font-medium">
                    Category
                  </th>
                  <th className="hidden md:table-cell px-4 py-3.5 font-medium">
                    Size
                  </th>
                  <th className="hidden lg:table-cell px-4 py-3.5 font-medium">
                    Uploaded By
                  </th>
                  <th className="px-5 py-3.5 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {documents.map((doc) => {
                  const meta = getFileTypeMeta(doc.mimeType);
                  const FileIcon = meta.icon;
                  const uploaderName = doc.uploadedBy?.profile
                    ? `${doc.uploadedBy.profile.firstName} ${doc.uploadedBy.profile.lastName}`
                    : doc.uploadedBy?.email ?? 'TeamBoard';

                  return (
                    <tr
                      key={doc.id}
                      onClick={() => {
                        setConfirmDeleteId(null);
                        setSelectedDocId(doc.id);
                      }}
                      className="cursor-pointer transition-colors hover:bg-[var(--bg-elevated)]/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.colorClass}`}
                          >
                            <FileIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--text-primary)]">
                              {doc.title}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              {doc.fileName} · {meta.label}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="hidden sm:table-cell px-4 py-3.5 text-[var(--text-secondary)]">
                        {doc.category.name}
                      </td>

                      <td className="hidden md:table-cell px-4 py-3.5 text-[var(--text-secondary)] tabular-nums">
                        {formatBytes(doc.fileSize)}
                      </td>

                      <td className="hidden lg:table-cell px-4 py-3.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {uploaderName}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {formatDate(doc.createdAt)}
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
                            aria-label={`Download ${doc.title}`}
                            onClick={() => handleDownload(doc)}
                            className="h-8 w-8 rounded-full text-[var(--text-secondary)] hover:text-[var(--accent-blue)]"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          {canDeleteItem(doc) &&
                            (confirmDeleteId === doc.id ? (
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteDoc(doc.id)}
                                  className="h-7 rounded-full px-2.5 text-[11px]"
                                >
                                  Delete
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-7 rounded-full px-2 text-[11px]"
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${doc.title}`}
                                onClick={() => setConfirmDeleteId(doc.id)}
                                className="h-8 w-8 rounded-full text-[var(--text-secondary)] hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            ))}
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

      {/* Document Preview Sheet */}
      <Sheet
        open={Boolean(selectedDoc)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDocId(null);
            setConfirmDeleteId(null);
          }
        }}
      >
        <SheetContent
          side="right"
          className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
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
                        ? `${selectedDoc.uploadedBy.profile.firstName} ${selectedDoc.uploadedBy.profile.lastName}`
                        : selectedDoc.uploadedBy?.email ?? 'TeamBoard'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="text-[var(--text-secondary)]">Date</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatDate(selectedDoc.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-dashed border-[var(--border-card)] bg-[var(--bg-elevated)]/60 p-6 text-center">
                  <p className="font-medium text-[var(--text-primary)]">
                    Document Ready for Download
                  </p>
                  <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                    File preview streams from internal storage once backend
                    endpoints are connected.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => handleDownload(selectedDoc)}
                    className="flex-1 rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Download File
                  </Button>

                  {canDeleteItem(selectedDoc) &&
                    (confirmDeleteId === selectedDoc.id ? (
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => handleDeleteDoc(selectedDoc.id)}
                        className="rounded-full text-xs"
                      >
                        Confirm Remove
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setConfirmDeleteId(selectedDoc.id)}
                        className="rounded-full text-xs text-destructive hover:text-destructive"
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                        Remove
                      </Button>
                    ))}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Upload Document Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              Upload Shared Document
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Add a PDF, Word document, or spreadsheet to the internal file hub.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-3.5 pt-1">
            {uploadError && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {uploadError}
              </p>
            )}

            <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--border-card)] bg-[var(--bg-elevated)] px-4 py-5 text-center transition-colors hover:border-[var(--accent-blue)]">
              <Upload className="h-5 w-5 text-[var(--accent-blue)]" />
              <span className="text-xs font-medium text-[var(--text-primary)]">
                {docFileName || 'Choose a file from your device'}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                PDF, DOCX, or XLSX · or enter details below
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx"
                onChange={handleFilePickerChange}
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
                placeholder="e.g., Q1 Remote Equipment Stipend Guide"
                className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Category
                </label>
                <Select
                  value={docCategoryId}
                  onValueChange={(v) => {
                    if (v) setDocCategoryId(v);
                  }}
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

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  File Format
                </label>
                <Select
                  value={docFormat}
                  onValueChange={(v) => {
                    if (v === 'pdf' || v === 'doc' || v === 'sheet') {
                      setDocFormat(v);
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-full rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                    <SelectValue>
                      {docFormat === 'pdf'
                        ? 'PDF'
                        : docFormat === 'doc'
                        ? 'Word (DOCX)'
                        : 'Spreadsheet (XLSX)'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="doc">Word (DOCX)</SelectItem>
                    <SelectItem value="sheet">Spreadsheet (XLSX)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setUploadOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={uploadDoc.isPending}
                className="rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
              >
                {uploadDoc.isPending ? 'Uploading...' : 'Upload Document'}
              </Button>
            </div>
          </form>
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
