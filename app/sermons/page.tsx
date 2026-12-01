import type { Metadata } from "next";
import SermonsPage from "@/components/pages/SermonsPage";

export const metadata: Metadata = {
  title: "Sermons | Newlife Community Baptist Church",
  description:
    "Listen to sermons and messages from Newlife Community Baptist Church.",
};

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) => {
  const { page } = await searchParams;
  return <SermonsPage page={page} />;
};

export default Page;
