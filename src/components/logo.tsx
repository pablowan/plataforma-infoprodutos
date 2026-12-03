import Link from "next/link";

export function Logo({
  href = "/",
  light = false,
}: {
  href?: string;
  light?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2.5 font-display font-bold tracking-tight ${
        light ? "text-white" : "text-slate-900"
      }`}
    >
      <span className="relative grid size-8 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-xs font-extrabold text-white shadow-sm shadow-emerald-500/25 transition group-hover:scale-[1.03]">
        IP
      </span>
      <span className="text-[17px] leading-none">
        Info<span className={light ? "text-emerald-400" : "text-emerald-600"}>produtos</span>
      </span>
    </Link>
  );
}
