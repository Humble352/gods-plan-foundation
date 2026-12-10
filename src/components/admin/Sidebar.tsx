"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3, ClipboardList, FileText, Handshake, HandHeart, Image as ImageIcon, LayoutDashboard, LogOut, Mail, Menu,
  Newspaper, Settings, ShieldCheck, UserCog, Users, Wallet, X, FolderHeart, KeyRound, Inbox } from "lucide-react";
import { LogoMark } from "@/components/site/Logo";
import { can, ROLE_LABELS, type AdminRole, type Permission } from "@/lib/roles";

const groups: { label: string; items: { href: string; label: string; icon: typeof Users; perm?: Permission }[] }[] = [
  { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  { label: "Website", items: [
    { href: "/admin/projects", label: "Projects", icon: FolderHeart, perm: "content" },
    { href: "/admin/news", label: "News", icon: Newspaper, perm: "content" },
    { href: "/admin/gallery", label: "Gallery", icon: ImageIcon, perm: "content" },
    { href: "/admin/team", label: "Team", icon: Users, perm: "content" },
    { href: "/admin/impact", label: "Impact reports", icon: BarChart3, perm: "content" },
  ] },
  { label: "Finance", items: [
    { href: "/admin/donations", label: "Donations", icon: HandHeart, perm: "financeRead" },
    { href: "/admin/donation-requests", label: "Donation requests", icon: Inbox, perm: "donationRequests" },
    { href: "/admin/finance", label: "Budgets & reports", icon: Wallet, perm: "financeRead" },
  ] },
  { label: "Engagement", items: [
    { href: "/admin/volunteers", label: "Volunteers", icon: ClipboardList, perm: "outreach" },
    { href: "/admin/partnerships", label: "Partnerships", icon: Handshake, perm: "outreach" },
    { href: "/admin/messages", label: "Messages", icon: Mail, perm: "outreach" },
  ] },
  { label: "Administration", items: [
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/admin/users", label: "Users & roles", icon: UserCog, perm: "users" },
    { href: "/admin/audit", label: "Audit log", icon: ShieldCheck, perm: "audit" },
    { href: "/admin/account", label: "My account", icon: KeyRound },
  ] },
];

export function Sidebar({ role, name, signOut }: { role: AdminRole; name: string; signOut: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <LogoMark className="h-9 w-9" />
        <div className="leading-tight">
          <p className="font-display text-sm font-semibold text-white">Gods Plan Foundation</p>
          <p className="text-[11px] tracking-wider text-teal-200 uppercase">Administration</p>
        </div>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
        {groups.map((g) => {
          const items = g.items.filter((i) => !i.perm || can(role, i.perm));
          if (!items.length) return null;
          return (
            <div key={g.label}>
              <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{g.label}</p>
              <ul className="space-y-0.5">
                {items.map(({ href, label, icon: Icon }) => (
                  <li key={href}>
                    <Link href={href} aria-current={active(href) ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active(href) ? "bg-white/10 font-semibold text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
                      <Icon className="h-4 w-4" aria-hidden /> {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="border-t border-white/10 p-4">
        <p className="truncate text-sm font-medium text-white">{name}</p>
        <p className="truncate text-xs text-slate-400">{ROLE_LABELS[role]}</p>
        <div className="mt-3 flex gap-2">
          <Link href="/" className="btn-ghost-light btn-sm flex-1">View site</Link>
          <form action={signOut} className="flex-1">
            <button type="submit" className="btn-ghost-light btn-sm w-full"><LogOut className="h-3.5 w-3.5" aria-hidden /> Sign out</button>
          </form>
        </div>
      </div>
    </nav>
  );

  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between bg-navy-950 px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2 text-white"><LogoMark className="h-8 w-8" /><span className="text-sm font-semibold">Admin</span></div>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Toggle navigation" className="rounded-lg p-2 text-white hover:bg-white/10">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && <div className="fixed inset-0 z-40 bg-navy-950 lg:hidden">{nav}</div>}
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-navy-950 lg:block">{nav}</aside>
    </>
  );
}
