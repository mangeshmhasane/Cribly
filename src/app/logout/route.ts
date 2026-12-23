import { hasSameOrigin } from "@/server/auth/request-origin";
import { revokeSessionCookies, type SessionRole } from "@/server/auth/session";

const destinations = new Map<string, SessionRole>([
  ["/", "user"],
  ["/owner/login", "owner"],
  ["/admin/login", "admin"],
]);

export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return new Response(null, { status: 403 });

  const next = new URL(request.url).searchParams.get("next") ?? "/";
  const role = destinations.get(next);
  if (!role) return new Response(null, { status: 400 });

  const response = new Response(null, {
    status: 303,
    headers: { Location: next, "Cache-Control": "no-store" },
  });
  await revokeSessionCookies(response, request, role);
  return response;
}
