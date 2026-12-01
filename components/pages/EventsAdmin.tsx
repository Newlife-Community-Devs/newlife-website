"use client";

import { Fragment, useEffect, useState } from "react";
import { CalendarDays, ChevronDown, Pencil, Plus, Ticket, Trash2 } from "lucide-react";
import CustomModal from "@/components/common/CustomModal";
import useUserSession from "@/hooks/useUserSession";
import { adminFetch, buildQuery, ApiError } from "@/services/api";
import ConfirmDialog from "@/components/ui/admin/ConfirmDialog";
import EmptyState from "@/components/ui/admin/EmptyState";
import Pagination from "@/components/ui/admin/Pagination";
import StatusBadge from "@/components/ui/admin/StatusBadge";
import AssetPickerModal from "@/components/ui/admin/AssetPickerModal";
import type {
  AdminEvent,
  AdminTicketType,
  EventUpsertPayload,
  PagedResult,
  TicketTypeUpsertPayload,
} from "@/models";

const PAGE_SIZE = 20;

const MANAGE_ROLES = ["Admin", "ContentEditor"];
const TICKET_ROLES = ["Admin", "EventManager"];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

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

const slugify = (title: string) =>
  title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

interface EventFormState {
  title: string;
  slug: string;
  description: string;
  venue: string;
  startAt: string;
  endAt: string;
  isPublished: boolean;
  isFeatured: boolean;
  ticketingEnabled: boolean;
}

const emptyEventForm: EventFormState = {
  title: "",
  slug: "",
  description: "",
  venue: "",
  startAt: "",
  endAt: "",
  isPublished: false,
  isFeatured: false,
  ticketingEnabled: false,
};

const toEventForm = (event: AdminEvent): EventFormState => ({
  title: event.title,
  slug: event.slug,
  description: event.description ?? "",
  venue: event.venue ?? "",
  startAt: toLocalInput(event.startAt),
  endAt: toLocalInput(event.endAt),
  isPublished: event.isPublished,
  isFeatured: event.isFeatured,
  ticketingEnabled: event.ticketingEnabled,
});
interface TicketTypeFormState {
  name: string;
  description: string;
  price: string;
  quantity: string;
  maxPerOrder: string;
  salesStartAt: string;
  salesEndAt: string;
  isActive: boolean;
}

const emptyTicketTypeForm: TicketTypeFormState = {
  name: "",
  description: "",
  price: "",
  quantity: "",
  maxPerOrder: "",
  salesStartAt: "",
  salesEndAt: "",
  isActive: true,
};

const toTicketTypeForm = (ticketType: AdminTicketType): TicketTypeFormState => ({
  name: ticketType.name,
  description: ticketType.description ?? "",
  price: String(ticketType.price),
  quantity: String(ticketType.quantity),
  maxPerOrder: String(ticketType.maxPerOrder),
  salesStartAt: toLocalInput(ticketType.salesStartAt),
  salesEndAt: toLocalInput(ticketType.salesEndAt),
  isActive: ticketType.isActive,
});

const labelClass = "block text-sm font-medium text-ink mb-1";
const inputClass =
  "w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold";

