/**
 * `__session` is the exact cookie name Firebase's own hosting/Cloud
 * Functions integration looks for — using it keeps us compatible if this
 * ever sits behind Firebase Hosting, and otherwise it's just a name.
 */
export const SESSION_COOKIE_NAME = "__session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5; // 5 days
