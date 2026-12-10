"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Heart, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { mainNav } from "./nav";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled ? "border-slate-200/80 bg-white/90 backdrop-blur-md" : "border-transparent bg-white"
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <div className="container-page flex h-[72px] items-center justify-between gap-6">
        <Logo />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {mainNav.map((item) =>
              item.children ? (
                <li key={item.label} className="group relative">
                  <button
                    type="button"
                    className={`flex items-center gap-1 rounded-full px-3.5 py-2 text-[14.5px] font-medium transition hover:text-teal-700 ${
                      item.children.some((c) => isActive(c.href)) ? "text-teal-700" : "text-navy-900"
                    }`}
                    aria-haspopup="true"
                  >
                    {item.label}
                    <ChevronDown className="h-4 w-4 transition group-hover:rotate-180 group-focus-within:rotate-180" aria-hidden />
                  </button>
                  <div className="invisible absolute top-full left-1/2 w-72 -translate-x-1/2 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <ul className="card p-2">
                      {item.children.map((c) => (
                        <li key={c.href}>
                          <Link href={c.href} className="block rounded-xl px-4 py-3 transition hover:bg-teal-50">
                            <span className="block text-sm font-semibold text-navy-900">{c.label}</span>
                            {c.description && <span className="mt-0.5 block text-xs text-slate-500">{c.description}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ) : (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`rounded-full px-3.5 py-2 text-[14.5px] font-medium transition hover:text-teal-700 ${
                      isActive(item.href) ? "text-teal-700" : "text-navy-900"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/donate" className="btn-primary hidden sm:inline-flex">
            <Heart className="h-4 w-4" aria-hidden /> Donate
          </Link>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-navy-900 hover:bg-slate-100 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[72px] bottom-0 overflow-y-auto border-t border-slate-200 bg-white lg:hidden">
          <nav aria-label="Mobile" className="container-page py-6">
            <ul className="space-y-1">
              <li>
                <Link href="/" className="block rounded-xl px-4 py-3 text-base font-semibold text-navy-900 hover:bg-slate-50">Home</Link>
              </li>
              {mainNav.flatMap((item) => (item.children ? item.children : [item])).map((item) => (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`block rounded-xl px-4 py-3 text-base font-semibold hover:bg-slate-50 ${isActive(item.href) ? "text-teal-700" : "text-navy-900"}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/donate" className="btn-primary mt-6 w-full">
              <Heart className="h-4 w-4" aria-hidden /> Donate now
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
