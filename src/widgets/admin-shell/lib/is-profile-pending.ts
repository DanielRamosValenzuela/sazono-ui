type ProfileSession = {
  accessToken: string | null;
  user: unknown;
  userError: unknown;
};

export function isProfilePending({ accessToken, user, userError }: ProfileSession) {
  return Boolean(accessToken) && !user && !userError;
}
