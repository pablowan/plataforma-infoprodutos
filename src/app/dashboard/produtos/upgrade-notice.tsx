import Link from "next/link";
import { Notice, buttonStyles } from "@/components/ui/dashboard";
import { FREE_PRODUCT_LIMIT } from "@/lib/plans";

export function UpgradeNotice({ title }: { title?: string }) {
  return (
    <Notice
      tone="upgrade"
      title={title ?? `Você atingiu o limite de ${FREE_PRODUCT_LIMIT} produtos do Plano FREE`}
      action={
        <Link href="/dashboard/plano" className={buttonStyles.primary}>
          Conhecer o Plano PRO
        </Link>
      }
    >
      Faça upgrade para o <strong>Plano PRO</strong> e tenha produtos ilimitados com taxa zero da
      plataforma em todas as vendas.
    </Notice>
  );
}
