"use client";

import { MessageCircle, MessageSquareText, X } from "lucide-react";
import { useActionState, useEffect, useMemo, useState } from "react";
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
      <div className="relative w-full max-w-md rounded-lg border bg-background p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Close login popup"
        >
          <X className="h-4 w-4" />
        </button>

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
          <div className="grid gap-3 py-4 text-center">
            <h2 className="text-2xl font-semibold">You are logged in</h2>
            <p className="text-sm text-muted-foreground">
              You can now continue browsing verified PGs.
            </p>
          </div>
        ) : null}
      </div>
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
  const canContinue = isValidMobile(phone);
  const showPhoneError = phone.length > 0 && !canContinue;

  return (
    <div className="grid gap-5">
      <div className="grid gap-2 pr-8">
        <p className="text-sm text-muted-foreground">Login / Signup</p>
        <h2 className="text-2xl font-semibold">Find your PG faster</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Enter your mobile number to continue with OTP.
        </p>
      </div>

      <form action={action} className="grid gap-4">
        <label className="grid gap-2 text-sm font-medium">
          Mobile number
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
            className="h-11 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </label>
        {showPhoneError ? (
          <p className="text-xs text-destructive">Enter a valid 10 digit mobile number.</p>
        ) : null}
        <input type="hidden" name="channel" value="SMS" />
        {message ? <p className="text-sm text-destructive">{message}</p> : null}
        <Button type="submit" disabled={isPending || !canContinue}>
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
    <div className="grid gap-5">
      <div className="grid gap-2 pr-8">
        <p className="text-sm text-muted-foreground">Verify OTP</p>
        <h2 className="text-2xl font-semibold">Enter the OTP</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          We sent an OTP to {phone}. Use 123456 for local testing.
        </p>
      </div>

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
            className="h-11 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </label>
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        <Button type="submit" disabled={isVerifying || otp.length !== 6}>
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
    </div>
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
    <div className="grid gap-5">
      <div className="grid gap-2 pr-8">
        <p className="text-sm text-muted-foreground">Complete profile</p>
        <h2 className="text-2xl font-semibold">Tell us your name</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Your mobile number is verified. This is needed only for new users.
        </p>
      </div>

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
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Continue"}
        </Button>
      </form>
    </div>
  );
}
