import type { SharingType, UserGender } from "@prisma/client";
import Link from "next/link";
import { updateUserProfileAction } from "@/features/public/account/actions";

type AccountProfileFormProps = {
  user: {
    name: string | null;
    phone: string | null;
    email: string | null;
    gender: UserGender | null;
    dateOfBirth: Date | null;
    state: string | null;
    city: string | null;
    occupation: string | null;
    preferredSharingType: SharingType | null;
  };
  completionPercent: number;
  saved?: boolean;
  error?: string;
};

const genderOptions = [
  ["MALE", "Male"],
  ["FEMALE", "Female"],
  ["OTHER", "Other"],
  ["PREFER_NOT_TO_SAY", "Prefer not to say"],
] as const;

const sharingOptions = [
  ["SINGLE", "Single"],
  ["DOUBLE", "Double"],
  ["TRIPLE", "Triple"],
  ["FOUR_SHARING", "Four sharing"],
  ["FOUR_PLUS", "Four plus"],
] as const;

function formatDateInput(value: Date | null) {
  if (!value) {
    return "";
  }

  return value.toISOString().slice(0, 10);
}

export function AccountProfileForm({
  user,
  completionPercent,
  saved,
  error,
}: AccountProfileFormProps) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Account</p>
            <h1 className="text-3xl font-semibold">Your profile</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/account/requests"
              className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              My requests
            </Link>
            <div className="rounded-md border px-4 py-3 text-sm">
              <span className="text-muted-foreground">Profile complete</span>
              <strong className="ml-2 text-foreground">{completionPercent}%</strong>
            </div>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${completionPercent}%` }}
          />
        </div>

        {completionPercent < 100 ? (
          <p className="text-sm text-muted-foreground">
            Complete your profile to help us understand your PG preference better.
          </p>
        ) : null}
      </div>

      {saved ? (
        <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Profile saved.
        </p>
      ) : null}

      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <form action={updateUserProfileAction} className="grid gap-6 rounded-lg border bg-card p-5">
        <section className="grid gap-4">
          <h2 className="text-lg font-semibold">Basic information</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              Full name
              <input
                name="name"
                defaultValue={user.name ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Your name"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Gender
              <select
                name="gender"
                defaultValue={user.gender ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select gender</option>
                {genderOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Date of birth
              <input
                name="dateOfBirth"
                type="date"
                defaultValue={formatDateInput(user.dateOfBirth)}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Occupation
              <input
                name="occupation"
                defaultValue={user.occupation ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Student, working professional"
              />
            </label>
          </div>
        </section>

        <section className="grid gap-4">
          <h2 className="text-lg font-semibold">Location</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              State
              <input
                name="state"
                defaultValue={user.state ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Maharashtra"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              City
              <input
                name="city"
                defaultValue={user.city ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Mumbai"
              />
            </label>
          </div>
        </section>

        <section className="grid gap-4">
          <h2 className="text-lg font-semibold">Contact details</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              Mobile number
              <input
                value={user.phone ?? ""}
                className="h-10 rounded-md border bg-muted px-3 text-sm text-muted-foreground"
                readOnly
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Email
              <input
                name="email"
                type="email"
                defaultValue={user.email ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="you@example.com"
              />
            </label>
          </div>
        </section>

        <section className="grid gap-4">
          <h2 className="text-lg font-semibold">Preference</h2>
          <label className="grid gap-2 text-sm font-medium md:max-w-sm">
            Preferred sharing
            <select
              name="preferredSharingType"
              defaultValue={user.preferredSharingType ?? ""}
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select preference</option>
              {sharingOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </section>

        <div>
          <button
            type="submit"
            className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Save profile
          </button>
        </div>
      </form>
    </div>
  );
}
