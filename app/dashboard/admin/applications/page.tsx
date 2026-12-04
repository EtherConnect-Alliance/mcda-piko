import { redirect } from "next/navigation";

export default function AdminApplicationsRedirect() {
  redirect("/dashboard/admin/users?tab=applications");
}
