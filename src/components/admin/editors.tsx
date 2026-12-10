"use client";

/* eslint-disable @next/next/no-img-element */
import { ActionForm } from "./ActionForm";
import { SelectField, TextArea, TextField } from "@/components/forms/fields";
import { saveImpactReport, saveNews, saveProject, saveTeamMember, uploadGalleryItem } from "@/app/admin/_actions/content";
import type { NewsPost, Project, TeamMember } from "@/lib/content";

function Check({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex items-start gap-3 text-sm text-slate-700">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 accent-teal-600" />
      <span>{label}{hint && <span className="block text-xs text-slate-500">{hint}</span>}</span>
    </label>
  );
}

function ImageField({ name, label, current, error }: { name: string; label: string; current?: string | null; error?: string }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label} <span className="font-normal text-slate-400">(JPG, PNG or WebP, max 5 MB)</span></label>
      {current && (
        <div className="mb-3 flex items-center gap-4">
          <img src={current} alt="" className="h-20 w-32 rounded-lg object-cover ring-1 ring-slate-200" />
          <Check name={`${name}_remove`} label="Remove current image" />
        </div>
      )}
      <input id={name} name={name} type="file" accept="image/jpeg,image/png,image/webp"
        className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-teal-700 hover:file:bg-teal-100" />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" }, { value: "active", label: "Active" },
  { value: "paused", label: "Paused" }, { value: "completed", label: "Completed (verified)" },
];

