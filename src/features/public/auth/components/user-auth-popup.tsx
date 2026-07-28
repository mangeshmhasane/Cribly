"use client";

import {
  CheckCircle2,
  KeyRound,
  MessageCircle,
  MessageSquareText,
  Phone,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, type ReactNode } from "react";
import { CriblyLogo } from "@/components/brand/cribly-logo";
import {
  completeUserProfileAction,
  requestUserOtpAction,
  type UserOtpAuthState,
  verifyUserOtpAction,
} from "@/features/public/auth/actions";
import { Button } from "@/components/ui/button";

type UserAuthPopupProps = {
  isOpen: boolean;
  onClose: () => void;
};

const initialState: UserOtpAuthState = {
  step: "mobile",
};

function onlyDigits(value: string, maxLength: number) {
  return value.replace(/\D/g, "").slice(0, maxLength);
}

function isValidMobile(value: string) {
  return /^[6-9]\d{9}$/.test(value);
}

export function UserAuthPopup({ isOpen, onClose }: UserAuthPopupProps) {
  const [otpState, requestOtp, isRequestingOtp] = useActionState(
    requestUserOtpAction,
    initialState,
  );
  const [verifyState, verifyOtp, isVerifyingOtp] = useActionState(
    verifyUserOtpAction,
    initialState,
  );
  const [profileState, completeProfile, isCompletingProfile] = useActionState(
    completeUserProfileAction,
    initialState,
  );

  const activeState = useMemo(() => {
    if (profileState.step !== "mobile") {
      return profileState;
    }

    if (verifyState.step !== "mobile") {
      return verifyState;
    }

    return otpState;
  }, [otpState, profileState, verifyState]);

  const phone = activeState.phone || otpState.phone || verifyState.phone || "";

  useEffect(() => {
    if (activeState.step === "authenticated") {
      const timer = window.setTimeout(() => {
        window.location.reload();
      }, 700);

      return () => window.clearTimeout(timer);
    }
  }, [activeState.step]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 px-4">
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border bg-background p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Close login popup"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 pr-8">
          <CriblyLogo showTagline />
        </div>

        {activeState.step === "mobile" ? (
          <MobileStep
            action={requestOtp}
            message={activeState.message}
            isPending={isRequestingOtp}
          />
        ) : null}

        {activeState.step === "otp" ? (
          <OtpStep
            phone={phone}
            message={activeState.message}
            verifyAction={verifyOtp}
            resendAction={requestOtp}
            isVerifying={isVerifyingOtp}
            isResending={isRequestingOtp}
          />
        ) : null}

        {activeState.step === "profile" ? (
          <ProfileStep
            phone={phone}
            message={activeState.message}
            action={completeProfile}
            isPending={isCompletingProfile}
          />
        ) : null}

        {activeState.step === "authenticated" ? (
          <StepShell
            icon={CheckCircle2}
            eyebrow="Success"
            title="You are logged in"
            description="You can now continue browsing verified PGs."
          />
        ) : null}
      </div>
    </div>
  );
}

