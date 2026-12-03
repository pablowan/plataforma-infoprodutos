import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { encryptToken, isMercadoPagoDemoMode } from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";

/**
 * Conecta uma conta fictícia do Mercado Pago no Modo Simulação (Demo),
 * permitindo testar todo o fluxo de checkout e split sem chaves reais no `.env`.
 */
export async function POST() {
  if (!isMercadoPagoDemoMode()) {
    return Response.json(
      { error: "O modo demonstração está desabilitado quando as chaves reais estão configuradas." },
      { status: 403 }
    );
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  }

  const demoSuffix = userId.slice(-8);
  const demoMpUserId = `demo_mp_${demoSuffix}`;
  const demoAccessToken = `APP_USR-DEMO-${randomBytes(16).toString("hex")}`;
  const demoRefreshToken = `TG-DEMO-${randomBytes(16).toString("hex")}`;
  const expiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000); // +180 dias

  await prisma.user.update({
    where: { id: userId },
    data: {
      mpUserId: demoMpUserId,
      mpAccessToken: encryptToken(demoAccessToken),
      mpRefreshToken: encryptToken(demoRefreshToken),
      mpTokenExpiresAt: expiresAt,
    },
  });

  revalidatePath("/dashboard", "layout");
  return Response.json({ ok: true, mpUserId: demoMpUserId });
}
