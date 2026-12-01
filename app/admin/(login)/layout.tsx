import React from "react";
import { getUserSession } from "@/services/auth";
import { redirect, RedirectType } from "next/navigation";

const ADMIN_ROLES = ["Admin", "ContentEditor", "EventManager"];

export default async function layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getUserSession();
  // Only bounce authenticated admins to the dashboard; a signed-in
  // non-admin must stay here or the dashboard layout would bounce them
  // back and loop forever.
  if (
    session?.email &&
    session.roles?.some((role) => ADMIN_ROLES.includes(role))
  ) {
    redirect("/admin/dashboard", RedirectType.replace);
  }
  return <>{children}</>;
}

