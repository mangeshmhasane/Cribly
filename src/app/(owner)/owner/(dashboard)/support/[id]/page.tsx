import { notFound, redirect } from "next/navigation";
import { SupportTicketDetail } from "@/features/support/components/support-ticket-detail";
import { addOwnerSupportReply } from "@/features/support/actions";
import { getOwnerSupportTicketDetail } from "@/features/support/queries";

type OwnerSupportTicketPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function OwnerSupportTicketPage({
  params,
}: OwnerSupportTicketPageProps) {
  const { id } = await params;
  const data = await getOwnerSupportTicketDetail(id);

  if (!data) {
    redirect("/owner/login");
  }

  if (!data.ticket) {
    notFound();
  }

  return (
    <SupportTicketDetail
      ticket={data.ticket}
      backHref="/owner/support"
      replyAction={addOwnerSupportReply}
      viewer="owner"
    />
  );
}
