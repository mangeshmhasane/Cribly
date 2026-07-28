import { notFound, redirect } from "next/navigation";
import { SupportTicketDetail } from "@/features/support/components/support-ticket-detail";
import {
  addAdminSupportReply,
  updateAdminSupportTicket,
} from "@/features/support/actions";
import { getAdminSupportTicketDetail } from "@/features/support/queries";

type AdminSupportTicketPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function AdminSupportTicketPage({
  params,
}: AdminSupportTicketPageProps) {
  const { id } = await params;
  const data = await getAdminSupportTicketDetail(id);

  if (!data) {
    redirect("/admin/login");
  }

  if (!data.ticket) {
    notFound();
  }

  return (
    <SupportTicketDetail
      ticket={data.ticket}
      backHref="/admin/modules/support"
      replyAction={addAdminSupportReply}
      adminUpdateAction={updateAdminSupportTicket}
      admins={data.admins}
      viewer="admin"
    />
  );
}
