import Link from "next/link";
import { notFound } from "next/navigation";
import { API_BASE_URL } from "@/constants";
import StatusBadge from "@/components/ui/admin/StatusBadge";
import type { PublicEvent, PublicTicketType } from "@/models";

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// Event slugs are generated as lowercase letters, digits and dashes.
// Anything else can never match a real event, and rejecting it prevents
// path or query manipulation via decoded URL segments.
const isValidSlug = (slug: string) => /^[a-z0-9-]+$/i.test(slug);

const EventDetail = async ({ slug }: { slug: string }) => {
  if (!isValidSlug(slug)) {
    notFound();
  }

  const encodedSlug = encodeURIComponent(slug);
  let event: PublicEvent | null = null;
  let ticketTypes: PublicTicketType[] = [];
  let loadError = false;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/events/${encodedSlug}`,
      { next: { revalidate: 300 } },
    );
    if (response.ok) {
      event = (await response.json()) as PublicEvent;
    }
  } catch {
    loadError = true;
  }

  if (event?.ticketingEnabled) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/events/${encodedSlug}/ticket-types`,
        { next: { revalidate: 300 } },
      );
      if (response.ok) {
        ticketTypes = (await response.json()) as PublicTicketType[];
      }
    } catch {
      // ticket info is optional; ignore failures
    }
  }

  if (!loadError && !event) {
    notFound();
  }

  return (
    <section className="w-full bg-[rgba(255,215,0,0.04)] py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink mb-6 transition-colors"
        >
          ← Back to events
        </Link>

        {loadError && (
          <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-muted">
            This event is unavailable right now. Please check back shortly.
          </div>
        )}

        {!loadError && event && (
          <article className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="aspect-video bg-gradient-to-br from-[#24195D] to-[#D62828] relative">
              {event.bannerUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.bannerUrl}
                  alt={event.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-heading text-4xl font-bold text-white/80">
                  NLCBC
                </div>
              )}
              {event.isFeatured && (
                <span className="absolute top-4 left-4 bg-gold text-body text-xs font-bold rounded-full px-3 py-1">
                  Featured
                </span>
              )}
            </div>

            <div className="p-6 sm:p-10">
              <h1 className="font-heading text-2xl sm:text-4xl font-bold text-ink mb-4">
                {event.title}
              </h1>

              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-8 gap-y-2 text-sm text-muted mb-8">
                <span>
                  <strong className="text-ink font-semibold">Starts:</strong>{" "}
                  {formatDateTime(event.startAt)}
                </span>
                {event.endAt && (
                  <span>
                    <strong className="text-ink font-semibold">Ends:</strong>{" "}
                    {formatDateTime(event.endAt)}
                  </span>
                )}
                {event.venue && (
                  <span>
                    <strong className="text-ink font-semibold">Venue:</strong>{" "}
                    {event.venue}
                  </span>
                )}
              </div>

              {event.description && (
                <p className="text-base text-body leading-relaxed whitespace-pre-line mb-10">
                  {event.description}
                </p>
              )}

              {event.ticketingEnabled && (
                <div>
                  <h2 className="font-heading text-xl font-bold text-ink mb-4">
                    Tickets
                  </h2>
                  {ticketTypes.length === 0 ? (
                    <p className="text-sm text-muted">
                      Ticket information will be available soon.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-muted border-b border-gray-100 bg-gray-50/60">
                            <th className="px-4 py-3 font-medium">Type</th>
                            <th className="px-4 py-3 font-medium">Price</th>
                            <th className="px-4 py-3 font-medium">
                              Remaining
                            </th>
                            <th className="px-4 py-3 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ticketTypes.map((ticketType) => (
                            <tr
                              key={ticketType.id}
                              className="border-b border-gray-50 last:border-0"
                            >
                              <td className="px-4 py-3">
                                <p className="font-medium text-ink">
                                  {ticketType.name}
                                </p>
                                {ticketType.description && (
                                  <p className="text-xs text-muted">
                                    {ticketType.description}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3 text-muted">
                                {ticketType.currency}{" "}
                                {ticketType.price.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-muted">
                                {ticketType.remaining}
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  label={
                                    ticketType.isOnSale ? "On sale" : "Not on sale"
                                  }
                                  tone={ticketType.isOnSale ? "green" : "gray"}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
        </article>
      )}
      </div>
    </section>
  );
};

export default EventDetail;
