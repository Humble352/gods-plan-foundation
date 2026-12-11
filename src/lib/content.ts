/**
 * Official foundation information supplied by GODS PLAN FOUNDATION.
 * Used as the built-in default and as a fallback if the database is
 * unavailable. Nothing here claims completed projects or impact figures.
 */

export const foundation = {
  name: "GODS PLAN FOUNDATION",
  shortName: "Gods Plan Foundation",
  tagline: "Giving Hope. Building Futures.",
  domain: "godsplanfoundation.com",
  purpose:
    "GODS PLAN FOUNDATION is an independent charitable foundation dedicated to supporting underprivileged children, orphanages, students and vulnerable communities through charitable initiatives, educational support, mentorship and community development.",
  mission:
    "To provide support, hope and opportunities to vulnerable individuals and communities through education, welfare, mentorship and humanitarian projects.",
  vision:
    "To build a society where every child and vulnerable individual has access to support, opportunities and the resources needed for a better future.",
  coreAreas: [
    { key: "education", title: "Education", text: "Learning materials, school supplies, mentorship and targeted fee support so children can stay in school and thrive." },
    { key: "child-welfare", title: "Child welfare", text: "Care, essentials and joyful experiences for children in orphanages, children's homes and vulnerable families." },
    { key: "community", title: "Community development", text: "Working alongside communities on practical improvements and support for vulnerable households." },
    { key: "youth", title: "Youth development", text: "Leadership, career guidance, financial literacy and digital skills for the next generation." },
    { key: "humanitarian", title: "Humanitarian support", text: "Relief with dignity — food, clothing and hygiene essentials for people facing hardship." },
  ],
  values: [
    { title: "Compassion", text: "We serve every person with dignity, kindness and respect." },
    { title: "Integrity", text: "We are honest stewards of every gift entrusted to us." },
    { title: "Transparency", text: "We keep clear records and report openly on how funds are used." },
    { title: "Safeguarding", text: "We put the safety, privacy and wellbeing of children first." },
    { title: "Partnership", text: "We work with communities, institutions and donors — never in isolation." },
    { title: "Accountability", text: "Financial duties are separated and reviewed, so no single person controls funds alone." },
  ],
} as const;

export type ProjectStatus = "planned" | "active" | "paused" | "completed";

export type Project = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  category: string | null;
  summary: string;
  description: string | null;
  activities: string[];
  frequency: string | null;
  status: ProjectStatus;
  cover_image_url: string | null;
  accepts_donations: boolean;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
};

export type TeamMember = {
  id: string;
  name: string | null;
  position: string;
  responsibilities: string | null;
  bio: string | null;
  photo_url: string | null;
  public_email: string | null;
  sort_order: number;
  is_published: boolean;
};

export type NewsPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  cover_image_url: string | null;
  is_published: boolean;
  published_at: string | null;
};

export type GalleryItem = {
  id: string;
  title: string;
  caption: string | null;
  media_type: "image" | "video";
  image_url: string | null; // for a video: its poster frame, if one was captured
  video_url: string | null;
  taken_on: string | null;
  project_id: string | null;
};

export type ImpactReport = {
  id: string;
  slug: string;
  title: string;
  period_label: string | null;
  summary: string | null;
  body: string | null;
  metrics: { label: string; value: string }[];
  file_url: string | null;
  published_at: string | null;
};

export type FinancialReport = {
  id: string;
  title: string;
  period_start: string;
  period_end: string;
  published_at: string | null;
  snapshot: {
    donations_total_minor: number;
    donations_count: number;
    expenditure_total_minor: number;
    expenditure_count: number;
    by_project: { project: string; donations_minor: number; expenditure_minor: number }[];
  };
};

const p = (
  slug: string, title: string, subtitle: string, category: string, summary: string, description: string,
  activities: string[], frequency: string, is_featured: boolean, sort_order: number,
): Project => ({
  id: slug, slug, title, subtitle, category, summary, description, activities, frequency,
  status: "planned", cover_image_url: null, accepts_donations: true, is_featured, is_published: true, sort_order,
});

