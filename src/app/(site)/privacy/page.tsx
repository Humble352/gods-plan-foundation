import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/Blocks";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };
export const revalidate = 3600;

export default async function PrivacyPage() {
  const { contact } = await getSettings();
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy Policy" intro="How GODS PLAN FOUNDATION collects, uses and protects personal information." />
      <section className="container-page max-w-3xl py-16">
        <div className="prose-gpf">
          <p><em>Last updated: December 2026.</em></p>
          <p>GODS PLAN FOUNDATION (&quot;we&quot;, &quot;us&quot;) respects your privacy. This policy explains what personal information we collect through this website, why we collect it and how we protect it. We aim to process personal data in line with applicable data protection law, including Ghana&apos;s Data Protection Act, 2012 (Act 843).</p>

          <h2>Information we collect</h2>
          <ul>
            <li><strong>Donations:</strong> your name, email address, optional phone number, amount, designated project, optional message and preferences (e.g. anonymity). Bank transfers and Mobile Money payments are made through your own bank or mobile wallet; we only see what appears on our statements (such as your name, amount and reference).</li>
            <li><strong>Requests for payment details:</strong> your name, email address, optional phone number, preferred payment method, and optionally an intended amount, project and message — used only to send you our official payment details and acknowledge your gift.</li>
            <li><strong>Volunteer registrations:</strong> name, contact details, location, skills, interests, availability and motivation.</li>
            <li><strong>Partnership and contact enquiries:</strong> the details and message you submit.</li>
            <li><strong>Website usage:</strong> anonymous page-view counts (the page address only). We do not use advertising or tracking cookies. To prevent abuse we process a one-way, salted hash of your IP address for rate limiting; raw IP addresses are not stored by us.</li>
          </ul>

          <h2>How we use information</h2>
          <ul>
            <li>To process and verify donations, issue confirmations and keep accurate financial records.</li>
            <li>To respond to enquiries and coordinate volunteering and partnerships.</li>
            <li>To send updates about our work — only if you have opted in. You can opt out at any time.</li>
            <li>To protect the website from spam, fraud and misuse.</li>
          </ul>

          <h2>Who can access your information</h2>
          <p>Access is restricted by role. For example, donation records are visible only to authorised finance officers and executive oversight, and volunteer and enquiry records only to the officers who handle them. We never sell personal information and never publish donor identities. We share data only with service providers needed to run this website (such as our hosting, database and payment providers) or where required by law.</p>

          <h2>Children and safeguarding</h2>
          <p>Our work involves children, and we treat their information with special care. We do not publish identifiable images or personal information of children without appropriate permission from a parent, guardian or responsible institution, and approval under our safeguarding procedures. Our online forms are intended for adults; volunteers working with children may be asked for additional safeguarding checks.</p>

          <h2>Retention and security</h2>
          <p>We keep financial records for as long as required for accounting, audit and legal purposes, and other records only as long as needed for the purpose they were collected. Data is stored with access controls, encryption in transit and audit logging of financial changes.</p>

          <h2>Your rights</h2>
          <p>You may request access to, correction of or deletion of your personal information (subject to legal record-keeping obligations), and you may withdraw consent for updates at any time. To make a request, please <Link href="/contact">contact us</Link>{contact.email ? <> or email <a href={`mailto:${contact.email}`}>{contact.email}</a></> : null}.</p>

          <h2>Changes</h2>
          <p>We may update this policy from time to time. The latest version will always be published on this page.</p>
        </div>
      </section>
    </>
  );
}
