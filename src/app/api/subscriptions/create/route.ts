import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import {
  createMercadoPagoSubscription,
  isMercadoPagoDemoMode,
} from "@/lib/mercadopago";
import { PRO_MONTHLY_PRICE } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, planType: true, planStatus: true },
  });

  if (!user) {
    return Response.json({ error: "Usuário não encontrado." }, { status: 404 });
  }

  if (user.planType === "PRO" && user.planStatus === "ACTIVE") {
    return Response.json({ error: "Você já está com o Plano PRO ativo." }, { status: 400 });
  }

  if (isMercadoPagoDemoMode()) {
    const demoSubId = `demo_sub_${user.id}`;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        planType: "PRO",
        planStatus: "ACTIVE",
        mpSubscriptionId: demoSubId,
      },
    });

    revalidatePath("/dashboard", "layout");
    return Response.json({
      mode: "demo",
      status: "ACTIVE",
      mpSubscriptionId: demoSubId,
    });
  }

  try {
    const backUrl = `${request.nextUrl.origin}/dashboard/plano?status=subscribed`;
    const subscription = await createMercadoPagoSubscription({
      userId: user.id,
      payerEmail: user.email,
      backUrl,
      amount: PRO_MONTHLY_PRICE,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        mpSubscriptionId: subscription.id,
      },
    });

    revalidatePath("/dashboard", "layout");

    const initPoint = subscription.init_point ?? subscription.sandbox_init_point;
    if (!initPoint) {
      throw new Error("Mercado Pago não retornou URL de pagamento da assinatura.");
    }

    return Response.json({
      mode: "real",
      initPoint,
      mpSubscriptionId: subscription.id,
    });
  } catch (error) {
    console.error("Erro ao criar assinatura Plano PRO:", error);
    const message =
      error instanceof Error ? error.message : "Não foi possível criar a assinatura.";
    return Response.json({ error: message }, { status: 502 });
  }
}
