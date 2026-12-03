import Link from "next/link";
import { Logo } from "@/components/logo";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <nav className="flex items-center gap-3 text-sm font-medium">
          <Link
            href="/minhas-compras"
            className="hidden rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 sm:inline-block"
          >
            Minhas compras
          </Link>
          <Link href="/login" className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100">
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-white shadow-sm hover:bg-indigo-700"
          >
            Criar conta grátis
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span className="mb-6 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          E-books · Cursos · Arquivos digitais
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Venda e entregue seus infoprodutos com hospedagem e área de membros inclusas.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-slate-600">
          Comece grátis no Plano FREE pagando apenas uma pequena taxa por venda, ou assine o
          Plano PRO e zere a taxa da plataforma.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/cadastro"
            className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Começar agora
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Já tenho conta
          </Link>
        </div>
      </main>
    </div>
  );
}
