"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertPermission, AuthError, friendlyDbError } from "@/lib/auth";
import { createVideoUpload, isVideoPath, mediaPathFromUrl, removeUpload, storeUpload, UploadError, verifyVideoUpload } from "@/lib/upload";
import type { FormState } from "@/lib/validation";
import { bool, fail, guard, int, isUuid, ok, optDate, optStr, slugify, str } from "./helpers";

const STATUSES = ["planned", "active", "paused", "completed"] as const;

function refreshPublic(...paths: string[]) {
  ["/", ...paths].forEach((p) => revalidatePath(p));
}

/** Handles an optional image upload + optional "remove image" checkbox. Returns the URL to store (or undefined = unchanged). */
async function resolveImage(form: FormData, field: string, current: string | null, folder: string) {
  const uploaded = await storeUpload(form.get(field) as File | null, { bucket: "media", folder });
  if (uploaded) {
    await removeUpload("media", mediaPathFromUrl(current));
    return uploaded.publicUrl;
  }
  if (bool(form, `${field}_remove`)) {
    await removeUpload("media", mediaPathFromUrl(current));
    return null;
  }
  return undefined;
}

// ------------------------------------------------------------------ projects
export async function saveProject(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    const title = str(form, "title");
    const summary = str(form, "summary");
    const slug = slugify(str(form, "slug") || title);
    const status = str(form, "status") as (typeof STATUSES)[number];
    const errors: Record<string, string> = {};
    if (title.length < 3) errors.title = "Title is required";
    if (summary.length < 10) errors.summary = "Add a short summary (at least 10 characters)";
    if (!slug) errors.slug = "Slug is required";
    if (!STATUSES.includes(status)) errors.status = "Choose a status";
    if (Object.keys(errors).length) return fail("Please correct the highlighted fields.", errors);

    let current: string | null = null;
    if (id) {
      if (!isUuid(id)) return fail("Invalid project.");
      const { data } = await supabase.from("projects").select("cover_image_url").eq("id", id).single();
      current = data?.cover_image_url ?? null;
    }
    const image = await resolveImage(form, "cover", current, "projects");
    const row = {
      title, slug, summary,
      subtitle: optStr(form, "subtitle"), category: optStr(form, "category"),
      description: optStr(form, "description"),
      activities: str(form, "activities").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30),
      frequency: optStr(form, "frequency"), status,
      accepts_donations: bool(form, "accepts_donations"), is_featured: bool(form, "is_featured"),
      is_published: bool(form, "is_published"), sort_order: int(form, "sort_order"),
      ...(image !== undefined ? { cover_image_url: image } : {}),
    };
    const { error } = id
      ? await supabase.from("projects").update(row).eq("id", id)
      : await supabase.from("projects").insert(row);
    if (error) return fail(friendlyDbError(error));
    refreshPublic("/projects", `/projects/${slug}`, "/donate");
    if (!id) redirect("/admin/projects?saved=1");
    return ok("Project saved.");
  });
}

export async function deleteProject(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid project.");
    const { data } = await supabase.from("projects").select("cover_image_url").eq("id", id).single();
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) {
      return fail(error.code === "23503"
        ? "This project has budgets or expenditures linked to it. Unpublish it instead of deleting."
        : friendlyDbError(error));
    }
    await removeUpload("media", mediaPathFromUrl(data?.cover_image_url));
    refreshPublic("/projects");
    redirect("/admin/projects?deleted=1");
  });
}

// ------------------------------------------------------------------ news
export async function saveNews(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("content");
    const id = str(form, "id");
    const title = str(form, "title");
    const slug = slugify(str(form, "slug") || title);
    const body = str(form, "body");
    if (title.length < 3) return fail("Please correct the highlighted fields.", { title: "Title is required" });
    if (!slug) return fail("Please correct the highlighted fields.", { slug: "Slug is required" });
    const isPublished = bool(form, "is_published");
    const date = optDate(form, "published_at");

    let current: string | null = null;
    if (id) {
      if (!isUuid(id)) return fail("Invalid post.");
      const { data } = await supabase.from("news_posts").select("cover_image_url").eq("id", id).single();
      current = data?.cover_image_url ?? null;
    }
    const image = await resolveImage(form, "cover", current, "news");
    const row = {
      title, slug, body: body.slice(0, 50000), excerpt: optStr(form, "excerpt"),
      is_published: isPublished,
      published_at: isPublished ? (date ? new Date(`${date}T08:00:00Z`).toISOString() : new Date().toISOString()) : (date ? new Date(`${date}T08:00:00Z`).toISOString() : null),
      ...(image !== undefined ? { cover_image_url: image } : {}),
      ...(!id ? { author_id: userId } : {}),
    };
    const { error } = id ? await supabase.from("news_posts").update(row).eq("id", id) : await supabase.from("news_posts").insert(row);
    if (error) return fail(friendlyDbError(error));
    refreshPublic("/news", `/news/${slug}`);
    if (!id) redirect("/admin/news?saved=1");
    return ok("Post saved.");
  });
}

