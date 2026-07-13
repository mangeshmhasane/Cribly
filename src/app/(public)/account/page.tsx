import { redirect } from "next/navigation";
import { AccountProfileForm } from "@/features/public/account/components/account-profile-form";
import { getUserProfileCompletion } from "@/features/public/account/profile-completion";
import { getCurrentUser } from "@/server/auth/current-user";

export const dynamic = "force-dynamic";

type AccountPageProps = {
  searchParams: Promise<{
    saved?: string;
    error?: string;
  }>;
};

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  const params = await searchParams;
  const completionPercent = getUserProfileCompletion(user);

  return (
    <AccountProfileForm
      user={user}
      completionPercent={completionPercent}
      saved={params.saved === "1"}
      error={params.error ? decodeURIComponent(params.error) : undefined}
    />
  );
}
