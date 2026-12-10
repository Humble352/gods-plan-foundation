import Link from "next/link";

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gpf-heart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5cc7c0" />
          <stop offset="1" stopColor="#13968f" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="24" fill="#0c2340" />
      <path d="M12.5 33.5a11.5 11.5 0 0 1 23 0" fill="none" stroke="#f0b84a" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M9 33.5h30" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M24 30.5C13.6 23.6 14.6 13.8 20.4 13.8c2 0 3.6 1.4 3.6 3.2 0-1.8 1.6-3.2 3.6-3.2 5.8 0 6.8 9.8-3.6 16.7Z" fill="url(#gpf-heart)" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="Gods Plan Foundation — home">
      <LogoMark className="h-10 w-10 shrink-0 transition group-hover:scale-105" />
      <span className="leading-none">
        <span className={`block font-display text-[17px] font-semibold tracking-wide ${light ? "text-white" : "text-navy-900"}`}>
          GODS PLAN
        </span>
        <span className={`mt-1 block text-[10.5px] font-semibold tracking-[0.32em] ${light ? "text-teal-200" : "text-teal-600"}`}>
          FOUNDATION
        </span>
      </span>
    </Link>
  );
}
