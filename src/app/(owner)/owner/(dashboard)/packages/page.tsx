import { redirect } from "next/navigation";

export default function OwnerPackagesRedirectPage() {
  redirect("/owner/subscription");
}
