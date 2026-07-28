import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { loginAdminAction } from "@/features/auth/actions";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

export default async function AdminLoginPage() {
  const admin = await getCurrentAdminUser();

  if (admin) {
    redirect("/admin/dashboard");
  }

  return (
    <LoginForm
      title="Admin login"
      description="Sign in to review properties and monitor leads."
      emailHint="admin@cribly.in"
      passwordHint="empire@123"
      action={loginAdminAction}
    />
  );
}
