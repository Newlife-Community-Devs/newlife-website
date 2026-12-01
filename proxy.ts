import { withAuth } from "next-auth/middleware";

export default withAuth;

export const config = {
  matcher: [
    "/admin/dashboard",
    "/admin/prayer-wall",
    "/admin/sermons",
    "/admin/events",
    "/admin/announcements",
    "/admin/media",
  ],
};
