import { signupOwnerAction } from "@/features/auth/actions";
import { OwnerSignupForm } from "@/features/auth/components/owner-signup-form";

export default function OwnerSignupPage() {
  return <OwnerSignupForm action={signupOwnerAction} />;
}
