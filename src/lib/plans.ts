import type { PlanType } from "@prisma/client";

/** Limite de produtos para produtores no Plano FREE. */
export const FREE_PRODUCT_LIMIT = 3;

/**
 * Valores comerciais exibidos na UI. Ajuste aqui (ou mova para variáveis de ambiente)
 * quando a precificação definitiva for decidida.
 */
export const PLAN_DETAILS: Record<
  PlanType,
  { label: string; feePercent: number; monthlyPrice: number; productLimit: number | null }
> = {
  FREE: {
    label: "Plano FREE",
    feePercent: 7,
    monthlyPrice: 0,
    productLimit: FREE_PRODUCT_LIMIT,
  },
  PRO: {
    label: "Plano PRO",
    feePercent: 0,
    monthlyPrice: 49.9,
    productLimit: null,
  },
};

export function canCreateProduct(planType: PlanType, currentCount: number): boolean {
  const limit = PLAN_DETAILS[planType].productLimit;
  return limit === null || currentCount < limit;
}
