"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, ImagePlus, Link2, Trash2 } from "lucide-react";
import useUserSession from "@/hooks/useUserSession";
import { adminFetch, buildQuery, ApiError } from "@/services/api";
import ConfirmDialog from "@/components/ui/admin/ConfirmDialog";
import EmptyState from "@/components/ui/admin/EmptyState";
import Pagination from "@/components/ui/admin/Pagination";
import type {
  MediaAsset,
  PagedResult,
  PresignedUpload,
  RegisterMediaPayload,
} from "@/models";

const PAGE_SIZE = 24;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const formatSize = (bytes: number | null) => {
  if (bytes === null) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const MediaAdmin = () => {
  const { session } = useUserSession();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deleting, setDeleting] = useState<MediaAsset | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAssets = async (targetPage: number, searchTerm: string) => {
    try {
      setError(null);
      const data = await adminFetch<PagedResult<MediaAsset>>(
        `/api/v1/admin/media${buildQuery({
          page: targetPage,
          pageSize: PAGE_SIZE,
          search: searchTerm || undefined,
        })}`,
        session?.token ?? "",
      );
      setAssets(data.items);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error("Media load error:", err);
      setError(
        err instanceof ApiError && err.status === 403
          ? "You do not have permission to manage media."
          : "Failed to load media. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      loadAssets(1, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const handleSearch = () => {
    setLoading(true);
    loadAssets(1, search);
  };

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    loadAssets(nextPage, search);
  };

  const handleUpload = async () => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Only JPEG, PNG and WebP images are allowed.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Images must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    setError(null);
    setNotice(null);
    try {
      const presigned = await adminFetch<PresignedUpload>(
        "/api/v1/admin/media/uploads",
        session?.token ?? "",
        {
          method: "POST",
          body: JSON.stringify({ fileName: file.name, contentType: file.type }),
        },
      );

      const putResponse = await fetch(presigned.url, {
        method: presigned.method,
        headers: presigned.headers,
        body: file,
      });
      if (!putResponse.ok) {
        throw new Error(`Upload failed (${putResponse.status})`);
      }

      const payload: RegisterMediaPayload = {
        key: presigned.key,
        fileName: file.name,
        contentType: file.type,
        sizeBytes: file.size,
        title: title.trim() || null,
        altText: altText.trim() || null,
      };

      const registered = await adminFetch<MediaAsset>(
        "/api/v1/admin/media",
        session?.token ?? "",
        { method: "POST", body: JSON.stringify(payload) },
      );

      setAssets((prev) => [registered, ...prev]);
      setNotice(`Uploaded "${file.name}".`);
      setFile(null);
      setTitle("");
      setAltText("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      console.error("Media upload error:", err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setNotice("URL copied to clipboard.");
    } catch {
      setError("Could not copy the URL.");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setConfirmBusy(true);
    try {
      await adminFetch(
        `/api/v1/admin/media/${deleting.id}`,
        session?.token ?? "",
        { method: "DELETE" },
      );
      setAssets((prev) => prev.filter((item) => item.id !== deleting.id));
      setDeleting(null);
    } catch (err) {
      console.error("Media delete error:", err);
      setError("Failed to delete the asset. It may be in use by an event.");
      setDeleting(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
          Media Library
        </h1>
        <p className="text-sm text-muted mt-1">
          Upload images used for event banners and site content.
        </p>
      </div>

      {notice && (
        <div
          className="mb-4 rounded-xl border px-4 py-3 text-sm bg-gold-soft border-gold/30 text-ink"
          role="status"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          className="mb-4 rounded-xl border px-4 py-3 text-sm bg-red-50 border-red-200 text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <ImagePlus className="w-5 h-5 text-gold-hover" />
          <h2 className="font-heading text-lg font-bold text-ink">
            Upload image
          </h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Image (JPEG, PNG or WebP)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              onChange={(inputEvent) =>
                setFile(inputEvent.target.files?.[0] ?? null)
              }
              className="w-full text-sm text-muted file:mr-3 file:rounded-xl file:border-0 file:bg-gray-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink hover:file:bg-gray-200 transition-colors"
            />
          </div>
          <div>
            <label htmlFor="media-title" className="block text-sm font-medium text-ink mb-1">
              Title (optional)
            </label>
            <input
              id="media-title"
              value={title}
              onChange={(inputEvent) => setTitle(inputEvent.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold"
            />
          </div>
          <div>
            <label htmlFor="media-alt" className="block text-sm font-medium text-ink mb-1">
              Alt text (optional)
            </label>
            <input
              id="media-alt"
              value={altText}
              onChange={(inputEvent) => setAltText(inputEvent.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold"
            />
          </div>
        </div>
        <button
          onClick={handleUpload}
          disabled={!file || uploading}
          className="mt-4 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Link2 className="w-4 h-4" />
          {uploading ? "Uploading..." : "Upload"}
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <form
            onSubmit={(formEvent) => {
              formEvent.preventDefault();
              handleSearch();
            }}
            className="flex gap-2 max-w-md"
          >
            <input
              type="search"
              value={search}
              onChange={(inputEvent) => setSearch(inputEvent.target.value)}
              placeholder="Search media..."
              aria-label="Search media"
              className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <div
            className="p-8 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4"
            aria-busy="true"
            aria-label="Loading media"
          >
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="aspect-square rounded-xl bg-gray-100 animate-pulse"
              />
            ))}
          </div>
        ) : assets.length === 0 ? (
          <EmptyState
            title="No media yet"
            message={
              search
                ? "No media matches your search."
                : "Upload your first image using the panel above."
            }
          />
        ) : (
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50 group"
              >
                <div className="aspect-video bg-gray-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.altText ?? asset.title ?? asset.fileName}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-3 bg-white">
                  <p className="text-sm font-medium text-ink truncate" title={asset.fileName}>
                    {asset.title ?? asset.fileName}
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    {formatSize(asset.sizeBytes)} · {formatDate(asset.createdAt)}
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleCopyUrl(asset)}
                      title="Copy public URL"
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      URL
                    </button>
                    <button
                      onClick={() => setDeleting(asset)}
                      title="Delete asset"
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-medium text-ink bg-gray-100 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 pb-4">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            disabled={loading}
          />
        </div>
      </div>

      <ConfirmDialog
        show={deleting !== null}
        onHide={() => setDeleting(null)}
        title="Delete media"
        message={`Delete "${deleting?.title ?? deleting?.fileName}"? Events using it as a banner will lose the image. This cannot be undone.`}
        confirmLabel="Delete"
        loading={confirmBusy}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default MediaAdmin;
