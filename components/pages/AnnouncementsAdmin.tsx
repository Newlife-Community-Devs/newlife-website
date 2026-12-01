"use client";

import { useEffect, useState } from "react";
import { Megaphone, Pencil, Pin, Plus, Trash2 } from "lucide-react";
import CustomModal from "@/components/common/CustomModal";
import useUserSession from "@/hooks/useUserSession";
import { adminFetch, buildQuery, ApiError } from "@/services/api";
import ConfirmDialog from "@/components/ui/admin/ConfirmDialog";
import EmptyState from "@/components/ui/admin/EmptyState";
import Pagination from "@/components/ui/admin/Pagination";
import StatusBadge from "@/components/ui/admin/StatusBadge";
import type {
  Announcement,
  AnnouncementUpsertPayload,
  PagedResult,
} from "@/models";

const PAGE_SIZE = 20;

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const fromLocalInput = (value: string) =>
  value ? new Date(value).toISOString() : null;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

interface AnnouncementFormState {
  title: string;
  body: string;
  isPinned: boolean;
  isPublished: boolean;
  publishAt: string;
  expiresAt: string;
}

const emptyForm: AnnouncementFormState = {
  title: "",
  body: "",
  isPinned: false,
  isPublished: true,
  publishAt: "",
  expiresAt: "",
};

const toForm = (announcement: Announcement): AnnouncementFormState => ({
  title: announcement.title,
  body: announcement.body,
  isPinned: announcement.isPinned,
  isPublished: announcement.isPublished,
  publishAt: toLocalInput(announcement.publishAt),
  expiresAt: toLocalInput(announcement.expiresAt),
});

const windowLabel = (announcement: Announcement) => {
  const now = Date.now();
  const publishAt = announcement.publishAt
    ? new Date(announcement.publishAt).getTime()
    : null;
  const expiresAt = announcement.expiresAt
    ? new Date(announcement.expiresAt).getTime()
    : null;

  if (!announcement.isPublished) return "Draft";
  if (publishAt && publishAt > now) return "Scheduled";
  if (expiresAt && expiresAt <= now) return "Expired";
  return "Live";
};

const windowTone = (announcement: Announcement) => {
  const label = windowLabel(announcement);
  if (label === "Live") return "green" as const;
  if (label === "Scheduled") return "amber" as const;
  return "gray" as const;
};

const labelClass = "block text-sm font-medium text-ink mb-1";
const inputClass =
  "w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold";