function StepShell({
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-normal text-muted-foreground">
            {eyebrow}
          </p>
          <h3 className="mt-1 text-lg font-semibold tracking-normal">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function MobileStep({
  action,
  message,
  isPending,
}: {
  action: (formData: FormData) => void;
  message?: string;
  isPending: boolean;
}) {
  const [phone, setPhone] = useState("");
  const [hasAcceptedPolicies, setHasAcceptedPolicies] = useState(false);
  const canContinue = isValidMobile(phone) && hasAcceptedPolicies;
  const showPhoneError = phone.length > 0 && !isValidMobile(phone);

  return (
    <div className="grid gap-5">
      <h3 className="text-lg font-semibold tracking-normal">Login / Signup</h3>
      <form action={action} className="grid gap-4">
        <label className="grid gap-2 text-sm font-medium">
          Mobile number
          <span className="relative">
            <Phone
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              name="phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(onlyDigits(event.target.value, 10))}
              inputMode="numeric"
              autoComplete="tel"
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              placeholder="9876543210"
              className="h-11 w-full rounded-md border bg-background pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </span>
        </label>
        {showPhoneError ? (
          <p className="text-xs text-destructive">Enter a valid 10 digit mobile number.</p>
        ) : null}
        <label className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <input
            type="checkbox"
            checked={hasAcceptedPolicies}
            onChange={(event) => setHasAcceptedPolicies(event.currentTarget.checked)}
            className="mt-1 h-4 w-4 shrink-0"
            required
          />
          <span>
            I agree to the CRIBLY{" "}
            <Link
              href="/user-agreement"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground hover:underline"
            >
              User Agreement
            </Link>
            ,{" "}
            <Link
              href="/terms"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground hover:underline"
            >
              Terms
            </Link>
            ,{" "}
            <Link
              href="/privacy-policy"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <input type="hidden" name="channel" value="SMS" />
        {message ? <p className="text-sm text-destructive">{message}</p> : null}
        <Button
          type="submit"
          disabled={isPending || !canContinue}
          className="h-11 bg-[#5427ff] text-white hover:bg-[#4520dc]"
        >
          {isPending ? "Sending OTP..." : "Continue"}
        </Button>
      </form>
    </div>
  );
}

function OtpStep({
  phone,
  message,
  verifyAction,
  resendAction,
  isVerifying,
  isResending,
}: {
  phone: string;
  message?: string;
  verifyAction: (formData: FormData) => void;
  resendAction: (formData: FormData) => void;
  isVerifying: boolean;
  isResending: boolean;
}) {
  const [otp, setOtp] = useState("");
  const [resendSeconds, setResendSeconds] = useState(30);

  useEffect(() => {
    if (resendSeconds <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setResendSeconds((currentSeconds) => Math.max(currentSeconds - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  function restartResendTimer() {
    setResendSeconds(30);
  }

  return (
    <StepShell
      icon={KeyRound}
      eyebrow="Verify OTP"
      title="Enter the OTP"
      description={`We sent an OTP to ${phone}. Use 123456 for local testing.`}
    >
      <form action={verifyAction} className="grid gap-4">
        <input type="hidden" name="phone" value={phone} />
        <label className="grid gap-2 text-sm font-medium">
          OTP
          <input
            name="otp"
            value={otp}
            onChange={(event) => setOtp(onlyDigits(event.target.value, 6))}
            inputMode="numeric"
            maxLength={6}
            pattern="[0-9]{6}"
            placeholder="123456"
            className="h-12 rounded-md border bg-background px-3 text-center text-lg font-semibold tracking-[0.35em] outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </label>
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        <Button type="submit" disabled={isVerifying || otp.length !== 6} className="h-11">
          {isVerifying ? "Verifying..." : "Verify OTP"}
        </Button>
      </form>

      {resendSeconds > 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          You can request a new OTP in {resendSeconds}s.
        </p>
      ) : (
        <div className="grid gap-3 rounded-md border bg-muted/30 p-3">
          <p className="text-center text-sm font-medium">Didn&apos;t get the OTP?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <form action={resendAction} onSubmit={restartResendTimer}>
              <input type="hidden" name="phone" value={phone} />
              <input type="hidden" name="channel" value="SMS" />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={isResending}
              >
                <MessageSquareText className="h-4 w-4" />
                Resend by SMS
              </Button>
            </form>
            <form action={resendAction} onSubmit={restartResendTimer}>
              <input type="hidden" name="phone" value={phone} />
              <input type="hidden" name="channel" value="WHATSAPP" />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={isResending}
              >
                <MessageCircle className="h-4 w-4" />
                Resend on WhatsApp
              </Button>
            </form>
          </div>
        </div>
      )}
    </StepShell>
  );
}

function ProfileStep({
  phone,
  message,
  action,
  isPending,
}: {
  phone: string;
  message?: string;
  action: (formData: FormData) => void;
  isPending: boolean;
}) {
  return (
    <StepShell
      icon={UserRound}
      eyebrow="Complete profile"
      title="Tell us your name"
      description="Your mobile number is verified. This is needed only for new users."
    >
      <form action={action} className="grid gap-4">
        <input type="hidden" name="phone" value={phone} />
        <label className="grid gap-2 text-sm font-medium">
          First name
          <input
            name="firstName"
            className="h-11 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Last name
          <input
            name="lastName"
            className="h-11 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </label>
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        <Button type="submit" disabled={isPending} className="h-11">
          {isPending ? "Saving..." : "Continue"}
        </Button>
      </form>
    </StepShell>
  );
}
