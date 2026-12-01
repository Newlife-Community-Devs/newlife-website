"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, RefreshCw, Search } from "lucide-react";
import useUserSession from "@/hooks/useUserSession";
import { adminFetch, buildQuery, ApiError } from "@/services/api";
import EmptyState from "@/components/ui/admin/EmptyState";
import Pagination from "@/components/ui/admin/Pagination";
import StatusBadge from "@/components/ui/admin/StatusBadge";
import type { AdminSermon, PagedResult, SermonSyncResult } from "@/models";

const PAGE_SIZE = 20;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const SermonsAdmin = () => {
  const { session } = useUserSession();
  const [sermons, setSermons] = useState<AdminSermon[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadSermons = async (targetPage: number, searchTerm: string) => {
    try {
      setError(null);
      const data = await adminFetch<PagedResult<AdminSermon>>(
        `/api/v1/admin/sermons${buildQuery({
          page: targetPage,
          pageSize: PAGE_SIZE,
          search: searchTerm || undefined,
        })}`,
        session?.token ?? "",
      );
      setSermons(data.items);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error("Sermons load error:", err);
      setError(
        err instanceof ApiError && err.status === 403
          ? "You do not have permission to manage sermons."
          : "Failed to load sermons. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      loadSermons(1, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const handleSearch = () => {
    setLoading(true);
    loadSermons(1, search);
  };

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    loadSermons(nextPage, search);
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const result = await adminFetch<SermonSyncResult>(
        "/api/v1/admin/sermons/sync",
        session?.token ?? "",
        { method: "POST" },
      );
      setSyncResult(
        `Sync complete — ${result.added} added, ${result.updated} updated, ${result.total} episodes in total.`,
      );
      await loadSermons(1, search);
    } catch {
      setSyncResult("Sync failed. Please try again.");
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleVisibility = async (sermon: AdminSermon) => {
    setTogglingId(sermon.id);
    try {
      const updated = await adminFetch<AdminSermon>(
        `/api/v1/admin/sermons/${sermon.id}`,
        session?.token ?? "",
        {
          method: "PUT",
          body: JSON.stringify({ isVisible: !sermon.isVisible }),
        },
      );
      setSermons((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (err) {
      console.error("Visibility toggle error:", err);
      setError("Failed to update visibility. Please try again.");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
            Sermons
          </h1>
          <p className="text-sm text-muted mt-1">
            Episodes are pulled from the podcast feed. Toggle which ones are
            visible on the public site.
          </p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Sync from podcast"}
        </button>
      </div>

      {syncResult && (
        <div
          className="mb-4 rounded-xl border px-4 py-3 text-sm bg-gold-soft border-gold/30 text-ink"
          role="status"
        >
          {syncResult}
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

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleSearch();
            }}
            className="flex gap-2 max-w-md"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search sermons..."
                aria-label="Search sermons"
                className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <div className="p-8 space-y-3" aria-busy="true" aria-label="Loading sermons">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : sermons.length === 0 ? (
          <EmptyState
            title="No sermons found"
            message={
              search
                ? "No sermons match your search."
                : "Run a sync to pull episodes from the podcast feed."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-gray-100">
                  <th className="px-4 py-3 font-medium">Episode</th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">
                    Published
                  </th>
                  <th className="px-4 py-3 font-medium">Visibility</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sermons.map((sermon) => (
                  <tr
                    key={sermon.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-100 overflow-hidden flex items-center justify-center">
                          {sermon.artworkUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={sermon.artworkUrl}
                              alt=""
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-gray-400">
                              NLCBC
                            </span>
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate max-w-xs sm:max-w-sm">
                            {sermon.title}
                          </p>
                          {sermon.summary && (
                            <p className="text-xs text-muted truncate max-w-xs sm:max-w-sm">
                              {sermon.summary}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted hidden lg:table-cell">
                      {formatDate(sermon.publishedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={sermon.isVisible ? "Visible" : "Hidden"}
                        tone={sermon.isVisible ? "green" : "gray"}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleToggleVisibility(sermon)}
                          disabled={togglingId === sermon.id}
                          title={
                            sermon.isVisible
                              ? "Hide from public site"
                              : "Show on public site"
                          }
                          className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
                        >
                          {togglingId === sermon.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : sermon.isVisible ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          {sermon.isVisible ? "Hide" : "Show"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
    </div>
  );
};

export default SermonsAdmin;