const AnnouncementsAdmin = () => {
  const { session } = useUserSession();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState<AnnouncementFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<Announcement | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAnnouncements = async (targetPage: number, searchTerm: string) => {
    try {
      setError(null);
      const data = await adminFetch<PagedResult<Announcement>>(
        `/api/v1/admin/announcements${buildQuery({
          page: targetPage,
          pageSize: PAGE_SIZE,
          search: searchTerm || undefined,
        })}`,
        session?.token ?? "",
      );
      setAnnouncements(data.items);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error("Announcements load error:", err);
      setError(
        err instanceof ApiError && err.status === 403
          ? "You do not have permission to manage announcements."
          : "Failed to load announcements. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      loadAnnouncements(1, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const handleSearch = () => {
    setLoading(true);
    loadAnnouncements(1, search);
  };

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    loadAnnouncements(nextPage, search);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (announcement: Announcement) => {
    setEditing(announcement);
    setForm(toForm(announcement));
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: AnnouncementUpsertPayload = {
        title: form.title.trim(),
        body: form.body.trim(),
        isPinned: form.isPinned,
        isPublished: form.isPublished,
        publishAt: fromLocalInput(form.publishAt),
        expiresAt: fromLocalInput(form.expiresAt),
      };

      const saved = editing
        ? await adminFetch<Announcement>(
            `/api/v1/admin/announcements/${editing.id}`,
            session?.token ?? "",
            { method: "PUT", body: JSON.stringify(payload) },
          )
        : await adminFetch<Announcement>(
            "/api/v1/admin/announcements",
            session?.token ?? "",
            { method: "POST", body: JSON.stringify(payload) },
          );

      setAnnouncements((prev) =>
        editing
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev],
      );
      setShowModal(false);
    } catch (err) {
      console.error("Announcement save error:", err);
      setError("Failed to save the announcement. Please try again.");
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setConfirmBusy(true);
    try {
      await adminFetch(
        `/api/v1/admin/announcements/${deleting.id}`,
        session?.token ?? "",
        { method: "DELETE" },
      );
      setAnnouncements((prev) => prev.filter((item) => item.id !== deleting.id));
      setDeleting(null);
    } catch (err) {
      console.error("Announcement delete error:", err);
      setError("Failed to delete the announcement. Please try again.");
      setDeleting(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
            Announcements
          </h1>
          <p className="text-sm text-muted mt-1">
            Share news with the church. Pinned announcements show first on the
            public site.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New announcement
        </button>
      </div>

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
              placeholder="Search announcements..."
              aria-label="Search announcements"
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
            className="p-8 space-y-3"
            aria-busy="true"
            aria-label="Loading announcements"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : announcements.length === 0 ? (
          <EmptyState
            title="No announcements found"
            message={
              search
                ? "No announcements match your search."
                : "Create your first announcement to get started."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-gray-100">
                  <th className="px-4 py-3 font-medium">Announcement</th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">
                    Window
                  </th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {announcements.map((announcement) => (
                  <tr
                    key={announcement.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-0 max-w-md">
                        {announcement.isPinned && (
                          <Pin className="w-3.5 h-3.5 flex-shrink-0 text-gold-hover" />
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">
                            {announcement.title}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {announcement.body}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted hidden lg:table-cell">
                      {announcement.publishAt
                        ? formatDate(announcement.publishAt)
                        : "Immediately"}
                      {announcement.expiresAt
                        ? ` – ${formatDate(announcement.expiresAt)}`
                        : ""}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge
                          label={windowLabel(announcement)}
                          tone={windowTone(announcement)}
                        />
                        {announcement.isPinned && (
                          <StatusBadge label="Pinned" tone="amber" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(announcement)}
                          title="Edit announcement"
                          className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleting(announcement)}
                          title="Delete announcement"
                          className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-ink bg-gray-100 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      <CustomModal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        backdrop="static"
      >
        <form
          onSubmit={(formEvent) => {
            formEvent.preventDefault();
            handleSave();
          }}
          className="p-6"
        >
          <h2 className="font-heading text-xl font-bold text-ink mb-6">
            {editing ? "Edit announcement" : "New announcement"}
          </h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="announcement-title" className={labelClass}>
                Title
              </label>
              <input
                id="announcement-title"
                required
                value={form.title}
                onChange={(inputEvent) =>
                  setForm((prev) => ({
                    ...prev,
                    title: inputEvent.target.value,
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="announcement-body" className={labelClass}>
                Body
              </label>
              <textarea
                id="announcement-body"
                required
                rows={6}
                value={form.body}
                onChange={(inputEvent) =>
                  setForm((prev) => ({
                    ...prev,
                    body: inputEvent.target.value,
                  }))
                }
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="announcement-publish-at" className={labelClass}>
                  Publish at (optional)
                </label>
                <input
                  id="announcement-publish-at"
                  type="datetime-local"
                  value={form.publishAt}
                  onChange={(inputEvent) =>
                    setForm((prev) => ({
                      ...prev,
                      publishAt: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="announcement-expires-at" className={labelClass}>
                  Expires at (optional)
                </label>
                <input
                  id="announcement-expires-at"
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(inputEvent) =>
                    setForm((prev) => ({
                      ...prev,
                      expiresAt: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(inputEvent) =>
                    setForm((prev) => ({
                      ...prev,
                      isPublished: inputEvent.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-navy"
                />
                Published
              </label>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(inputEvent) =>
                    setForm((prev) => ({
                      ...prev,
                      isPinned: inputEvent.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-gold"
                />
                Pinned
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-8">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              disabled={saving}
              className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors disabled:opacity-50"
            >
              <Megaphone className="w-4 h-4" />
              {saving ? "Saving..." : "Save announcement"}
            </button>
          </div>
        </form>
      </CustomModal>

      <ConfirmDialog
        show={deleting !== null}
        onHide={() => setDeleting(null)}
        title="Delete announcement"
        message={`Delete "${deleting?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={confirmBusy}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default AnnouncementsAdmin;
