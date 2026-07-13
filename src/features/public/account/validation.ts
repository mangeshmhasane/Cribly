import { z } from "zod";

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => (value.length > 0 ? value : null));

const optionalEnum = <T extends [string, ...string[]]>(values: T) =>
  z
    .string()
    .trim()
    .transform((value) => (value.length > 0 ? value : null))
    .pipe(z.enum(values).nullable());

export const userProfileSchema = z.object({
  name: optionalText(100),
  email: z
    .string()
    .trim()
    .transform((value) => (value.length > 0 ? value : null))
    .pipe(z.string().email("Enter a valid email.").nullable()),
  gender: optionalEnum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]),
  dateOfBirth: z
    .string()
    .trim()
    .transform((value) => {
      if (!value) {
        return null;
      }

      return new Date(`${value}T00:00:00.000Z`);
    })
    .refine((value) => value === null || !Number.isNaN(value.getTime()), {
      message: "Enter a valid date of birth.",
    })
    .refine((value) => value === null || value <= new Date(), {
      message: "Date of birth cannot be in the future.",
    }),
  state: optionalText(80),
  city: optionalText(80),
  occupation: optionalText(80),
  preferredSharingType: optionalEnum(["SINGLE", "DOUBLE", "TRIPLE", "FOUR_SHARING", "FOUR_PLUS"]),
});

export type UserProfileInput = z.infer<typeof userProfileSchema>;
