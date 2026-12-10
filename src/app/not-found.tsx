import Link from "next/link";
import { LogoMark } from "@/components/site/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <LogoMark className="h-16 w-16" />
      <p className="eyebrow mt-8">Error 404</p>
      <h1 className="heading-lg mt-3">We couldn&apos;t find that page</h1>
      <p className="lead mt-3 max-w-md">The page may have moved or no longer exists.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn-primary">Back to home</Link>
        <Link href="/contact" className="btn-outline">Contact us</Link>
      </div>
    </main>
  );
}