export async function deleteNews(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid post.");
    const { data } = await supabase.from("news_posts").select("cover_image_url").eq("id", id).single();
    const { error } = await supabase.from("news_posts").delete().eq("id", id);
    if (error) return fail(friendlyDbError(error));
    await removeUpload("media", mediaPathFromUrl(data?.cover_image_url));
    refreshPublic("/news");
    redirect("/admin/news?deleted=1");
  });
}

// ------------------------------------------------------------------ team
export async function saveTeamMember(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    const position = str(form, "position");
    if (position.length < 2) return fail("Please correct the highlighted fields.", { position: "Position is required" });
    const email = str(form, "public_email");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail("Please correct the highlighted fields.", { public_email: "Enter a valid email" });

    let current: string | null = null;
    if (id) {
      if (!isUuid(id)) return fail("Invalid team member.");
      const { data } = await supabase.from("team_members").select("photo_url").eq("id", id).single();
      current = data?.photo_url ?? null;
    }
    const image = await resolveImage(form, "photo", current, "team");
    const row = {
      name: optStr(form, "name"), position, responsibilities: optStr(form, "responsibilities"),
      bio: optStr(form, "bio"), public_email: email || null, sort_order: int(form, "sort_order"),
      is_published: bool(form, "is_published"),
      ...(image !== undefined ? { photo_url: image } : {}),
    };
    const { error } = id ? await supabase.from("team_members").update(row).eq("id", id) : await supabase.from("team_members").insert(row);
    if (error) return fail(friendlyDbError(error));
    refreshPublic("/team");
    if (!id) redirect("/admin/team?saved=1");
    return ok("Team profile saved.");
  });
}

export async function deleteTeamMember(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid team member.");
    const { data } = await supabase.from("team_members").select("photo_url").eq("id", id).single();
    const { error } = await supabase.from("team_members").delete().eq("id", id);
    if (error) return fail(friendlyDbError(error));
    await removeUpload("media", mediaPathFromUrl(data?.photo_url));
    refreshPublic("/team");
    redirect("/admin/team?deleted=1");
  });
}

// ------------------------------------------------------------------ gallery
export async function uploadGalleryItem(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("content");
    const title = str(form, "title");
    if (title.length < 2) return fail("Please correct the highlighted fields.", { title: "Title is required" });
    const consent = bool(form, "consent_confirmed");
    const minors = bool(form, "contains_minors");
    if (!consent) return fail("You must confirm that consent has been obtained for this photograph.", { consent_confirmed: "Required" });
    const projectId = str(form, "project_id");

    const uploaded = await storeUpload(form.get("image") as File | null, { bucket: "media", folder: "gallery" });
    if (!uploaded?.publicUrl) return fail("Choose an image to upload.", { image: "Choose an image" });

    // Images of children are never published until a safeguarding approver signs off.
    const publish = bool(form, "is_published") && !minors;
    const { error } = await supabase.from("gallery_items").insert({
      title, caption: optStr(form, "caption"), image_path: uploaded.path, image_url: uploaded.publicUrl,
      project_id: isUuid(projectId) ? projectId : null, taken_on: optDate(form, "taken_on"),
      contains_minors: minors, consent_confirmed: consent, is_published: publish, created_by: userId,
    });
    if (error) {
      await removeUpload("media", uploaded.path);
      return fail(friendlyDbError(error));
    }
    refreshPublic("/gallery");
    return ok(minors
      ? "Uploaded. Because it includes children, it will stay hidden until a safeguarding approver signs off."
      : publish ? "Uploaded and published." : "Uploaded as a draft.");
  });
}

/** Step 1 of a video upload: role check, then a one-time URL the browser uploads the file to. */
export async function prepareGalleryVideo(info: { type: string; size: number }):
  Promise<{ ok: true; path: string; signedUrl: string } | { ok: false; message: string }> {
  try {
    await assertPermission("content");
    const { path, signedUrl } = await createVideoUpload(String(info?.type ?? ""), Number(info?.size));
    return { ok: true, path, signedUrl };
  } catch (e) {
    if (e instanceof UploadError || e instanceof AuthError) return { ok: false, message: e.message };
    console.error("[prepareGalleryVideo]", e);
    return { ok: false, message: "The upload could not be started. Please try again." };
  }
}

