import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

type AdminLoginPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

const errorMessages: Record<string, string> = {
  missing: "Enter email and password.",
  invalid: "Invalid admin email or password.",
};

export default async function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  const admin = await getCurrentAdminUser();
  const error = (await searchParams)?.error;

  if (admin) {
    redirect("/admin/dashboard");
  }

  return (
    <LoginForm
      title="Admin login"
      description="Sign in to review properties and monitor leads."
      emailHint="Enter your email"
      passwordHint="Enter your password"
      initialMessage={error ? errorMessages[error] : undefined}
      submitPath="/admin/login/submit"
    />
  );
}
