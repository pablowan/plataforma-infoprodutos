import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import {
  cancelMercadoPagoSubscription,
  isMercadoPagoDemoMode,
} from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, planType: true, mpSubscriptionId: true },
  });

  if (!user) {
    return Response.json({ error: "Usuário não encontrado." }, { status: 404 });
  }

  if (
    !isMercadoPagoDemoMode() &&
    user.mpSubscriptionId &&
    !user.mpSubscriptionId.startsWith("demo_sub_") &&
    !user.mpSubscriptionId.startsWith("mp_sub_pro_demo_")
  ) {
    try {
      await cancelMercadoPagoSubscription(user.mpSubscriptionId);
    } catch (error) {
      console.error("Erro ao cancelar assinatura no Mercado Pago:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Não foi possível cancelar a assinatura no Mercado Pago.";
      return Response.json({ error: message }, { status: 502 });
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      planType: "FREE",
      planStatus: "CANCELED",
    },
  });

  revalidatePath("/dashboard", "layout");
  return Response.json({ ok: true });
}
