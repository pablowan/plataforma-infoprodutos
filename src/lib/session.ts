import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * Retorna o produtor autenticado (dados frescos do banco) ou redireciona para /login.
 * Deduplicado por requisição via React `cache`.
 */
export const getCurrentProducer = cache(async () => {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      planType: true,
      planStatus: true,
      mpUserId: true,
      mpAccessToken: true,
      mpTokenExpiresAt: true,
      mpSubscriptionId: true,
      createdAt: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  if (user.role === "BUYER") {
    redirect("/");
  }

  const { mpAccessToken, ...safeUser } = user;
  return {
    ...safeUser,
    isMercadoPagoConnected: Boolean(mpAccessToken && user.mpUserId),
  };
});

export type CurrentProducer = Awaited<ReturnType<typeof getCurrentProducer>>;
