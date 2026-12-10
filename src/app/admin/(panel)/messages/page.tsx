import { EnquiriesPage } from "@/components/admin/Enquiries";

export const metadata = { title: "Messages" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  return <EnquiriesPage kind="messages" status={status} />;
}
