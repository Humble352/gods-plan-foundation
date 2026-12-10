import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { ResetForm } from "../login/LoginForms";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card p-8">
          <h1 className="text-xl font-semibold text-navy-900">Reset your password</h1>
          <p className="mt-1 mb-6 text-sm text-slate-500">We will email you a secure link to set a new password.</p>
          <ResetForm />
          <Link href="/admin/login" className="mt-5 block text-center text-sm text-teal-700 hover:underline">Back to sign in</Link>
        </div>
      </div>
    </main>
  );
}
