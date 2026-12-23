import { sessionFromRequest } from "@/lib/auth/session";

/**
 * GET /api/auth/session-status — whether this browser is signed in, and the teacher's display name.
 */
export function GET(request: Request) {
  const s = sessionFromRequest(request);
  return Response.json(s ? { loggedIn: true, role: s.role, name: s.name } : { loggedIn: false }, { headers: { "Cache-Control": "no-store" } });
}
