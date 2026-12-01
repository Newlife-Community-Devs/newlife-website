import type { Metadata } from "next";
import AnnouncementsPage from "@/components/pages/AnnouncementsPage";

export const metadata: Metadata = {
  title: "Announcements | Newlife Community Baptist Church",
  description:
    "Latest news and announcements from Newlife Community Baptist Church.",
};

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) => {
  const { page } = await searchParams;
  return <AnnouncementsPage page={page} />;
};

export default Page;
