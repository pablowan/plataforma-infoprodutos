import type { OrderStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import {
  getMercadoPagoPayment,
  getMercadoPagoSubscription,
  getValidProducerToken,
} from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";

interface MercadoPagoWebhookBody {
  id?: string | number;
  type?: string;
  topic?: string;
  action?: string;
  data?: {
    id?: string | number;
  };
}

function mapMercadoPagoStatus(mpStatus: string): OrderStatus | null {
  switch (mpStatus) {
    case "approved":
      return "APPROVED";
    case "rejected":
    case "cancelled":
      return "REJECTED";
    case "refunded":
    case "charged_back":
      return "REFUNDED";
    case "pending":
    case "in_process":
    case "authorized":
      return "PENDING";
    default:
      return null;
  }
}

export async function POST(request: NextRequest) {
  let body: MercadoPagoWebhookBody = {};
  try {
    body = (await request.json()) as MercadoPagoWebhookBody;
  } catch {
    body = {};
  }

  const queryTopic =
    request.nextUrl.searchParams.get("type") ?? request.nextUrl.searchParams.get("topic");
  const queryDataId =
    request.nextUrl.searchParams.get("data.id") ?? request.nextUrl.searchParams.get("id");

  const type = String(body.type ?? body.topic ?? queryTopic ?? "unknown");
  const resourceId = body.data?.id ?? queryDataId ?? body.id;
  const action = body.action ? String(body.action) : "notify";

  if (!resourceId) {
    return Response.json({ ok: true, ignored: true });
  }

  const idStr = String(resourceId);
  const eventId = body.id ? `mp_${String(body.id)}_${action}` : `mp_${type}_${idStr}_${action}`;

  // Idempotência: ignora eventos já processados
  const existingEvent = await prisma.webhookEvent.findUnique({
    where: { eventId },
    select: { id: true },
  });

  if (existingEvent) {
    return Response.json({ ok: true, duplicate: true });
  }

  // 1) Eventos de assinatura SaaS (Plano PRO — preapproval)
  if (type === "subscription_preapproval" || type === "preapproval") {
    try {
      const subscription = await getMercadoPagoSubscription(idStr);
      const subStatus = subscription.status.toLowerCase();

      const targetUser =
        (await prisma.user.findFirst({
          where: { mpSubscriptionId: subscription.id },
          select: { id: true },
        })) ??
        (subscription.external_reference
          ? await prisma.user.findUnique({
              where: { id: subscription.external_reference },
              select: { id: true },
            })
          : null);

      const shouldActivate = subStatus === "authorized" || subStatus === "active";
      const shouldCancel = subStatus === "paused" || subStatus === "cancelled";

      await prisma.$transaction(async (tx) => {
        await tx.webhookEvent.create({
          data: {
            eventId,
            type,
            payload: JSON.stringify({
              webhook: body,
              subscriptionId: subscription.id,
              subscriptionStatus: subscription.status,
            }),
          },
        });

        if (targetUser && shouldActivate) {
          await tx.user.update({
            where: { id: targetUser.id },
            data: {
              planType: "PRO",
              planStatus: "ACTIVE",
              mpSubscriptionId: subscription.id,
            },
          });
        } else if (targetUser && shouldCancel) {
          await tx.user.update({
            where: { id: targetUser.id },
            data: {
              planType: "FREE",
              planStatus: "CANCELED",
            },
          });
        }
      });

      if (targetUser) {
        revalidatePath("/dashboard", "layout");
      }

      return Response.json({
        ok: true,
        type,
        userId: targetUser?.id ?? null,
        subscriptionStatus: subscription.status,
      });
    } catch (error) {
      console.error("Erro ao processar webhook de assinatura:", error);
      return Response.json({ error: "Falha ao processar webhook de assinatura." }, { status: 500 });
    }
  }

  // 2) Outros tipos não suportados
  if (type !== "payment") {
    await prisma.webhookEvent.create({
      data: {
        eventId,
        type,
        payload: JSON.stringify(body),
      },
    });
    return Response.json({ ok: true, ignored: true });
  }

  // 3) Eventos de pagamento (vendas de infoprodutos)
  const paymentId = idStr;
  const existingOrder = await prisma.order.findUnique({
    where: { mpPaymentId: paymentId },
    select: { id: true, producerId: true },
  });

  let tokenToUse: string | null = null;
  if (existingOrder) {
    try {
      tokenToUse = await getValidProducerToken(existingOrder.producerId);
    } catch {
      tokenToUse = null;
    }
  }
  if (!tokenToUse && process.env.MP_PLATFORM_ACCESS_TOKEN) {
    tokenToUse = process.env.MP_PLATFORM_ACCESS_TOKEN.trim();
  }

  if (!tokenToUse) {
    return Response.json(
      { error: "Nenhum token disponível para consultar o pagamento no Mercado Pago." },
      { status: 500 }
    );
  }

  try {
    const payment = await getMercadoPagoPayment(paymentId, tokenToUse);
    const mappedStatus = mapMercadoPagoStatus(payment.status);

    const targetOrder =
      existingOrder ??
      (payment.external_reference
        ? await prisma.order.findUnique({
            where: { id: payment.external_reference },
            select: { id: true, producerId: true },
          })
        : null);

    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          eventId,
          type,
          payload: JSON.stringify({ webhook: body, paymentStatus: payment.status }),
        },
      });

      if (targetOrder && mappedStatus) {
        await tx.order.update({
          where: { id: targetOrder.id },
          data: {
            mpPaymentId: paymentId,
            status: mappedStatus,
          },
        });
      }
    });

    if (targetOrder) {
      revalidatePath("/dashboard", "layout");
    }

    return Response.json({
      ok: true,
      orderId: targetOrder?.id ?? null,
      status: mappedStatus,
    });
  } catch (error) {
    console.error("Erro ao processar webhook do Mercado Pago:", error);
    return Response.json({ error: "Falha ao processar webhook." }, { status: 500 });
  }
}