export const defaultProjects: Project[] = [
  p("hearts-of-hope", "Hearts of Hope", "Orphanage & Children's Home Outreach", "Child welfare",
    "Bringing food, essentials, learning materials and joy to children living in orphanages and children's homes.",
    "Hearts of Hope is our outreach to orphanages and children's homes. Each visit is planned with the home's leadership to meet real, current needs — from groceries and hygiene products to learning materials and recreational activities that give children time to simply be children.",
    ["Food and groceries", "Clothing and footwear", "Hygiene products", "Educational materials", "Recreational activities"],
    "Quarterly (planned)", true, 1),
  p("back-to-school", "Back-to-School Initiative", "Educational Support", "Education",
    "Equipping students with the supplies, mentorship and — where funding allows — fee support they need to stay in school.",
    "The Back-to-School Initiative helps children and young people start each academic year prepared. We provide essential learning supplies, support with uniforms, educational mentorship, and targeted school-fee assistance where funding allows.",
    ["Exercise books and stationery", "School bags and supplies", "Uniform support", "Educational mentorship", "Targeted school-fee assistance (where funding allows)"],
    "Once or twice a year (planned)", true, 2),
  p("future-leaders", "Future Leaders Programme", "Youth Mentorship & Development", "Youth development",
    "Workshops and mentorship that build leadership, financial literacy, digital skills and entrepreneurial confidence in young people.",
    "The Future Leaders Programme invests in young people through practical workshops and mentorship — helping them discover their potential, plan their careers and gain skills for the modern economy.",
    ["Career guidance", "Leadership development", "Financial literacy", "Digital skills", "Entrepreneurship education", "Personal development"],
    "Quarterly or periodic workshops (planned)", true, 3),
  p("community-care", "Community Care Initiative", "Community Support & Relief", "Community development",
    "Practical relief and support for vulnerable families and community improvement activities.",
    "The Community Care Initiative responds to the needs of vulnerable families and communities with practical support — food, clothing and hygiene kits — and community improvement activities carried out together with local leaders.",
    ["Food distribution", "Clothing donations", "Hygiene kits", "Vulnerable-family support", "Community improvement activities"],
    "As needs are identified", false, 4),
  p("christmas-giving", "Christmas Giving Project", "End-of-Year Charity Outreach", "Humanitarian support",
    "An end-of-year outreach sharing food, gifts, clothing and joy with children and families in need.",
    "The Christmas Giving Project closes each year with an outreach of love — sharing food, gifts, clothing and essential items, along with appropriate, well-supervised activities for children.",
    ["Food", "Gifts", "Clothing", "Essential items", "Appropriate children's activities"],
    "Annually (planned)", false, 5),
];

const t = (sort_order: number, name: string | null, position: string, responsibilities: string): TeamMember => ({
  id: `team-${sort_order}`, name, position, responsibilities, bio: null, photo_url: null, public_email: null,
  sort_order, is_published: true,
});

export const defaultTeam: TeamMember[] = [
  t(1, "Nancy Bempeh", "President / Executive Director", "Overall leadership, direction, representation and executive oversight."),
  t(2, "Samuel Asante", "Vice President", "Supports the President and coordinates the executive team."),
  t(3, null, "General Secretary", "Administration, meeting agendas, minutes, correspondence and organisational records."),
  t(4, "Angelina Opoku", "Treasurer", "Budgets, donation records, expenditure records and financial reporting."),
  t(5, "Priscilla Boahen", "Financial Secretary", "Records contributions and all financial transactions."),
  t(6, "Aboagye Joseph", "Director of Partnerships", "Relationships with sponsors, donors, businesses, institutions and community partners."),
  t(7, "Samuel Asante", "Director of Public Relations", "Branding, public communications, social media and responsible documentation of activities."),
  t(8, "Mary Awaafo", "Director of Welfare", "Identifies needs, plans projects, coordinates outreach logistics and evaluates programme outcomes."),
];

export type ContactSettings = { email: string; phone: string; whatsapp: string; address: string; office_hours: string };
export type SocialSettings = Record<"facebook" | "instagram" | "x" | "linkedin" | "youtube" | "tiktok", string>;
export type OrganisationSettings = { registration_status: string; registration_number: string; country: string };
export type ManualDonationSettings = {
  bank: { enabled: boolean; bank_name: string; account_name: string; account_number: string; branch: string; swift: string };
  momo: { enabled: boolean; network: string; account_name: string; number: string };
  other: string;
  reference_instructions: string;
};
export type ImpactHighlight = { label: string; value: string; note?: string };

export type PublicSettings = {
  contact: ContactSettings;
  social: SocialSettings;
  organisation: OrganisationSettings;
  manualDonation: ManualDonationSettings;
  impactHighlights: ImpactHighlight[];
};

export const defaultSettings: PublicSettings = {
  contact: { email: "", phone: "", whatsapp: "", address: "", office_hours: "" },
  social: { facebook: "", instagram: "", x: "", linkedin: "", youtube: "", tiktok: "" },
  organisation: { registration_status: "", registration_number: "", country: "Ghana" },
  manualDonation: {
    bank: { enabled: false, bank_name: "", account_name: "", account_number: "", branch: "", swift: "" },
    momo: { enabled: false, network: "", account_name: "", number: "" },
    other: "",
    reference_instructions: "Please use your full name and the project name as the payment reference.",
  },
  impactHighlights: [],
};

export const statusLabel: Record<ProjectStatus, string> = {
  planned: "Planned",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
};
