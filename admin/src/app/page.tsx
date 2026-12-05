import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/rbac";

export default async function AdminRootPage() {
  const auth = await getAuthContext();
  if (!auth.configured || auth.profile?.role === "admin") {
    redirect("/admin");
  }
  redirect("/auth/login?redirect=/admin");
}
