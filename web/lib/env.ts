/** Public settings read on the server and passed to client components. */
export const messengerUrl = () => {
  const u = process.env.NEXT_PUBLIC_MESSENGER_URL || process.env.MESSENGER_URL || '';
  return /^https:\/\/(m\.me|www\.messenger\.com|messenger\.com|facebook\.com|www\.facebook\.com)\//.test(u) ? u : null;
};
