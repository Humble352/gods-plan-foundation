import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { getAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./LoginForms";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const { link } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card p-8">
          <h1 className="text-xl font-semibold text-navy-900">Staff sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Authorised foundation officers only.</p>
          {!isSupabaseConfigured && (
            <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              The administration system is not connected to a database yet. Add the Supabase keys to the environment (see README) to enable sign-in.
            </p>
          )}
          {link === "invalid" && (
            <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">That link is invalid or has expired. Request a new one.</p>
          )}
          <div className="mt-6"><LoginForm /></div>
          <Link href="/admin/forgot-password" className="mt-5 block text-center text-sm text-teal-700 hover:underline">Forgot your password?</Link>
        </div>
        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4" aria-hidden /> Access is logged and restricted by role.
        </p>
        <p className="mt-2 text-center text-xs"><Link href="/" className="text-slate-500 hover:text-teal-700">← Back to website</Link></p>
      </div>
    </main>
  );
}
