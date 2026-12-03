import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import {
  MP_OAUTH_STATE_COOKIE,
  buildMercadoPagoAuthUrl,
  isMercadoPagoConfigured,
} from "@/lib/mercadopago";

export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    const loginUrl = new URL("/login", request.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", "/dashboard/integracoes");
    return NextResponse.redirect(loginUrl);
  }

  if (!isMercadoPagoConfigured()) {
    const target = new URL("/dashboard/integracoes", request.nextUrl.origin);
    target.searchParams.set("error", "not_configured");
    return NextResponse.redirect(target);
  }

  const state = randomBytes(32).toString("hex");
  const authorizationUrl = buildMercadoPagoAuthUrl(state, request.nextUrl.origin);

  const response = NextResponse.redirect(authorizationUrl);
  response.cookies.set(MP_OAUTH_STATE_COOKIE, `${userId}:${state}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 10, // 10 minutos
    path: "/api/mercadopago/oauth",
  });

  return response;
}
