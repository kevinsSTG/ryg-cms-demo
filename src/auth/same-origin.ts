// Server functions refuse requests from other sites by comparing the Origin
// header with the host. Route handlers get no such check from Next.js, and a
// multipart POST is a "simple" request that any site can send to the admin
// without a preflight, so every route handler that writes calls this as well
// as requireEditor(). Without it, real sign-in (cookies) would make uploads
// open to cross-site request forgery.

/** Whether the request comes from a page served by this app. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
