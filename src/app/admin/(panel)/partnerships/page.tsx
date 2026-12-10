import { EnquiriesPage } from "@/components/admin/Enquiries";

export const metadata = { title: "Partnerships" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  return <EnquiriesPage kind="partnerships" status={status} />;
}
