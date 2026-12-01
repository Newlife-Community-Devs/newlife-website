import type { Metadata } from "next";
import EventsPage from "@/components/pages/EventsPage";

export const metadata: Metadata = {
  title: "Events | Newlife Community Baptist Church",
  description:
    "Upcoming events and gatherings at Newlife Community Baptist Church.",
};

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) => {
  const { page } = await searchParams;
  return <EventsPage page={page} />;
};

export default Page;
