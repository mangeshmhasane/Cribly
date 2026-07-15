import { LoginForm } from "@/features/auth/components/login-form";
import { loginAdminAction } from "@/features/auth/actions";

export default function AdminLoginPage() {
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
