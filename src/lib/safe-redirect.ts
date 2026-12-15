/**
 * Returns a same-site path to go to after sign-in, or "/" when the value could
 * send the user to another site (an open redirect).
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return value;
}
