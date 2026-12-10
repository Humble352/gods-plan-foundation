import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/Blocks";

export const metadata: Metadata = { title: "Terms and Conditions", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms and Conditions" intro="The terms that apply when you use this website or make a donation." />
      <section className="container-page max-w-3xl py-16">
        <div className="prose-gpf">
          <p><em>Last updated: December 2026.</em></p>
          <h2>About these terms</h2>
          <p>This website is operated by GODS PLAN FOUNDATION, an independent charitable foundation. By using the website you agree to these terms. If you do not agree, please do not use the website.</p>

          <h2>Donations</h2>
          <ul>
            <li>Donations are voluntary gifts to support the foundation&apos;s charitable work. They are not payments for goods or services.</li>
            <li>Online payments are processed by Paystack. A donation is recorded as successful only after it has been verified with the payment provider.</li>
            <li>Where you designate a project, we will use your gift for that project. If a project is fully funded, cannot proceed or is changed, we may apply the gift to a closely related purpose or to our general fund, in line with our charitable objectives.</li>
            <li>If you believe a donation was made in error, please <Link href="/contact">contact us</Link> promptly with your donation reference. Refunds are considered case by case.</li>
            <li>Bank transfers and Mobile Money donations should only be made to the account details published on this official website.</li>
          </ul>

          <h2>Acceptable use</h2>
          <p>You must not misuse the website, including by submitting false information, attempting unauthorised access to administrative areas, introducing malicious code or sending spam through our forms.</p>

          <h2>Content and accuracy</h2>
          <p>We aim to keep information accurate and up to date. Project descriptions show planned or current activities; outcomes and figures are published only after verification. Content on this website, including the foundation&apos;s name and logo, may not be used to represent or imply endorsement without our written permission.</p>

          <h2>Links to other websites</h2>
          <p>We are not responsible for the content or privacy practices of external websites linked from this site.</p>

          <h2>Liability</h2>
          <p>The website is provided &quot;as is&quot;. To the extent permitted by law, we are not liable for any loss arising from use of the website, interruptions or errors, except where such liability cannot be excluded by law.</p>

          <h2>Privacy</h2>
          <p>Our use of personal information is explained in our <Link href="/privacy">Privacy Policy</Link>.</p>

          <h2>Governing law</h2>
          <p>These terms are governed by the laws of the Republic of Ghana.</p>
        </div>
      </section>
    </>
  );
}
