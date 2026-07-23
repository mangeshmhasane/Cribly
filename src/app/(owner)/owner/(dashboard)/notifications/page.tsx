import { redirect } from "next/navigation";
import { NotificationCenter } from "@/features/notifications/components/notification-center";
import {
  markAllOwnerNotificationsRead,
  markOwnerNotificationRead,
  updateOwnerNotificationPreferences,
} from "@/features/notifications/actions";
import { getOwnerNotificationCenterData } from "@/features/notifications/queries";

export default async function OwnerNotificationsPage() {
  const data = await getOwnerNotificationCenterData();

  if (!data) {
    redirect("/owner/login");
  }

  return (
    <NotificationCenter
      title="Owner notification center"
      description="Track payment reminders, plan alerts, listing decisions, KYC updates, lead alerts, and visit updates in one place."
      notifications={data.notifications}
      unreadCount={data.unreadCount}
      preference={data.preference}
      readField="ownerReadAt"
      markOneAction={markOwnerNotificationRead}
      markAllAction={markAllOwnerNotificationsRead}
      preferenceAction={updateOwnerNotificationPreferences}
    />
  );
}
