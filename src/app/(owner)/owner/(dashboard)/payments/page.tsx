import { redirect } from "next/navigation";

export default function OwnerPaymentsRedirectPage() {
  redirect("/owner/subscription");
}
