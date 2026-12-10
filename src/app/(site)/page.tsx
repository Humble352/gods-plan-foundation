import Link from "next/link";
import {
  ArrowRight, BookOpen, Eye, HandHeart, Handshake, Heart, ShieldCheck, Sparkles, Target, Users, Baby, Globe2, Scale,
} from "lucide-react";
import { CtaBand, formatDate, PlaceholderNote, ProjectCard, SectionHeading } from "@/components/site/Blocks";
import { Illustration } from "@/components/site/Illustration";
import { foundation } from "@/lib/content";
import { getNews, getProjects, getSettings } from "@/lib/data";

export const revalidate = 300;

const areaIcons: Record<string, typeof Heart> = {
  education: BookOpen, "child-welfare": Baby, community: Users, youth: Sparkles, humanitarian: Globe2,
};

export default async function HomePage() {
  const [projects, news, settings] = await Promise.all([getProjects(), getNews(3), getSettings()]);
  const featured = projects.filter((p) => p.is_featured).slice(0, 3);
  const showcase = featured.length ? featured : projects.slice(0, 3);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute -top-40 right-0 h-[32rem] w-[32rem] rounded-full bg-teal-500/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-48 -left-24 h-[28rem] w-[28rem] rounded-full bg-navy-500/40 blur-3xl" aria-hidden />
        <div className="container-page relative grid items-center gap-14 py-20 sm:py-24 lg:grid-cols-12 lg:py-28">
          <div className="lg:col-span-6">
            <p className="eyebrow animate-fade-up text-teal-200">
              <span className="h-px w-8 bg-teal-300" aria-hidden /> An independent charitable foundation
            </p>
            <h1 className="mt-6 animate-fade-up font-display text-5xl leading-[1.04] font-semibold tracking-tight text-white [animation-delay:80ms] sm:text-6xl lg:text-7xl">
              Giving Hope.
              <span className="block bg-gradient-to-r from-teal-200 via-teal-300 to-gold-300 bg-clip-text text-transparent">
                Building Futures.
              </span>
            </h1>
            <p className="mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-slate-300 [animation-delay:160ms]">
              <strong className="font-semibold text-white">{foundation.name}</strong> supports underprivileged children,
              orphanages, students and vulnerable communities through education, welfare, mentorship and
              community development.
            </p>
            <div className="mt-9 flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
              <Link href="/donate" className="btn-primary px-7 py-3.5 text-[15px]">
                <Heart className="h-4 w-4" aria-hidden /> Donate now
              </Link>
              <Link href="/about" className="btn-ghost-light px-7 py-3.5 text-[15px]">
                Learn more <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <ul className="mt-10 flex animate-fade-up flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300 [animation-delay:320ms]">
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-teal-300" aria-hidden /> Securely verified payments</li>
              <li className="flex items-center gap-2"><Scale className="h-4 w-4 text-teal-300" aria-hidden /> Independent financial review</li>
              <li className="flex items-center gap-2"><Baby className="h-4 w-4 text-teal-300" aria-hidden /> Child safeguarding first</li>
            </ul>
          </div>

          <div className="relative lg:col-span-6" aria-hidden>
            <div className="relative mx-auto grid max-w-lg grid-cols-6 grid-rows-6 gap-4 sm:h-[30rem]">
              <Illustration variant="hearts-of-hope" className="col-span-4 row-span-4 h-56 rounded-3xl shadow-2xl shadow-black/40 sm:h-auto" iconSize="h-16 w-16" />
              <Illustration variant="back-to-school" className="col-span-2 row-span-3 hidden rounded-3xl shadow-xl shadow-black/30 sm:block" iconSize="h-9 w-9" />
              <Illustration variant="future-leaders" className="col-span-2 row-span-3 hidden rounded-3xl shadow-xl shadow-black/30 sm:block" iconSize="h-9 w-9" />
              <Illustration variant="community-care" className="col-span-4 row-span-2 hidden rounded-3xl shadow-xl shadow-black/30 sm:block" iconSize="h-9 w-9" />
              <div className="absolute -bottom-6 -left-4 hidden animate-float rounded-2xl bg-white p-4 text-navy-900 shadow-2xl sm:block">
                <p className="text-[11px] font-semibold tracking-widest text-teal-600 uppercase">Our focus</p>
                <p className="mt-1 font-display text-lg font-semibold">5 core programme areas</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTRO + CORE AREAS */}
      <section className="container-page py-20 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Who we are" title="Compassion, put into practice" />
            <p className="lead mt-5">{foundation.purpose}</p>
            <Link href="/about" className="mt-7 inline-flex items-center gap-2 font-semibold text-teal-700 hover:text-teal-800">
              Read our story <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {foundation.coreAreas.map((a, i) => {
              const Icon = areaIcons[a.key] ?? Heart;
              return (
                <li key={a.key} className={`card card-hover p-6 ${i === 4 ? "sm:col-span-2" : ""}`}>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-navy-900">{a.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{a.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* MISSION & VISION */}
      <section className="bg-slate-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading center eyebrow="What guides us" title="Our mission and vision" />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="card relative overflow-hidden p-8 sm:p-10">
              <div className="absolute top-0 right-0 h-32 w-32 translate-x-10 -translate-y-10 rounded-full bg-teal-100" aria-hidden />
              <Target className="relative h-9 w-9 text-teal-600" aria-hidden />
              <h3 className="heading-md relative mt-5">Our Mission</h3>
              <p className="relative mt-3 text-lg leading-relaxed text-slate-600">{foundation.mission}</p>
            </div>
            <div className="relative overflow-hidden rounded-2xl bg-navy-900 p-8 text-white sm:p-10">
              <div className="absolute top-0 right-0 h-32 w-32 translate-x-10 -translate-y-10 rounded-full bg-teal-500/30" aria-hidden />
              <Eye className="relative h-9 w-9 text-teal-300" aria-hidden />
              <h3 className="heading-md relative mt-5 text-white">Our Vision</h3>
              <p className="relative mt-3 text-lg leading-relaxed text-slate-300">{foundation.vision}</p>
            </div>
          </div>
          <div className="mt-8 text-center">
            <Link href="/mission-vision" className="btn-outline">Our values &amp; approach</Link>
          </div>
        </div>
      </section>

      {/* FEATURED PROJECTS */}
      <section className="container-page py-20 sm:py-24">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading eyebrow="Our projects" title="Programmes that meet real needs"
            intro="Five official initiatives, each planned around the needs of the children, students and families we serve." />
          <Link href="/projects" className="btn-outline shrink-0">View all projects <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {showcase.map((p) => <ProjectCard key={p.slug} project={p} />)}
        </div>
      </section>

      {/* IMPACT */}
      <section className="relative overflow-hidden bg-navy-900 py-20 text-white sm:py-24">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="container-page relative">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="eyebrow text-teal-200">Our impact</p>
              <h2 className="heading-lg mt-3 text-white">Measured honestly. Reported openly.</h2>
              <p className="mt-4 text-lg leading-relaxed text-slate-300">
                We publish impact figures only after they have been verified, and financial reports only after
                independent review by a second officer.
              </p>
              <Link href="/impact" className="btn-ghost-light mt-8">See our impact &amp; transparency</Link>
            </div>
            <div className="lg:col-span-7">
              {settings.impactHighlights.length > 0 ? (
                <dl className="grid gap-4 sm:grid-cols-2">
                  {settings.impactHighlights.slice(0, 4).map((h) => (
                    <div key={h.label} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
                      <dt className="text-sm text-slate-300">{h.label}</dt>
                      <dd className="mt-2 font-display text-4xl font-semibold text-white">{h.value}</dd>
                      {h.note && <dd className="mt-1 text-xs text-slate-400">{h.note}</dd>}
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { Icon: ShieldCheck, t: "Verified donations", d: "Every online gift is confirmed directly with our payment provider before it is recorded." },
                    { Icon: Scale, t: "Four-eyes approval", d: "The person who records a transaction can never be the one who approves it." },
                    { Icon: Baby, t: "Safeguarding", d: "No identifiable images of children are published without consent and safeguarding approval." },
                    { Icon: Target, t: "Impact figures", d: "Impact statistics will appear here once verified information is available." },
                  ].map(({ Icon, t, d }) => (
                    <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                      <Icon className="h-6 w-6 text-teal-300" aria-hidden />
                      <p className="mt-3 font-semibold text-white">{t}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{d}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* GET INVOLVED */}
      <section className="container-page py-20 sm:py-24">
        <SectionHeading center eyebrow="Get involved" title="There is a place for you in this work" />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="card card-hover flex flex-col p-8 sm:p-10">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><HandHeart className="h-6 w-6" aria-hidden /></span>
            <h3 className="heading-md mt-5">Volunteer with us</h3>
            <p className="mt-3 flex-1 text-slate-600">Share your time and skills — at outreach events, mentoring workshops, logistics, media or fundraising.</p>
            <Link href="/get-involved#volunteer" className="btn-primary mt-7 self-start">Become a volunteer</Link>
          </div>
          <div className="card card-hover flex flex-col p-8 sm:p-10">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-700"><Handshake className="h-6 w-6" aria-hidden /></span>
            <h3 className="heading-md mt-5">Partner with us</h3>
            <p className="mt-3 flex-1 text-slate-600">Businesses, schools, churches, institutions and NGOs — let&apos;s multiply our impact together.</p>
            <Link href="/get-involved#partner" className="btn-navy mt-7 self-start">Start a partnership</Link>
          </div>
        </div>
      </section>

      {/* NEWS */}
      <section className="bg-slate-50 py-20 sm:py-24">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow="News & updates" title="Latest from the foundation" />
            <Link href="/news" className="btn-outline shrink-0">All news</Link>
          </div>
          {news.length ? (
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {news.map((n) => (
                <article key={n.id} className="card card-hover flex flex-col p-7">
                  <time className="text-xs font-semibold tracking-wider text-teal-600 uppercase" dateTime={n.published_at ?? undefined}>
                    {formatDate(n.published_at)}
                  </time>
                  <h3 className="mt-3 text-lg font-semibold text-navy-900">
                    <Link href={`/news/${n.slug}`} className="hover:text-teal-700">{n.title}</Link>
                  </h3>
                  {n.excerpt && <p className="mt-2 line-clamp-3 flex-1 text-[15px] text-slate-600">{n.excerpt}</p>}
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-10"><PlaceholderNote>News and activity updates will be published here by the foundation&apos;s team.</PlaceholderNote></div>
          )}
        </div>
      </section>

      <CtaBand
        title="Your gift can change a child's story"
        text="Give securely online by card or Mobile Money, or by bank transfer. Choose a project or support our general fund."
        primary={{ label: "Donate now", href: "/donate" }}
        secondary={{ label: "Explore projects", href: "/projects" }}
      />
    </>
  );
}
