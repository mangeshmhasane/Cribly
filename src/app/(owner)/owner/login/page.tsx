import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

type OwnerLoginPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

const errorMessages: Record<string, string> = {
  missing: "Enter email and password.",
  invalid: "Invalid owner email or password.",
};

export default async function OwnerLoginPage({ searchParams }: OwnerLoginPageProps) {
  const owner = await getCurrentOwnerProfile();
  const error = (await searchParams)?.error;

  if (owner) {
    redirect("/owner/dashboard");
  }

  return (
    <LoginForm
      title="Owner login"
      description="Sign in to manage PG listings and leads."
      emailHint="Enter your email"
      passwordHint="Enter your password"
      initialMessage={error ? errorMessages[error] : undefined}
      secondaryLink={{
        href: "/owner/signup",
        label: "Create a new owner account",
      }}
      submitPath="/owner/login/submit"
    />
  );
}
