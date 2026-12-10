export type AdminRole =
  | "super_admin" | "content_manager" | "outreach_manager"
  | "treasurer" | "financial_secretary" | "auditor";

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin (Executive oversight)",
  content_manager: "Content Manager",
  outreach_manager: "Outreach Manager",
  treasurer: "Treasurer",
  financial_secretary: "Financial Secretary",
  auditor: "Auditor (read-only finance)",
};

export const ALL_ROLES = Object.keys(ROLE_LABELS) as AdminRole[];

/** Mirrors the database RLS policies — the database remains the final authority. */
export const PERMISSIONS = {
  content: ["super_admin", "content_manager"],
  outreach: ["super_admin", "outreach_manager"],
  financeRead: ["super_admin", "treasurer", "financial_secretary", "auditor"],
  recordDonation: ["treasurer", "financial_secretary"],
  verifyDonation: ["treasurer", "super_admin"],
  submitExpenditure: ["treasurer", "financial_secretary"],
  reviewExpenditure: ["treasurer", "super_admin"],
  budgetCreate: ["treasurer", "financial_secretary"],
  budgetApprove: ["treasurer", "super_admin"],
  reportPrepare: ["treasurer", "financial_secretary"],
  reportApprove: ["super_admin", "auditor", "treasurer"],
  reportPublish: ["super_admin", "treasurer"],
  financeSettings: ["super_admin", "treasurer"],
  donationRequests: ["super_admin", "treasurer", "financial_secretary", "auditor"],
  donationRequestsHandle: ["super_admin", "treasurer", "financial_secretary"],
  safeguardingApprove: ["super_admin"],
  users: ["super_admin"],
  audit: ["super_admin", "auditor"],
} as const satisfies Record<string, readonly AdminRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export const can = (role: AdminRole | null | undefined, permission: Permission) =>
  !!role && (PERMISSIONS[permission] as readonly AdminRole[]).includes(role);
