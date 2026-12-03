import type { PlanStatus, PlanType } from "@prisma/client";

/** Limite de produtos para produtores no Plano FREE. */
export const FREE_PRODUCT_LIMIT = 3;

export const FREE_FEE_PERCENT = 2.99;
export const FREE_FEE_FIXED = 1.0;
export const PRO_MONTHLY_PRICE = 67.0;

/**
 * Valores comerciais exibidos na UI.
 */
export const PLAN_DETAILS: Record<
  PlanType,
  {
    label: string;
    feePercent: number;
    fixedFee: number;
    feeSummary: string;
    monthlyPrice: number;
    productLimit: number | null;
  }
> = {
  FREE: {
    label: "Plano FREE",
    feePercent: FREE_FEE_PERCENT,
    fixedFee: FREE_FEE_FIXED,
    feeSummary: "2,99% + R$ 1,00",
    monthlyPrice: 0,
    productLimit: FREE_PRODUCT_LIMIT,
  },
  PRO: {
    label: "Plano PRO",
    feePercent: 0,
    fixedFee: 0,
    feeSummary: "0% (taxa zero)",
    monthlyPrice: PRO_MONTHLY_PRICE,
    productLimit: null,
  },
};

export function canCreateProduct(planType: PlanType, currentCount: number): boolean {
  const limit = PLAN_DETAILS[planType].productLimit;
  return limit === null || currentCount < limit;
}

/**
 * Calcula a taxa da plataforma (`application_fee`) conforme o plano do produtor:
 * - PRO com status ACTIVE: R$ 0,00 (taxa zero)
 * - FREE (ou PRO não ativo): 2,99% + R$ 1,00 por transação
 */
export function calculatePlatformFee(
  price: number,
  planType: PlanType,
  planStatus: PlanStatus
): number {
  if (planType === "PRO" && planStatus === "ACTIVE") {
    return 0;
  }
  const fee = Number((price * (FREE_FEE_PERCENT / 100) + FREE_FEE_FIXED).toFixed(2));
  return Math.max(0, Math.min(fee, Number(price.toFixed(2))));
}
