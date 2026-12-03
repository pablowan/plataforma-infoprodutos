import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { toNumber } from "@/lib/format";
import {
  buildDemoPixData,
  createMercadoPagoPayment,
  isMercadoPagoDemoMode,
} from "@/lib/mercadopago";
import { calculatePlatformFee } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

const checkoutSchema = z.object({
  slug: z.string().trim().min(1, "Produto inválido."),
  buyerName: z.string().trim().min(2, "Informe seu nome completo.").max(120),
  buyerEmail: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  paymentMethod: z.enum(["PIX", "CREDIT_CARD"]),
  cardToken: z.string().trim().optional(),
  installments: z.coerce.number().int().min(1).max(12).optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 }
    );
  }

  const { slug, buyerName, buyerEmail, paymentMethod, cardToken, installments } = parsed.data;

  const product = await prisma.product.findFirst({
    where: { slug, active: true },
    include: {
      producer: {
        select: {
          id: true,
          planType: true,
          planStatus: true,
          mpUserId: true,
          mpAccessToken: true,
        },
      },
    },
  });

  if (!product) {
    return Response.json({ error: "Produto não encontrado ou inativo." }, { status: 404 });
  }

  const producerConnected = Boolean(product.producer.mpUserId && product.producer.mpAccessToken);
  if (!producerConnected) {
    return Response.json(
      { error: "O checkout deste produto está temporariamente indisponível." },
      { status: 503 }
    );
  }

  const amount = toNumber(product.price);
  const platformFeeAmount = calculatePlatformFee(
    amount,
    product.producer.planType,
    product.producer.planStatus
  );

  const accessToken = randomUUID();

  const order = await prisma.order.create({
    data: {
      productId: product.id,
      producerId: product.producer.id,
      buyerEmail,
      buyerName,
      amount: amount.toFixed(2),
      platformFeeAmount: platformFeeAmount.toFixed(2),
      paymentMethod,
      status: "PENDING",
      accessToken,
    },
    select: { id: true, status: true, accessToken: true },
  });

  const demoMode = isMercadoPagoDemoMode();

  if (demoMode) {
    const demoPaymentId = `demo_pay_${order.id}`;
    await prisma.order.update({
      where: { id: order.id },
      data: { mpPaymentId: demoPaymentId },
    });

    revalidatePath("/dashboard", "layout");

    if (paymentMethod === "PIX") {
      const pix = buildDemoPixData(order.id, amount);
      return Response.json(
        {
          mode: "demo",
          orderId: order.id,
          status: "PENDING",
          paymentMethod,
          amount,
          platformFeeAmount,
          pix,
        },
        { status: 201 }
      );
    }

    return Response.json(
      {
        mode: "demo",
        orderId: order.id,
        status: "PENDING",
        paymentMethod,
        amount,
        platformFeeAmount,
      },
      { status: 201 }
    );
  }

  try {
    const notificationUrl = `${request.nextUrl.origin}/api/webhooks/mercadopago`;
    const payment = await createMercadoPagoPayment({
      producerId: product.producer.id,
      orderId: order.id,
      amount,
      applicationFee: platformFeeAmount,
      description: product.title,
      buyerEmail,
      buyerName,
      paymentMethod,
      cardToken,
      installments,
      notificationUrl,
    });

    const mappedStatus =
      payment.status === "approved"
        ? "APPROVED"
        : payment.status === "rejected" || payment.status === "cancelled"
          ? "REJECTED"
          : "PENDING";

    await prisma.order.update({
      where: { id: order.id },
      data: {
        mpPaymentId: String(payment.id),
        status: mappedStatus,
      },
    });

    revalidatePath("/dashboard", "layout");

    const txData = payment.point_of_interaction?.transaction_data;
    const pix =
      paymentMethod === "PIX" && txData?.qr_code
        ? {
            qrCode: txData.qr_code,
            qrCodeDataUrl: txData.qr_code_base64
              ? `data:image/png;base64,${txData.qr_code_base64}`
              : undefined,
          }
        : undefined;

    return Response.json(
      {
        mode: "live",
        orderId: order.id,
        status: mappedStatus,
        paymentMethod,
        amount,
        platformFeeAmount,
        accessToken: mappedStatus === "APPROVED" ? order.accessToken : undefined,
        pix,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao processar pagamento no Mercado Pago:", error);
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "REJECTED" },
    });
    const message =
      error instanceof Error ? error.message : "Não foi possível processar o pagamento.";
    return Response.json({ error: message }, { status: 502 });
  }
}