const EventsAdmin = () => {
  const { session } = useUserSession();
  const roles = session?.roles ?? [];
  const canManage = roles.some((role) => MANAGE_ROLES.includes(role));
  const canManageTickets = roles.some((role) => TICKET_ROLES.includes(role));

  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [publishedFilter, setPublishedFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AdminEvent | null>(null);
  const [eventForm, setEventForm] = useState<EventFormState>(emptyEventForm);
  const [slugEdited, setSlugEdited] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [bannerMediaId, setBannerMediaId] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [showAssetPicker, setShowAssetPicker] = useState(false);

  const [ticketTypeEvent, setTicketTypeEvent] = useState<AdminEvent | null>(null);
  const [editingTicketType, setEditingTicketType] =
    useState<AdminTicketType | null>(null);
  const [ticketTypeForm, setTicketTypeForm] = useState<TicketTypeFormState>(
    emptyTicketTypeForm,
  );
  const [savingTicketType, setSavingTicketType] = useState(false);

  const [deletingEvent, setDeletingEvent] = useState<AdminEvent | null>(null);
  const [deletingTicketType, setDeletingTicketType] =
    useState<AdminTicketType | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadEvents = async (targetPage: number, searchTerm: string) => {
    try {
      setError(null);
      const data = await adminFetch<PagedResult<AdminEvent>>(
        `/api/v1/admin/events${buildQuery({
          page: targetPage,
          pageSize: PAGE_SIZE,
          search: searchTerm || undefined,
          published:
            publishedFilter === "" ? undefined : publishedFilter === "true",
        })}`,
        session?.token ?? "",
      );
      setEvents(data.items);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error("Events load error:", err);
      setError(
        err instanceof ApiError && err.status === 403
          ? "You do not have permission to manage events."
          : "Failed to load events. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      loadEvents(1, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token, publishedFilter]);

  const handleSearch = () => {
    setLoading(true);
    loadEvents(1, search);
  };

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    loadEvents(nextPage, search);
  };

  const openCreateEvent = () => {
    setEditingEvent(null);
    setEventForm(emptyEventForm);
    setSlugEdited(false);
    setBannerMediaId(null);
    setBannerPreview(null);
    setShowEventModal(true);
  };

  const openEditEvent = (event: AdminEvent) => {
    setEditingEvent(event);
    setEventForm(toEventForm(event));
    setSlugEdited(true);
    setBannerMediaId(event.bannerMediaId);
    setBannerPreview(event.bannerUrl);
    setShowEventModal(true);
  };

  const handleSaveEvent = async () => {
    setSavingEvent(true);
    try {
      const payload: EventUpsertPayload = {
        title: eventForm.title.trim(),
        slug: eventForm.slug.trim() || null,
        description: eventForm.description.trim() || null,
        venue: eventForm.venue.trim() || null,
        startAt: fromLocalInput(eventForm.startAt) as string,
        endAt: fromLocalInput(eventForm.endAt),
        bannerMediaId: bannerMediaId,
        isPublished: eventForm.isPublished,
        isFeatured: eventForm.isFeatured,
        ticketingEnabled: eventForm.ticketingEnabled,
      };

      const saved = editingEvent
        ? await adminFetch<AdminEvent>(
            `/api/v1/admin/events/${editingEvent.id}`,
            session?.token ?? "",
            { method: "PUT", body: JSON.stringify(payload) },
          )
        : await adminFetch<AdminEvent>("/api/v1/admin/events", session?.token ?? "", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      setEvents((prev) =>
        editingEvent
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved],
      );
      setShowEventModal(false);
    } catch (err) {
      console.error("Event save error:", err);
      setError(
        err instanceof ApiError && err.status === 400
          ? "Could not save the event. Check the title, dates and slug, then try again."
          : "Failed to save the event. Please try again.",
      );
      setShowEventModal(false);
    } finally {
      setSavingEvent(false);
    }
  };

  const handleTogglePublish = async (event: AdminEvent) => {
    try {
      const saved = await adminFetch<AdminEvent>(
        `/api/v1/admin/events/${event.id}/publish`,
        session?.token ?? "",
        {
          method: "POST",
          body: JSON.stringify({ isPublished: !event.isPublished }),
        },
      );
      setEvents((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
    } catch (err) {
      console.error("Event publish error:", err);
      setError("Failed to change publication status. Please try again.");
    }
  };

  const handleDeleteEvent = async () => {
    if (!deletingEvent) return;
    setConfirmBusy(true);
    try {
      await adminFetch(
        `/api/v1/admin/events/${deletingEvent.id}`,
        session?.token ?? "",
        { method: "DELETE" },
      );
      setEvents((prev) => prev.filter((item) => item.id !== deletingEvent.id));
      setDeletingEvent(null);
    } catch (err) {
      console.error("Event delete error:", err);
      setError("Failed to delete the event. Please try again.");
      setDeletingEvent(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const openCreateTicketType = (event: AdminEvent) => {
    setTicketTypeEvent(event);
    setEditingTicketType(null);
    setTicketTypeForm(emptyTicketTypeForm);
  };

  const openEditTicketType = (
    event: AdminEvent,
    ticketType: AdminTicketType,
  ) => {
    setTicketTypeEvent(event);
    setEditingTicketType(ticketType);
    setTicketTypeForm(toTicketTypeForm(ticketType));
  };

  const handleSaveTicketType = async () => {
    if (!ticketTypeEvent) return;
    setSavingTicketType(true);
    try {
      const payload: TicketTypeUpsertPayload = {
        name: ticketTypeForm.name.trim(),
        description: ticketTypeForm.description.trim() || null,
        price: Number(ticketTypeForm.price),
        quantity: Number(ticketTypeForm.quantity),
        maxPerOrder: Number(ticketTypeForm.maxPerOrder),
        salesStartAt: fromLocalInput(ticketTypeForm.salesStartAt),
        salesEndAt: fromLocalInput(ticketTypeForm.salesEndAt),
        isActive: ticketTypeForm.isActive,
      };

      const saved = editingTicketType
        ? await adminFetch<AdminTicketType>(
            `/api/v1/admin/ticket-types/${editingTicketType.id}`,
            session?.token ?? "",
            { method: "PUT", body: JSON.stringify(payload) },
          )
        : await adminFetch<AdminTicketType>(
            `/api/v1/admin/events/${ticketTypeEvent.id}/ticket-types`,
            session?.token ?? "",
            { method: "POST", body: JSON.stringify(payload) },
          );

      setEvents((prev) =>
        prev.map((event) => {
          if (event.id !== ticketTypeEvent.id) return event;
          const ticketTypes = editingTicketType
            ? event.ticketTypes.map((item) =>
                item.id === saved.id ? { ...item, ...saved } : item,
              )
            : [...event.ticketTypes, saved];
          return { ...event, ticketTypes };
        }),
      );
      setTicketTypeEvent(null);
      setEditingTicketType(null);
    } catch (err) {
      console.error("Ticket type save error:", err);
      setError("Failed to save the ticket type. Please try again.");
      setTicketTypeEvent(null);
      setEditingTicketType(null);
    } finally {
      setSavingTicketType(false);
    }
  };

  const handleDeleteTicketType = async () => {
    if (!deletingTicketType) return;
    setConfirmBusy(true);
    try {
      await adminFetch(
        `/api/v1/admin/ticket-types/${deletingTicketType.id}`,
        session?.token ?? "",
        { method: "DELETE" },
      );
      setEvents((prev) =>
        prev.map((event) =>
          event.ticketTypes.some((item) => item.id === deletingTicketType.id)
            ? {
                ...event,
                ticketTypes: event.ticketTypes.filter(
                  (item) => item.id !== deletingTicketType.id,
                ),
              }
            : event,
        ),
      );
      setDeletingTicketType(null);
    } catch (err) {
      console.error("Ticket type delete error:", err);
      setError("Failed to delete the ticket type. Please try again.");
      setDeletingTicketType(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const actionButtonClass =
    "flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50";

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
            Events
          </h1>
          <p className="text-sm text-muted mt-1">
            Create events, publish them to the public site, and manage ticket
            types.
          </p>
        </div>
        {canManage && (
          <button
            onClick={openCreateEvent}
            className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New event
          </button>
        )}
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
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-2">
          <form
            onSubmit={(formEvent) => {
              formEvent.preventDefault();
              handleSearch();
            }}
            className="flex gap-2 flex-1 max-w-md"
          >
            <input
              type="search"
              value={search}
              onChange={(inputEvent) => setSearch(inputEvent.target.value)}
              placeholder="Search events..."
              aria-label="Search events"
              className={`flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold`}
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Search
            </button>
          </form>
          <select
            value={publishedFilter}
            onChange={(selectEvent) => setPublishedFilter(selectEvent.target.value)}
            aria-label="Filter by publication status"
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:border-gold sm:max-w-[180px]"
          >
            <option value="">All events</option>
            <option value="true">Published only</option>
            <option value="false">Unpublished only</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 space-y-3" aria-busy="true" aria-label="Loading events">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            title="No events found"
            message={
              search || publishedFilter
                ? "No events match your filters."
                : canManage
                  ? "Create your first event to get started."
                  : "No events have been created yet."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-gray-100">
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">
                    Starts
                  </th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <Fragment key={event.id}>
                    <tr className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            onClick={() =>
                              setExpandedId(
                                expandedId === event.id ? null : event.id,
                              )
                            }
                            aria-label={
                              expandedId === event.id
                                ? "Hide ticket types"
                                : "Show ticket types"
                            }
                            className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                          >
                            <Ticket className="w-4 h-4 text-muted" />
                          </button>
                          <div className="min-w-0">
                            <p className="font-medium text-ink truncate max-w-xs sm:max-w-sm">
                              {event.title}
                            </p>
                            <p className="text-xs text-muted truncate max-w-xs sm:max-w-sm">
                              {event.ticketingEnabled
                                ? `${event.ticketTypes.length} ticket type${
                                    event.ticketTypes.length === 1 ? "" : "s"
                                  }`
                                : event.venue ?? "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted hidden lg:table-cell">
                        {formatDate(event.startAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge
                            label={event.isPublished ? "Published" : "Draft"}
                            tone={event.isPublished ? "green" : "gray"}
                          />
                          {event.isFeatured && (
                            <StatusBadge label="Featured" tone="amber" />
                          )}
                          {event.ticketingEnabled && (
                            <StatusBadge label="Ticketing" tone="gray" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {canManageTickets && (
                            <button
                              onClick={() => {
                                setExpandedId(event.id);
                                openCreateTicketType(event);
                              }}
                              title="Add ticket type"
                              className={actionButtonClass}
                            >
                              <Ticket className="w-3.5 h-3.5" />
                              Tickets
                            </button>
                          )}
                          {canManage && (
                            <>
                              <button
                                onClick={() => openEditEvent(event)}
                                title="Edit event"
                                className={actionButtonClass}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit
                              </button>
                              <button
                                onClick={() => handleTogglePublish(event)}
                                title={
                                  event.isPublished
                                    ? "Unpublish event"
                                    : "Publish event"
                                }
                                className={actionButtonClass}
                              >
                                <CalendarDays className="w-3.5 h-3.5" />
                                {event.isPublished ? "Unpublish" : "Publish"}
                              </button>
                              <button
                                onClick={() => setDeletingEvent(event)}
                                title="Delete event"
                                className={`${actionButtonClass} hover:bg-red-50 hover:text-red-600`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedId === event.id && (
                      <tr className="bg-gray-50/60">
                        <td colSpan={4} className="px-4 py-4">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm font-semibold text-ink">
                              Ticket types
                            </p>
                            {canManageTickets && (
                              <button
                                onClick={() => openCreateTicketType(event)}
                                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white bg-navy hover:bg-navy/90 transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add ticket type
                              </button>
                            )}
                          </div>
                          {event.ticketTypes.length === 0 ? (
                            <p className="text-sm text-muted">
                              No ticket types yet.
                            </p>
                          ) : (
                            <div className="overflow-x-auto rounded-xl border border-gray-200">
                              <table className="w-full text-sm bg-white">
                                <thead>
                                  <tr className="text-left text-muted border-b border-gray-100">
                                    <th className="px-3 py-2 font-medium">Name</th>
                                    <th className="px-3 py-2 font-medium">Price</th>
                                    <th className="px-3 py-2 font-medium">
                                      Qty
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                      Status
                                    </th>
                                    {canManageTickets && (
                                      <th className="px-3 py-2 font-medium text-right">
                                        Actions
                                      </th>
                                    )}
                                  </tr>
                                </thead>
                                <tbody>
                                  {event.ticketTypes.map((ticketType) => (
                                    <tr
                                      key={ticketType.id}
                                      className="border-b border-gray-50 last:border-0"
                                    >
                                      <td className="px-3 py-2 font-medium text-ink">
                                        {ticketType.name}
                                      </td>
                                      <td className="px-3 py-2 text-muted">
                                        {ticketType.currency}{" "}
                                        {ticketType.price.toFixed(2)}
                                      </td>
                                      <td className="px-3 py-2 text-muted">
                                        {ticketType.quantity}
                                      </td>
                                      <td className="px-3 py-2">
                                        <StatusBadge
                                          label={
                                            ticketType.isActive
                                              ? "Active"
                                              : "Inactive"
                                          }
                                          tone={
                                            ticketType.isActive
                                              ? "green"
                                              : "gray"
                                          }
                                        />
                                      </td>
                                      {canManageTickets && (
                                        <td className="px-3 py-2">
                                          <div className="flex justify-end gap-2">
                                            <button
                                              onClick={() =>
                                                openEditTicketType(
                                                  event,
                                                  ticketType,
                                                )
                                              }
                                              title="Edit ticket type"
                                              className={actionButtonClass}
                                            >
                                              <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              onClick={() =>
                                                setDeletingTicketType(ticketType)
                                              }
                                              title="Delete ticket type"
                                              className={`${actionButtonClass} hover:bg-red-50 hover:text-red-600`}
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </td>
                                      )}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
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

      {/* Event create/edit modal */}
      <CustomModal
        show={showEventModal}
        onHide={() => setShowEventModal(false)}
        size="lg"
        backdrop="static"
      >
        <form
          onSubmit={(formEvent) => {
            formEvent.preventDefault();
            handleSaveEvent();
          }}
          className="p-6"
        >
          <h2 className="font-heading text-xl font-bold text-ink mb-6">
            {editingEvent ? "Edit event" : "New event"}
          </h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="event-title" className={labelClass}>
                Title
              </label>
              <input
                id="event-title"
                required
                value={eventForm.title}
                onChange={(inputEvent) => {
                  const title = inputEvent.target.value;
                  setEventForm((prev) => ({
                    ...prev,
                    title,
                    slug:
                      editingEvent || slugEdited ? prev.slug : slugify(title),
                  }));
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="event-slug" className={labelClass}>
                Slug (used in the public URL)
              </label>
              <input
                id="event-slug"
                value={eventForm.slug}
                onChange={(inputEvent) => {
                  setSlugEdited(true);
                  setEventForm((prev) => ({
                    ...prev,
                    slug: slugify(inputEvent.target.value),
                  }));
                }}
                placeholder="auto-generated from title"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="event-description" className={labelClass}>
                Description
              </label>
              <textarea
                id="event-description"
                rows={4}
                value={eventForm.description}
                onChange={(inputEvent) =>
                  setEventForm((prev) => ({
                    ...prev,
                    description: inputEvent.target.value,
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <span className={labelClass}>Banner image</span>
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <div className="w-full sm:w-56 aspect-video rounded-xl bg-gray-100 overflow-hidden flex-shrink-0">
                  {bannerPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={bannerPreview}
                      alt="Event banner preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted">
                      No banner
                    </div>
                  )}
                </div>
                <div className="flex sm:flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAssetPicker(true)}
                    className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    Choose banner
                  </button>
                  {bannerPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setBannerMediaId(null);
                        setBannerPreview(null);
                      }}
                      className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="event-venue" className={labelClass}>
                  Venue
                </label>
                <input
                  id="event-venue"
                  value={eventForm.venue}
                  onChange={(inputEvent) =>
                    setEventForm((prev) => ({
                      ...prev,
                      venue: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="event-start" className={labelClass}>
                  Starts
                </label>
                <input
                  id="event-start"
                  type="datetime-local"
                  required
                  value={eventForm.startAt}
                  onChange={(inputEvent) =>
                    setEventForm((prev) => ({
                      ...prev,
                      startAt: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="event-end" className={labelClass}>
                  Ends (optional)
                </label>
                <input
                  id="event-end"
                  type="datetime-local"
                  value={eventForm.endAt}
                  onChange={(inputEvent) =>
                    setEventForm((prev) => ({
                      ...prev,
                      endAt: inputEvent.target.value,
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
                  checked={eventForm.isPublished}
                  onChange={(inputEvent) =>
                    setEventForm((prev) => ({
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
                  checked={eventForm.isFeatured}
                  onChange={(inputEvent) =>
                    setEventForm((prev) => ({
                      ...prev,
                      isFeatured: inputEvent.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-gold"
                />
                Featured
              </label>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={eventForm.ticketingEnabled}
                  onChange={(inputEvent) =>
                    setEventForm((prev) => ({
                      ...prev,
                      ticketingEnabled: inputEvent.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-gold"
                />
                Ticketing enabled
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-8">
            <button
              type="button"
              onClick={() => setShowEventModal(false)}
              disabled={savingEvent}
              className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEvent}
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors disabled:opacity-50"
            >
              {savingEvent ? "Saving..." : "Save event"}
            </button>
          </div>
        </form>
      </CustomModal>

      {/* Ticket type create/edit modal */}
      <CustomModal
        show={ticketTypeEvent !== null}
        onHide={() => {
          setTicketTypeEvent(null);
          setEditingTicketType(null);
        }}
        size="lg"
        backdrop="static"
      >
        <form
          onSubmit={(formEvent) => {
            formEvent.preventDefault();
            handleSaveTicketType();
          }}
          className="p-6"
        >
          <h2 className="font-heading text-xl font-bold text-ink mb-2">
            {editingTicketType ? "Edit ticket type" : "New ticket type"}
          </h2>
          <p className="text-sm text-muted mb-6">
            {ticketTypeEvent?.title}
          </p>
          <div className="space-y-4">
            <div>
              <label htmlFor="ticket-name" className={labelClass}>
                Name
              </label>
              <input
                id="ticket-name"
                required
                value={ticketTypeForm.name}
                onChange={(inputEvent) =>
                  setTicketTypeForm((prev) => ({
                    ...prev,
                    name: inputEvent.target.value,
                  }))
                }
                placeholder="e.g. Regular, VIP"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="ticket-description" className={labelClass}>
                Description
              </label>
              <input
                id="ticket-description"
                value={ticketTypeForm.description}
                onChange={(inputEvent) =>
                  setTicketTypeForm((prev) => ({
                    ...prev,
                    description: inputEvent.target.value,
                  }))
                }
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="ticket-price" className={labelClass}>
                  Price (GHS)
                </label>
                <input
                  id="ticket-price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={ticketTypeForm.price}
                  onChange={(inputEvent) =>
                    setTicketTypeForm((prev) => ({
                      ...prev,
                      price: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ticket-quantity" className={labelClass}>
                  Quantity
                </label>
                <input
                  id="ticket-quantity"
                  type="number"
                  min="1"
                  required
                  value={ticketTypeForm.quantity}
                  onChange={(inputEvent) =>
                    setTicketTypeForm((prev) => ({
                      ...prev,
                      quantity: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ticket-max" className={labelClass}>
                  Max per order
                </label>
                <input
                  id="ticket-max"
                  type="number"
                  min="1"
                  required
                  value={ticketTypeForm.maxPerOrder}
                  onChange={(inputEvent) =>
                    setTicketTypeForm((prev) => ({
                      ...prev,
                      maxPerOrder: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ticket-sales-start" className={labelClass}>
                  Sales start (optional)
                </label>
                <input
                  id="ticket-sales-start"
                  type="datetime-local"
                  value={ticketTypeForm.salesStartAt}
                  onChange={(inputEvent) =>
                    setTicketTypeForm((prev) => ({
                      ...prev,
                      salesStartAt: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ticket-sales-end" className={labelClass}>
                  Sales end (optional)
                </label>
                <input
                  id="ticket-sales-end"
                  type="datetime-local"
                  value={ticketTypeForm.salesEndAt}
                  onChange={(inputEvent) =>
                    setTicketTypeForm((prev) => ({
                      ...prev,
                      salesEndAt: inputEvent.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink pt-1">
              <input
                type="checkbox"
                checked={ticketTypeForm.isActive}
                onChange={(inputEvent) =>
                  setTicketTypeForm((prev) => ({
                    ...prev,
                    isActive: inputEvent.target.checked,
                  }))
                }
                className="w-4 h-4 accent-gold"
              />
              Active (on sale)
            </label>
          </div>
          <div className="flex justify-end gap-3 mt-8">
            <button
              type="button"
              onClick={() => {
                setTicketTypeEvent(null);
                setEditingTicketType(null);
              }}
              disabled={savingTicketType}
              className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingTicketType}
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-navy hover:bg-navy/90 transition-colors disabled:opacity-50"
            >
              {savingTicketType ? "Saving..." : "Save ticket type"}
            </button>
          </div>
        </form>
      </CustomModal>

      {/* Banner asset picker */}
      <AssetPickerModal
        show={showAssetPicker}
        onHide={() => setShowAssetPicker(false)}
        token={session?.token ?? ""}
        onSelect={(asset) => {
          setBannerMediaId(asset.id);
          setBannerPreview(asset.url);
          setShowAssetPicker(false);
        }}
      />

      <ConfirmDialog
        show={deletingEvent !== null}
        onHide={() => setDeletingEvent(null)}
        title="Delete event"
        message={`Delete "${deletingEvent?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={confirmBusy}
        onConfirm={handleDeleteEvent}
      />

      <ConfirmDialog
        show={deletingTicketType !== null}
        onHide={() => setDeletingTicketType(null)}
        title="Delete ticket type"
        message={`Delete "${deletingTicketType?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={confirmBusy}
        onConfirm={handleDeleteTicketType}
      />
    </div>
  );
};

export default EventsAdmin;
