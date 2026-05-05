
/**
 * Validates whether a string is a valid UUID
 * @param uuid - The string to validate as a UUID
 * @returns boolean - True if the string is a valid UUID, false otherwise
 */
export const isValidUUID = (uuid?: string): boolean => {
  if (!uuid) return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

/**
 * Safely extracts a user ID from the authentication context
 * @param user - The user object from the auth context
 * @returns string | undefined - The user ID if valid, undefined otherwise
 */
export const getSafeUserId = (user: any): string | undefined => {
  if (!user || !user.id) return undefined;
  return isValidUUID(user.id) ? user.id : undefined;
};
