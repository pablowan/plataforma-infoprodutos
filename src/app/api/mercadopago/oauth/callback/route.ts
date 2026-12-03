import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import {
  MP_OAUTH_STATE_COOKIE,
  encryptToken,
  exchangeCodeForTokens,
} from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";

function redirectToIntegrations(origin: string, params: Record<string, string>) {
  const url = new URL("/dashboard/integracoes", origin);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  const response = NextResponse.redirect(url);
  response.cookies.set(MP_OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    path: "/api/mercadopago/oauth",
  });
  return response;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("callbackUrl", "/dashboard/integracoes");
    return NextResponse.redirect(loginUrl);
  }

  const mpError = request.nextUrl.searchParams.get("error");
  if (mpError) {
    return redirectToIntegrations(origin, { error: "denied" });
  }

  const code = request.nextUrl.searchParams.get("code")?.trim();
  const state = request.nextUrl.searchParams.get("state")?.trim();
  const cookieRaw = request.cookies.get(MP_OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !cookieRaw) {
    return redirectToIntegrations(origin, { error: "invalid_state" });
  }

  const separatorIndex = cookieRaw.indexOf(":");
  if (separatorIndex === -1) {
    return redirectToIntegrations(origin, { error: "invalid_state" });
  }

  const cookieUserId = cookieRaw.slice(0, separatorIndex);
  const cookieState = cookieRaw.slice(separatorIndex + 1);

  if (cookieUserId !== userId || !safeEqual(state, cookieState)) {
    return redirectToIntegrations(origin, { error: "invalid_state" });
  }

  try {
    const tokens = await exchangeCodeForTokens(code, origin);
    const expiresInSeconds = Math.max(Number(tokens.expires_in) || 0, 60);
    const mpTokenExpiresAt = new Date(Date.now() + expiresInSeconds * 1000);

    await prisma.user.update({
      where: { id: userId },
      data: {
        mpUserId: String(tokens.user_id),
        mpAccessToken: encryptToken(tokens.access_token),
        mpRefreshToken: encryptToken(tokens.refresh_token),
        mpTokenExpiresAt,
      },
    });

    revalidatePath("/dashboard", "layout");
    return redirectToIntegrations(origin, { status: "connected" });
  } catch (error) {
    console.error("Erro no callback OAuth do Mercado Pago:", error);
    return redirectToIntegrations(origin, { error: "token_exchange" });
  }
}
