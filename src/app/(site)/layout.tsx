import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PageViewTracker } from "@/components/site/PageViewTracker";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <PageViewTracker />
    </>
  );
}
