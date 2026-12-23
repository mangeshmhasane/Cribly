import { hasSameOrigin } from "@/server/auth/request-origin";
import { authenticate } from "@/server/auth/credentials";
import { createSession, setSessionOnResponse } from "@/server/auth/session";

function redirectTo(path: string) {
  return new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return new Response(null, { status: 403 });
  const formData = await request.formData();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!email || !password) return redirectTo("/owner/login?error=missing");
  const login = await authenticate("owner", email, password);
  if (!login) return redirectTo("/owner/login?error=invalid");
  const token = await createSession("owner", login.subjectId, request.headers.get("cookie"), login.passwordHash);
  const response = redirectTo("/owner/dashboard");
  setSessionOnResponse(response, "owner", token);
  return response;
}
