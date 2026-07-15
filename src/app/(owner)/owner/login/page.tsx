import { LoginForm } from "@/features/auth/components/login-form";
import { loginOwnerAction } from "@/features/auth/actions";

export default function OwnerLoginPage() {
  return (
    <LoginForm
      title="Owner login"
      description="Sign in to manage PG listings and leads."
      emailHint="owner1@cribly.in"
      passwordHint="owner1@123"
      secondaryLink={{
        href: "/owner/signup",
        label: "Create a new owner account",
      }}
      action={loginOwnerAction}
    />
  );
}