/** Step 2 of a video upload: checks the stored file, then saves the gallery entry. */
export async function saveGalleryVideo(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("content");
    const videoPath = str(form, "video_path");
    if (!isVideoPath(videoPath)) return fail("Invalid video upload.");
    const title = str(form, "title");
    const consent = bool(form, "consent_confirmed");
    if (title.length < 2 || !consent) {
      await removeUpload("videos", videoPath);
      return fail(!consent ? "You must confirm that consent has been obtained for this video." : "Please correct the highlighted fields.",
        { ...(title.length < 2 ? { title: "Title is required" } : {}), ...(!consent ? { consent_confirmed: "Required" } : {}) });
    }
    const minors = bool(form, "contains_minors");
    const projectId = str(form, "project_id");
    const videoUrl = await verifyVideoUpload(videoPath);

    // Optional poster frame captured in the browser; a video without one is still fine.
    let poster: Awaited<ReturnType<typeof storeUpload>> = null;
    try { poster = await storeUpload(form.get("poster") as File | null, { bucket: "media", folder: "gallery" }); } catch { poster = null; }

    const publish = bool(form, "is_published") && !minors;
    const { error } = await supabase.from("gallery_items").insert({
      media_type: "video", title, caption: optStr(form, "caption"),
      video_path: videoPath, video_url: videoUrl, image_path: poster?.path ?? null, image_url: poster?.publicUrl ?? null,
      project_id: isUuid(projectId) ? projectId : null, taken_on: optDate(form, "taken_on"),
      contains_minors: minors, consent_confirmed: consent, is_published: publish, created_by: userId,
    });
    if (error) {
      await removeUpload("videos", videoPath);
      await removeUpload("media", poster?.path);
      return fail(friendlyDbError(error));
    }
    refreshPublic("/gallery");
    return ok(minors
      ? "Video uploaded. Because it includes children, it will stay hidden until a safeguarding approver signs off."
      : publish ? "Video uploaded and published." : "Video uploaded as a draft.");
  });
}

export async function setGalleryPublished(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid item.");
    const { error } = await supabase.from("gallery_items").update({ is_published: bool(form, "publish") }).eq("id", id);
    if (error) return fail(error.code === "23514" ? "Photos and videos of children need safeguarding approval before publishing." : friendlyDbError(error));
    refreshPublic("/gallery");
    return ok("Updated.");
  });
}

export async function approveGallerySafeguarding(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("safeguardingApprove");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid item.");
    const { error } = await supabase.from("gallery_items")
      .update({ safeguarding_approved_by: userId, safeguarding_approved_at: new Date().toISOString() }).eq("id", id);
    if (error) return fail(friendlyDbError(error));
    revalidatePath("/admin/gallery");
    return ok("Safeguarding approval recorded.");
  });
}

export async function deleteGalleryItem(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid item.");
    const { data } = await supabase.from("gallery_items").select("image_path, video_path").eq("id", id).single();
    const { error } = await supabase.from("gallery_items").delete().eq("id", id);
    if (error) return fail(friendlyDbError(error));
    await removeUpload("media", data?.image_path);
    await removeUpload("videos", data?.video_path);
    refreshPublic("/gallery");
    return ok("Deleted.");
  });
}

// ------------------------------------------------------------------ impact reports
function parseMetrics(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 12).map((l) => {
    const [label, ...rest] = l.split(":");
    return { label: label.trim().slice(0, 80), value: rest.join(":").trim().slice(0, 40) };
  }).filter((m) => m.label && m.value);
}

export async function saveImpactReport(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("content");
    const id = str(form, "id");
    const title = str(form, "title");
    const slug = slugify(str(form, "slug") || title);
    if (title.length < 3) return fail("Please correct the highlighted fields.", { title: "Title is required" });
    const fileUrl = str(form, "file_url");
    if (fileUrl && !/^https:\/\//.test(fileUrl)) return fail("Please correct the highlighted fields.", { file_url: "Must be an https:// link" });
    const projectId = str(form, "project_id");
    const isPublished = bool(form, "is_published");
    const row = {
      title, slug, period_label: optStr(form, "period_label"), summary: optStr(form, "summary"), body: optStr(form, "body"),
      metrics: parseMetrics(str(form, "metrics")), file_url: fileUrl || null,
      project_id: isUuid(projectId) ? projectId : null, is_published: isPublished,
      published_at: isPublished ? new Date().toISOString() : null,
      ...(!id ? { created_by: userId } : {}),
    };
    if (id && !isUuid(id)) return fail("Invalid report.");
    const { error } = id ? await supabase.from("impact_reports").update(row).eq("id", id) : await supabase.from("impact_reports").insert(row);
    if (error) return fail(friendlyDbError(error));
    refreshPublic("/impact");
    if (!id) redirect("/admin/impact?saved=1");
    return ok("Impact report saved.");
  });
}

export async function deleteImpactReport(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("content");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid report.");
    const { error } = await supabase.from("impact_reports").delete().eq("id", id);
    if (error) return fail(friendlyDbError(error));
    refreshPublic("/impact");
    redirect("/admin/impact?deleted=1");
  });
}

export async function saveImpactHighlights(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("content");
    const items = str(form, "highlights").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8).map((l) => {
      const [label, value, note] = l.split("|").map((s) => s.trim());
      return { label: (label ?? "").slice(0, 60), value: (value ?? "").slice(0, 30), ...(note ? { note: note.slice(0, 100) } : {}) };
    }).filter((h) => h.label && h.value);
    if (!bool(form, "verified") && items.length) return fail("Please confirm the figures have been verified before publishing them.");
    const { error } = await supabase.from("site_settings")
      .upsert({ key: "impact.highlights", value: items, is_public: true, updated_by: userId });
    if (error) return fail(friendlyDbError(error));
    refreshPublic("/impact");
    return ok(items.length ? "Impact highlights published." : "Impact highlights cleared.");
  });
}
