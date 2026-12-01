import type { Metadata } from "next";
import EventDetail from "@/components/pages/EventDetail";
import { API_BASE_URL } from "@/constants";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export const generateMetadata = async ({
  params,
}: EventDetailPageProps): Promise<Metadata> => {
  const { slug } = await params;
  let title = "Event | Newlife Community Baptist Church";

  if (/^[a-z0-9-]+$/i.test(slug)) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/events/${encodeURIComponent(slug)}`,
        { next: { revalidate: 300 } },
      );
      if (response.ok) {
        const event = (await response.json()) as { title: string };
        title = `${event.title} | Newlife Community Baptist Church`;
      }
    } catch {
      // keep the default title
    }
  }

  return { title };
};

const Page = async ({ params }: EventDetailPageProps) => {
  const { slug } = await params;
  return <EventDetail slug={slug} />;
};

export default Page;
