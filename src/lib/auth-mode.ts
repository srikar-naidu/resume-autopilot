export function isDevelopmentAuthEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.AUTH_DEV_MODE === "true";
}
