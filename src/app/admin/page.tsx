import { redirect } from "next/navigation";
import { ADMIN_HOME } from "@/data/navigation";
import { requireAdmin } from "@/lib/auth";

export default async function AdminDashboard() {
  // Layouts are not re-rendered for every request, so each page checks the session.
  await requireAdmin();
  redirect(ADMIN_HOME);
}
