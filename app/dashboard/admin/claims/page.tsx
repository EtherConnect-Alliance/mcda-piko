import { redirect } from "next/navigation";

export default function AdminClaimsRedirect() {
  redirect("/dashboard/admin/projects?tab=claims");
}
