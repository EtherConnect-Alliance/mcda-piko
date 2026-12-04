import { redirect } from "next/navigation";

export default function AdminTaxonomyRedirect() {
  redirect("/dashboard/admin/settings?tab=taxonomy");
}
