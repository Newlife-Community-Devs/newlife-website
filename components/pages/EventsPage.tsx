import Link from "next/link";
import { API_BASE_URL } from "@/constants";
import EmptyState from "@/components/ui/admin/EmptyState";
import type { PublicEvent } from "@/models";

const PAGE_SIZE = 12;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

const formatRange = (startIso: string, endIso: string | null) => {
  const start = formatDate(startIso);
  if (!endIso) return `${start}, ${formatTime(startIso)}`;
  const sameDay = new Date(startIso).toDateString() === new Date(endIso).toDateString();
  return sameDay
    ? `${start}, ${formatTime(startIso)} – ${formatTime(endIso)}`
    : `${start} – ${formatDate(endIso)}`;
};

const EventsPage = async ({ page: pageParam }: { page?: string }) => {
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);

  let events: PublicEvent[] = [];
  let totalPages = 0;
  let currentPage = page;
  let loadError = false;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/events?page=${page}&pageSize=${PAGE_SIZE}`,
      { next: { revalidate: 300 } },
    );
    if (response.ok) {
      const data = (await response.json()) as {
        items: PublicEvent[];
        page: number;
        totalPages: number;
      };
      events = data.items;
      totalPages = data.totalPages;
      currentPage = data.page;
    } else {
      loadError = true;
    }
  } catch {
    loadError = true;
  }

  return (
    <section className="w-full bg-[rgba(255,215,0,0.04)] py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-heading text-[clamp(1.75rem,4vw,3rem)] font-bold text-ink text-center mb-3">
          Events
        </h2>
        <p className="text-base sm:text-lg md:text-xl text-body text-center mb-10 sm:mb-12 max-w-3xl mx-auto">
          Gather with us — see what&apos;s coming up at Newlife.
        </p>

        {loadError && (
          <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-muted">
            Events are unavailable right now. Please check back shortly.
          </div>
        )}

        {!loadError && events.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-2xl">
            <EmptyState
              title="No upcoming events"
              message="New events will appear here once they are announced."
            />
          </div>
        )}

        {!loadError && events.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {events.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.slug}`}
                  className="group bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow"
                >
                  <div className="aspect-video bg-gradient-to-br from-[#24195D] to-[#D62828] overflow-hidden relative">
                    {event.bannerUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={event.bannerUrl}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-heading text-3xl font-bold text-white/80">
                        NLCBC
                      </div>
                    )}
                    {event.isFeatured && (
                      <span className="absolute top-3 left-3 bg-gold text-body text-xs font-bold rounded-full px-3 py-1">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="p-5 sm:p-6 flex flex-col gap-2">
                    <h3 className="font-heading text-lg sm:text-xl font-bold text-ink leading-tight group-hover:text-gold-hover transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-sm text-muted">
                      {formatRange(event.startAt, event.endAt)}
                    </p>
                    {event.venue && (
                      <p className="text-sm text-muted">{event.venue}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="flex items-center justify-center gap-4 pt-10"
                aria-label="Events pagination"
              >
                {currentPage > 1 && (
                  <Link
                    href={`/events?page=${currentPage - 1}`}
                    className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    Previous
                  </Link>
                )}
                <span className="text-sm text-muted">
                  Page {currentPage} of {totalPages}
                </span>
                {currentPage < totalPages && (
                  <Link
                    href={`/events?page=${currentPage + 1}`}
                    className="rounded-xl px-4 py-2 text-sm font-medium text-ink bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    Next
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default EventsPage;
