import Link from "next/link";
import { API_BASE_URL } from "@/constants";
import EmptyState from "@/components/ui/admin/EmptyState";
import type { PagedResult, SermonListItem } from "@/models";

const PAGE_SIZE = 12;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const formatDuration = (seconds: number | null) => {
  if (!seconds) return null;
  const minutes = Math.round(seconds / 60);
  return `${minutes} min`;
};

const SermonsPage = async ({ page: pageParam }: { page?: string }) => {
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);

  let data: PagedResult<SermonListItem> | null = null;
  let loadError = false;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/sermons?page=${page}&pageSize=${PAGE_SIZE}`,
      { next: { revalidate: 300 } },
    );
    if (response.ok) {
      data = (await response.json()) as PagedResult<SermonListItem>;
    } else {
      loadError = true;
    }
  } catch {
    loadError = true;
  }

  const sermons = data?.items ?? [];
  const totalPages = data?.totalPages ?? 0;
  const currentPage = data?.page ?? page;

  return (
    <section className="w-full bg-[rgba(255,215,0,0.04)] py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-heading text-[clamp(1.75rem,4vw,3rem)] font-bold text-ink text-center mb-3">
          Sermons
        </h2>
        <p className="text-base sm:text-lg md:text-xl text-body text-center mb-10 sm:mb-12 max-w-3xl mx-auto">
          Catch up on messages from Newlife — listen online, anytime.
        </p>

        {loadError && (
          <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-muted">
            Sermons are unavailable right now. Please check back shortly.
          </div>
        )}

        {!loadError && sermons.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-2xl">
            <EmptyState
              title="No sermons published yet"
              message="Sermons will appear here once episodes are published from the podcast feed."
            />
          </div>
        )}

        {!loadError && sermons.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {sermons.map((sermon) => (
                <article
                  key={sermon.id}
                  className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-gray-100 overflow-hidden">
                    {sermon.artworkUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={sermon.artworkUrl}
                        alt={sermon.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-heading text-3xl font-bold text-gray-300">
                        NLCBC
                      </div>
                    )}
                  </div>
                  <div className="p-5 sm:p-6 flex flex-col gap-3 flex-1">
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <span>{formatDate(sermon.publishedAt)}</span>
                      {formatDuration(sermon.durationSeconds) && (
                        <>
                          <span aria-hidden="true">•</span>
                          <span>{formatDuration(sermon.durationSeconds)}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-heading text-lg sm:text-xl font-bold text-ink leading-tight">
                      {sermon.title}
                    </h3>
                    {sermon.summary && (
                      <p className="text-sm text-body leading-relaxed line-clamp-3">
                        {sermon.summary}
                      </p>
                    )}
                    <div className="mt-auto pt-2">
                      <audio
                        controls
                        preload="none"
                        src={sermon.audioUrl}
                        className="w-full"
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="flex items-center justify-center gap-4 pt-10"
                aria-label="Sermons pagination"
              >
                {currentPage > 1 && (
                  <Link
                    href={`/sermons?page=${currentPage - 1}`}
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
                    href={`/sermons?page=${currentPage + 1}`}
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

export default SermonsPage;
