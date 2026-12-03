import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isMercadoPagoDemoMode } from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";

const simulateSchema = z.object({
  orderId: z.string().trim().min(1, "orderId é obrigatório."),
});

export async function POST(request: Request) {
  if (!isMercadoPagoDemoMode()) {
    return Response.json(
      { error: "Simulação disponível apenas no Modo Demo." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }

  const parsed = simulateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "orderId inválido." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    select: { id: true, status: true, accessToken: true },
  });

  if (!order) {
    return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  if (order.status === "APPROVED") {
    return Response.json({
      orderId: order.id,
      status: "APPROVED",
      accessToken: order.accessToken,
    });
  }

  const eventId = `demo_approve_${order.id}`;

  await prisma.$transaction([
    prisma.order.update({
      where: { id: order.id },
      data: { status: "APPROVED" },
    }),
    prisma.webhookEvent.upsert({
      where: { eventId },
      update: {},
      create: {
        eventId,
        type: "demo.payment.approved",
        payload: JSON.stringify({ orderId: order.id, simulated: true }),
      },
    }),
  ]);

  revalidatePath("/dashboard", "layout");

  return Response.json({
    orderId: order.id,
    status: "APPROVED",
    accessToken: order.accessToken,
  });
}
