import { LoginForm } from "@/features/auth/components/login-form";
import { loginOwnerAction } from "@/features/auth/actions";

export default function OwnerLoginPage() {
  return (
    <LoginForm
      title="Owner login"
      description="Sign in to manage PG listings and leads."
      emailHint="ravi.owner@pgfinder.local"
      action={loginOwnerAction}
    />
  );
}
