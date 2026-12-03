"use client";

import { Calculator, Sparkles, TrendingDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatBRL } from "@/lib/format";
import { PRO_MONTHLY_PRICE } from "@/lib/plans";

const PRESET_REVENUES = [3000, 10000, 25000, 50000];
const TRADITIONAL_RATE = 0.0899; // 8,99% média de marketplaces tradicionais
const START_RATE = 0.0299;
const START_FIXED = 1.0;

export function SavingsCalculator() {
  const [monthlyRevenue, setMonthlyRevenue] = useState(10000);
  const [averageTicket, setAverageTicket] = useState(97);

  const estimatedSales = Math.max(1, Math.round(monthlyRevenue / Math.max(10, averageTicket)));
  const traditionalCost = monthlyRevenue * TRADITIONAL_RATE;
  const startCost = monthlyRevenue * START_RATE + estimatedSales * START_FIXED;
  const proCost = PRO_MONTHLY_PRICE;

  const monthlySavingsPro = Math.max(0, traditionalCost - proCost);
  const annualSavingsPro = monthlySavingsPro * 12;

  return (
    <div className="mt-12 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="grid lg:grid-cols-12">
        {/* Controles */}
        <div className="space-y-6 p-6 sm:p-8 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Calculator size={14} />
            Calculadora de Economia Real
          </div>

          <div className="space-y-1.5">
            <h3 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
              Veja quanto você deixa na mesa em marketplaces tradicionais
            </h3>
            <p className="text-sm text-slate-600">
              Compare o custo da plataforma frente à taxa média de <strong>8,99%</strong> cobrada
              por plataformas tradicionais.
            </p>
          </div>

          <div className="space-y-4 pt-1">
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <label htmlFor="revenue-range" className="text-sm font-medium text-slate-700">
                  Faturamento mensal estimado
                </label>
                <span className="font-display text-lg font-bold tabular-nums text-slate-900">
                  {formatBRL(monthlyRevenue)}
                </span>
              </div>
              <input
                id="revenue-range"
                type="range"
                min={1000}
                max={100000}
                step={1000}
                value={monthlyRevenue}
                onChange={(event) => setMonthlyRevenue(Number(event.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-500"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {PRESET_REVENUES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMonthlyRevenue(preset)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums transition ${
                      monthlyRevenue === preset
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {formatBRL(preset)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <label htmlFor="ticket-range" className="text-sm font-medium text-slate-700">
                  Ticket médio do seu produto
                </label>
                <span className="text-sm font-semibold tabular-nums text-slate-700">
                  {formatBRL(averageTicket)}{" "}
                  <span className="font-normal text-slate-400">
                    (~{estimatedSales} vendas/mês)
                  </span>
                </span>
              </div>
              <input
                id="ticket-range"
                type="range"
                min={27}
                max={997}
                step={10}
                value={averageTicket}
                onChange={(event) => setAverageTicket(Number(event.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Resultados */}
        <div className="flex flex-col justify-between bg-[#0F172A] p-6 text-white sm:p-8 lg:col-span-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Custo mensal da plataforma
            </p>

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-300">Marketplaces tradicionais</p>
                  <p className="text-xs text-slate-500">~8,99% sobre cada venda</p>
                </div>
                <span className="font-display text-base font-bold tabular-nums text-rose-400 line-through">
                  {formatBRL(traditionalCost)}/mês
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-200">Plano Start (Grátis)</p>
                  <p className="text-xs text-slate-400">2,99% + R$ 1,00 por venda</p>
                </div>
                <span className="font-display text-base font-bold tabular-nums text-slate-200">
                  {formatBRL(startCost)}/mês
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3.5">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                    <Sparkles size={14} className="text-emerald-400" />
                    Plano Pro (Taxa 0%)
                  </p>
                  <p className="text-xs text-emerald-300/90">Assinatura fixa mensal</p>
                </div>
                <span className="font-display text-lg font-extrabold tabular-nums text-emerald-400">
                  {formatBRL(proCost)}/mês
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/15 to-emerald-400/5 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <TrendingDown size={15} />
              Economia com o Plano Pro
            </div>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-3xl font-extrabold tabular-nums text-white">
                {formatBRL(monthlySavingsPro)}
                <span className="text-sm font-medium text-slate-300">/mês</span>
              </p>
              <p className="text-sm font-semibold tabular-nums text-emerald-400">
                {formatBRL(annualSavingsPro)}/ano no seu bolso
              </p>
            </div>
            <Link
              href="/cadastro"
              className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-600"
            >
              Começar agora gratuitamente
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
