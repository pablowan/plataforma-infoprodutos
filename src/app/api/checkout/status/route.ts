import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("orderId")?.trim();
  if (!orderId) {
    return Response.json({ error: "orderId é obrigatório." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      accessToken: true,
    },
  });

  if (!order) {
    return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  return Response.json({
    orderId: order.id,
    status: order.status,
    // Só libera o accessToken após aprovação confirmada
    accessToken: order.status === "APPROVED" ? order.accessToken : null,
  });
}
