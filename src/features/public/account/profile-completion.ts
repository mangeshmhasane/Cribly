type UserProfileCompletionInput = {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  gender?: string | null;
  dateOfBirth?: Date | string | null;
  state?: string | null;
  city?: string | null;
  occupation?: string | null;
  preferredSharingType?: string | null;
};

const profileCompletionFields: Array<keyof UserProfileCompletionInput> = [
  "name",
  "phone",
  "email",
  "gender",
  "dateOfBirth",
  "state",
  "city",
  "occupation",
  "preferredSharingType",
];

export function getUserProfileCompletion(user: UserProfileCompletionInput) {
  const completed = profileCompletionFields.filter((field) => {
    const value = user[field];

    return value !== null && value !== undefined && String(value).trim().length > 0;
  }).length;

  return Math.round((completed / profileCompletionFields.length) * 100);
}
