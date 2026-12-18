import { redirect } from "next/navigation";

/** V3.1 workspace selector → roles are switched from the account menu / account page (V3.2). */
export default function WorkspacesPage() {
  redirect("/account#roles");
}