export function ProjectEditor({ project }: { project?: Project }) {
  return (
    <ActionForm action={saveProject} submitLabel={project ? "Save changes" : "Create project"}>
      {(e) => (
        <>
          {project && <input type="hidden" name="id" value={project.id} />}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Title" name="title" required defaultValue={project?.title} error={e.title} maxLength={120} />
            <TextField label="URL slug" name="slug" defaultValue={project?.slug} error={e.slug} hint="Leave blank to generate from the title" maxLength={80} />
            <TextField label="Subtitle" name="subtitle" defaultValue={project?.subtitle ?? ""} maxLength={160} />
            <TextField label="Category" name="category" defaultValue={project?.category ?? ""} maxLength={60} />
          </div>
          <TextArea label="Summary" name="summary" required rows={2} defaultValue={project?.summary} error={e.summary} maxLength={400} />
          <TextArea label="Full description" name="description" rows={6} defaultValue={project?.description ?? ""} maxLength={8000} hint="Separate paragraphs with a blank line." />
          <TextArea label="What the project provides" name="activities" rows={5} defaultValue={project?.activities.join("\n")} hint="One item per line." />
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField label="Frequency" name="frequency" defaultValue={project?.frequency ?? ""} maxLength={120} />
            <SelectField label="Status" name="status" required options={STATUS_OPTIONS} defaultValue={project?.status ?? "planned"} error={e.status}
              hint="Only mark Completed once the outcome is verified." />
            <TextField label="Display order" name="sort_order" type="number" defaultValue={String(project?.sort_order ?? 0)} />
          </div>
          <ImageField name="cover" label="Cover image" current={project?.cover_image_url} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Check name="is_published" label="Published" defaultChecked={project?.is_published ?? true} />
            <Check name="is_featured" label="Feature on homepage" defaultChecked={project?.is_featured} />
            <Check name="accepts_donations" label="Accepts donations" defaultChecked={project?.accepts_donations ?? true} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function NewsEditor({ post }: { post?: NewsPost }) {
  return (
    <ActionForm action={saveNews} submitLabel={post ? "Save changes" : "Create post"}>
      {(e) => (
        <>
          {post && <input type="hidden" name="id" value={post.id} />}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Title" name="title" required defaultValue={post?.title} error={e.title} maxLength={160} />
            <TextField label="URL slug" name="slug" defaultValue={post?.slug} error={e.slug} hint="Leave blank to generate from the title" maxLength={80} />
          </div>
          <TextArea label="Excerpt" name="excerpt" rows={2} defaultValue={post?.excerpt ?? ""} maxLength={300} />
          <TextArea label="Body" name="body" rows={14} defaultValue={post?.body} maxLength={50000}
            hint='Plain text. Blank line = new paragraph. Start a line with "## " for a heading, "- " for a bullet list.' />
          <ImageField name="cover" label="Cover image" current={post?.cover_image_url} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Publish date" name="published_at" type="date" defaultValue={post?.published_at?.slice(0, 10) ?? ""} />
            <div className="pt-8"><Check name="is_published" label="Published" defaultChecked={post?.is_published} /></div>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function TeamEditor({ member }: { member?: TeamMember }) {
  return (
    <ActionForm action={saveTeamMember} submitLabel={member ? "Save changes" : "Add profile"}>
      {(e) => (
        <>
          {member && <input type="hidden" name="id" value={member.id} />}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Name" name="name" defaultValue={member?.name ?? ""} hint="Leave blank if the position is pending appointment." maxLength={120} />
            <TextField label="Position" name="position" required defaultValue={member?.position} error={e.position} maxLength={120} />
          </div>
          <TextArea label="Responsibilities" name="responsibilities" rows={3} defaultValue={member?.responsibilities ?? ""} maxLength={600} />
          <TextArea label="Biography" name="bio" rows={4} defaultValue={member?.bio ?? ""} maxLength={2000} hint="Only add details provided and approved by the team member." />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Public email" name="public_email" type="email" defaultValue={member?.public_email ?? ""} error={e.public_email} hint="Shown publicly — use an official address." />
            <TextField label="Display order" name="sort_order" type="number" defaultValue={String(member?.sort_order ?? 0)} />
          </div>
          <ImageField name="photo" label="Profile photograph" current={member?.photo_url} />
          <Check name="is_published" label="Published" defaultChecked={member?.is_published ?? true} hint="Only publish photographs the person has agreed to share." />
        </>
      )}
    </ActionForm>
  );
}

export function GalleryUploader({ projects }: { projects: { value: string; label: string }[] }) {
  return (
    <ActionForm action={uploadGalleryItem} submitLabel="Upload photograph" resetOnSuccess>
      {(e) => (
        <>
          <ImageField name="image" label="Photograph" error={e.image} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Title" name="title" required error={e.title} maxLength={120} />
            <TextField label="Date taken" name="taken_on" type="date" />
          </div>
          <TextArea label="Caption" name="caption" rows={2} maxLength={300} hint="Never include children's names, schools or locations that could identify them." />
          <SelectField label="Related project" name="project_id" options={projects} placeholder="None" />
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-900">Safeguarding &amp; consent</p>
            <Check name="consent_confirmed" label="I confirm consent has been obtained from the people shown (or their parent / guardian / institution) to publish this photograph." />
            {e.consent_confirmed && <p className="field-error">You must confirm consent.</p>}
            <Check name="contains_minors" label="This photograph shows children (under 18)."
              hint="It will stay unpublished until a Super Admin records safeguarding approval." />
          </div>
          <Check name="is_published" label="Publish immediately (if it does not show children)" />
        </>
      )}
    </ActionForm>
  );
}

export function ImpactEditor({ report, projects }: {
  report?: { id: string; title: string; slug: string; period_label: string | null; summary: string | null; body: string | null;
    metrics: { label: string; value: string }[]; file_url: string | null; project_id: string | null; is_published: boolean };
  projects: { value: string; label: string }[];
}) {
  return (
    <ActionForm action={saveImpactReport} submitLabel={report ? "Save changes" : "Create report"}>
      {(e) => (
        <>
          {report && <input type="hidden" name="id" value={report.id} />}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Title" name="title" required defaultValue={report?.title} error={e.title} maxLength={160} />
            <TextField label="URL slug" name="slug" defaultValue={report?.slug} hint="Leave blank to generate" maxLength={80} />
            <TextField label="Period" name="period_label" defaultValue={report?.period_label ?? ""} hint="e.g. Q1 2027, Christmas 2026" maxLength={60} />
            <SelectField label="Related project" name="project_id" options={projects} placeholder="None" defaultValue={report?.project_id ?? ""} />
          </div>
          <TextArea label="Summary" name="summary" rows={2} defaultValue={report?.summary ?? ""} maxLength={600} />
          <TextArea label="Report" name="body" rows={8} defaultValue={report?.body ?? ""} maxLength={20000} />
          <TextArea label="Verified figures" name="metrics" rows={4} defaultValue={report?.metrics?.map((m) => `${m.label}: ${m.value}`).join("\n")}
            hint='One per line as "Label: Value". Only enter figures you have verified.' />
          <TextField label="Document link (PDF)" name="file_url" type="url" defaultValue={report?.file_url ?? ""} error={e.file_url} hint="Optional https:// link to the full report." />
          <Check name="is_published" label="Published" defaultChecked={report?.is_published} />
        </>
      )}
    </ActionForm>
  );
}
