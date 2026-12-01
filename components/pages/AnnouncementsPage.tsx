import Link from "next/link";
import { Pin } from "lucide-react";
import { API_BASE_URL } from "@/constants";
import EmptyState from "@/components/ui/admin/EmptyState";
import type { Announcement, PagedResult } from "@/models";

const PAGE_SIZE = 12;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const AnnouncementsPage = async ({ page: pageParam }: { page?: string }) => {
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);

  let announcements: Announcement[] = [];
  let totalPages = 0;
  let currentPage = page;
  let loadError = false;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/announcements?page=${page}&pageSize=${PAGE_SIZE}`,
      { next: { revalidate: 300 } },
    );
    if (response.ok) {
      const data = (await response.json()) as PagedResult<Announcement>;
      announcements = data.items;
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
      <div className="max-w-4xl mx-auto">
        <h2 className="font-heading text-[clamp(1.75rem,4vw,3rem)] font-bold text-ink text-center mb-3">
          Announcements
        </h2>
        <p className="text-base sm:text-lg md:text-xl text-body text-center mb-10 sm:mb-12 max-w-3xl mx-auto">
          Stay up to date with what&apos;s happening at Newlife.
        </p>

        {loadError && (
          <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-muted">
            Announcements are unavailable right now. Please check back shortly.
          </div>
        )}

        {!loadError && announcements.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-2xl">
            <EmptyState
              title="No announcements right now"
              message="New announcements will appear here once they are published."
            />
          </div>
        )}

        {!loadError && announcements.length > 0 && (
          <>
            <div className="space-y-6">
              {announcements.map((announcement) => (
                <article
                  key={announcement.id}
                  className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    {announcement.isPinned && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-gold-hover">
                        <Pin className="w-3 h-3" />
                        Pinned
                      </span>
                    )}
                    <span className="text-xs text-muted">
                      Published{" "}
                      {announcement.publishAt
                        ? formatDate(announcement.publishAt)
                        : formatDate(announcement.createdAt)}
                    </span>
                  </div>
                  <h3 className="font-heading text-xl sm:text-2xl font-bold text-ink mb-3">
                    {announcement.title}
                  </h3>
                  <p className="text-sm sm:text-base text-body leading-relaxed whitespace-pre-line">
                    {announcement.body}
                  </p>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="flex items-center justify-center gap-4 pt-10"
                aria-label="Announcements pagination"
              >
                {currentPage > 1 && (
                  <Link
                    href={`/announcements?page=${currentPage - 1}`}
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
                    href={`/announcements?page=${currentPage + 1}`}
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

export default AnnouncementsPage;
