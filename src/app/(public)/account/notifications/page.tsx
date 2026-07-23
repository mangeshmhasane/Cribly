import { redirect } from "next/navigation";
import { NotificationCenter } from "@/features/notifications/components/notification-center";
import {
  markAllUserNotificationsRead,
  markUserNotificationRead,
  updateUserNotificationPreferences,
} from "@/features/notifications/actions";
import { getUserNotificationCenterData } from "@/features/notifications/queries";

export default async function AccountNotificationsPage() {
  const data = await getUserNotificationCenterData();

  if (!data) {
    redirect("/");
  }

  return (
    <NotificationCenter
      title="My notifications"
      description="See callback updates, Request PG tracking, visit updates, saved PG alerts, and important CRIBLY messages."
      notifications={data.notifications}
      unreadCount={data.unreadCount}
      preference={data.preference}
      readField="userReadAt"
      markOneAction={markUserNotificationRead}
      markAllAction={markAllUserNotificationsRead}
      preferenceAction={updateUserNotificationPreferences}
    />
  );
}
