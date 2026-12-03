import Link from "next/link";

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 font-semibold ${light ? "text-white" : "text-slate-900"}`}
    >
      <span
        className={`grid size-8 place-items-center rounded-lg text-sm font-bold text-white ${
          light ? "bg-white/15" : "bg-indigo-600"
        }`}
      >
        IP
      </span>
      <span className="text-lg tracking-tight">Infoprodutos</span>
    </Link>
  );
}
