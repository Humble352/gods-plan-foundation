/* eslint-disable @next/next/no-img-element */
import { InlineAction } from "@/components/admin/ActionForm";
import { GalleryUploader } from "@/components/admin/GalleryUploader";
import { AdminHeader, Badge, Empty, fmtDate, Panel } from "@/components/admin/ui";
import { approveGallerySafeguarding, deleteGalleryItem, setGalleryPublished } from "@/app/admin/_actions/content";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/roles";

export const metadata = { title: "Gallery" };

export default async function GalleryAdmin() {
  const { supabase, profile } = await requireAdmin("content");
  const [{ data: items }, { data: projects }] = await Promise.all([
    supabase.from("gallery_items").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("projects").select("id, title").order("sort_order"),
  ]);
  const canApprove = can(profile.role, "safeguardingApprove");
  return (
    <>
      <AdminHeader title="Gallery" description="Upload photographs and videos of the foundation's work. Anything showing children requires consent and safeguarding approval before it can be published." />
      <Panel title="Upload photographs or a video">
        <GalleryUploader projects={(projects ?? []).map((p) => ({ value: p.id, label: p.title }))} />
      </Panel>
      <Panel title="All photographs and videos">
        {items?.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((g) => {
              const needsApproval = g.contains_minors && !g.safeguarding_approved_by;
              return (
                <li key={g.id} className="overflow-hidden rounded-xl border border-slate-200">
                  {g.media_type === "video" && g.video_url ? (
                    <video src={g.video_url} poster={g.image_url ?? undefined} controls playsInline preload="metadata" className="aspect-[4/3] w-full bg-navy-900 object-contain" />
                  ) : (
                    <img src={g.image_url} alt={g.title} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                  )}
                  <div className="space-y-3 p-4">
                    <div>
                      <p className="font-medium text-navy-900">{g.title}</p>
                      <p className="text-xs text-slate-500">Uploaded {fmtDate(g.created_at)}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {g.media_type === "video" && <Badge tone="gray">video</Badge>}
                      {g.is_published ? <Badge tone="green">published</Badge> : <Badge tone="gray">hidden</Badge>}
                      {g.contains_minors && (needsApproval ? <Badge tone="amber">needs safeguarding approval</Badge> : <Badge tone="green">safeguarding approved</Badge>)}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {needsApproval && canApprove && (
                        <InlineAction action={approveGallerySafeguarding} fields={{ id: g.id }} label="Approve (safeguarding)" variant="primary"
                          confirm="Confirm you have reviewed this item and that appropriate permission for the children shown is on file." />
                      )}
                      {!needsApproval && (
                        <InlineAction action={setGalleryPublished} fields={{ id: g.id, publish: g.is_published ? "false" : "true" }} label={g.is_published ? "Unpublish" : "Publish"} />
                      )}
                      <InlineAction action={deleteGalleryItem} fields={{ id: g.id }} label="Delete" variant="danger" confirm={g.media_type === "video" ? "Delete this video permanently?" : "Delete this photograph permanently?"} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <Empty>Nothing uploaded yet.</Empty>}
      </Panel>
    </>
  );
}
