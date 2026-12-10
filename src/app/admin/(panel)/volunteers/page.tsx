import { EnquiriesPage } from "@/components/admin/Enquiries";

export const metadata = { title: "Volunteers" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  return <EnquiriesPage kind="volunteers" status={status} />;
}
