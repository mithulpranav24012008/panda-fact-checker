/**
 * Cross-site request protection for routes that change something (POST, DELETE).
 * The session cookie is SameSite=Lax, which already stops most cross-site posts; this adds a check
 * that the request comes from this site, using the Origin and Sec-Fetch-Site headers browsers send.
 * Requests without either header (curl, server-to-server tests) are allowed: they carry no
 * browser cookies unless someone deliberately copies them.
 */
export function crossSiteBlocked(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return forbidden();
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      return forbidden();
    }
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!host || originHost !== host) return forbidden();
  }
  return null;
}

function forbidden(): Response {
  return Response.json({ error: "forbidden", message: "This request must come from the Panda Fact Checker site." }, { status: 403 });
}
