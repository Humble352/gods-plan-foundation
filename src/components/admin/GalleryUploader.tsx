"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { SelectField, TextArea, TextField } from "@/components/forms/fields";
import { prepareGalleryVideo, saveGalleryVideo, uploadGalleryItem } from "@/app/admin/_actions/content";
import { initialFormState } from "@/lib/validation";

const MAX_PHOTO = 5 * 1024 * 1024;
const MAX_VIDEO = 50 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES: Record<string, string> = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm" };

type Status = { tone: "ok" | "error" | "info"; text: string } | null;

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

function videoMime(file: File) {
  if (Object.values(VIDEO_TYPES).includes(file.type)) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return VIDEO_TYPES[ext] ?? "";
}

/** Grabs a frame about 1 second in as a JPEG, for the gallery thumbnail. Resolves null if the browser cannot read the video. */
function capturePoster(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const done = (b: Blob | null) => { if (!settled) { settled = true; URL.revokeObjectURL(url); resolve(b); } };
    const timer = setTimeout(() => done(null), 10000);
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.onerror = () => { clearTimeout(timer); done(null); };
    video.onloadedmetadata = () => { video.currentTime = Math.min(1, (video.duration || 2) / 2); };
    video.onseeked = () => {
      clearTimeout(timer);
      const w = video.videoWidth, h = video.videoHeight;
      if (!w || !h) return done(null);
      const scale = Math.min(1, 1280 / Math.max(w, h));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => done(b), "image/jpeg", 0.82);
    };
    video.src = url;
  });
}

/** PUTs the file to the one-time signed URL, reporting progress. */
function uploadWithProgress(signedUrl: string, file: File, mime: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const body = new FormData();
    body.append("cacheControl", "31536000");
    body.append("", file.type === mime ? file : new Blob([file], { type: mime }));
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`status ${xhr.status}`)));
    xhr.onerror = () => reject(new Error("network"));
    xhr.send(body);
  });
}

function Check({ name, label, hint }: { name: string; label: string; hint?: string }) {
  return (
    <label className="flex items-start gap-3 text-sm text-slate-700">
      <input type="checkbox" name={name} className="mt-0.5 h-4 w-4 accent-teal-600" />
      <span>{label}{hint && <span className="block text-xs text-slate-500">{hint}</span>}</span>
    </label>
  );
}

const fileInput = "block w-full text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-teal-700 hover:file:bg-teal-100";

export function GalleryUploader({ projects }: { projects: { value: string; label: string }[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [mode, setMode] = useState<"photos" | "video">("photos");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const word = mode === "photos" ? "photograph" : "video";

  async function submitPhotos(form: FormData) {
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return setErrors({ files: "Choose at least one photograph" });
    const bad = files.find((f) => !PHOTO_TYPES.includes(f.type) || f.size > MAX_PHOTO);
    if (bad) return setErrors({ files: `"${bad.name}" is not a JPG, PNG or WebP image under 5 MB (it is ${mb(bad.size)}).` });

    let done = 0;
    const failed: string[] = [];
    let lastMessage = "";
    for (const file of files) {
      setStatus({ tone: "info", text: `Uploading ${done + failed.length + 1} of ${files.length}…` });
      const fd = new FormData();
      for (const [k, v] of form.entries()) if (k !== "files") fd.append(k, v);
      fd.set("image", file);
      const res = await uploadGalleryItem(initialFormState, fd);
      if (res.ok) { done++; lastMessage = res.message; }
      else {
        if (res.errors && Object.keys(res.errors).length) { setErrors(res.errors); setStatus({ tone: "error", text: res.message }); return; }
        failed.push(`${file.name}: ${res.message}`);
      }
    }
    formRef.current?.reset();
    router.refresh();
    if (failed.length) setStatus({ tone: "error", text: `${done} uploaded. Not uploaded: ${failed.join(" · ")}` });
    else if (files.length === 1) setStatus({ tone: "ok", text: lastMessage });
    else {
      const note = form.get("contains_minors") ? " Because they include children, they stay hidden until a safeguarding approver signs off."
        : form.get("is_published") ? " All published." : " Saved as drafts.";
      setStatus({ tone: "ok", text: `${done} photographs uploaded.${note}` });
    }
  }

  async function submitVideo(form: FormData) {
    const file = form.get("video");
    if (!(file instanceof File) || file.size === 0) return setErrors({ video: "Choose a video" });
    const mime = videoMime(file);
    if (!mime) return setErrors({ video: "Upload an MP4, MOV or WebM video." });
    if (file.size > MAX_VIDEO) {
      return setErrors({ video: `This video is ${mb(file.size)}. The limit is 50 MB, roughly 1–2 minutes of phone video. Trim it, or send it to yourself on WhatsApp and save the smaller copy, then try again.` });
    }
    if (String(form.get("title") ?? "").trim().length < 2) return setErrors({ title: "Title is required" });
    if (!form.get("consent_confirmed")) return setErrors({ consent_confirmed: "You must confirm consent." });

    setStatus({ tone: "info", text: "Preparing the video…" });
    const poster = await capturePoster(file);
    const prep = await prepareGalleryVideo({ type: mime, size: file.size });
    if (!prep.ok) return setStatus({ tone: "error", text: prep.message });

    setStatus({ tone: "info", text: `Uploading video (${mb(file.size)})… keep this page open.` });
    setProgress(0);
    try {
      await uploadWithProgress(prep.signedUrl, file, mime, setProgress);
    } catch {
      setProgress(null);
      return setStatus({ tone: "error", text: "The upload was interrupted. Check your internet connection and try again." });
    }
    setProgress(null);
    setStatus({ tone: "info", text: "Saving…" });

    const fd = new FormData();
    for (const [k, v] of form.entries()) if (k !== "video") fd.append(k, v);
    fd.set("video_path", prep.path);
    if (poster) fd.set("poster", new File([poster], "poster.jpg", { type: "image/jpeg" }));
    const res = await saveGalleryVideo(initialFormState, fd);
    if (res.errors) setErrors(res.errors);
    setStatus({ tone: res.ok ? "ok" : "error", text: res.message });
    if (res.ok) { formRef.current?.reset(); router.refresh(); }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setErrors({});
    setStatus(null);
    setBusy(true);
    try {
      const form = new FormData(e.currentTarget);
      await (mode === "photos" ? submitPhotos(form) : submitVideo(form));
    } catch (err) {
      console.error(err);
      setStatus({ tone: "error", text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      <div role="tablist" aria-label="What are you uploading?" className="inline-flex rounded-full bg-slate-100 p-1 text-sm font-semibold">
        {(["photos", "video"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} disabled={busy}
            onClick={() => { setMode(m); setErrors({}); setStatus(null); }}
            className={`rounded-full px-4 py-1.5 ${mode === m ? "bg-white text-navy-900 shadow-sm" : "text-slate-600 hover:text-navy-900"}`}>
            {m === "photos" ? "Photographs" : "Video"}
          </button>
        ))}
      </div>

      {mode === "photos" ? (
        <div key="photos">
          <label htmlFor="files" className="label">Photographs <span className="font-normal text-slate-400">(JPG, PNG or WebP, max 5 MB each; you can choose several)</span></label>
          <input id="files" name="files" type="file" multiple accept="image/jpeg,image/png,image/webp" className={fileInput} />
          {errors.files && <p className="field-error">{errors.files}</p>}
          {errors.image && <p className="field-error">{errors.image}</p>}
        </div>
      ) : (
        <div key="video">
          <label htmlFor="video" className="label">Video <span className="font-normal text-slate-400">(MP4, MOV or WebM, max 50 MB ≈ 1–2 minutes)</span></label>
          <input id="video" name="video" type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" className={fileInput} />
          {errors.video && <p className="field-error">{errors.video}</p>}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Title" name="title" required error={errors.title} maxLength={120}
          hint={mode === "photos" ? "Used for every photograph in this upload" : undefined} />
        <TextField label="Date taken" name="taken_on" type="date" />
      </div>
      <TextArea label="Caption" name="caption" rows={2} maxLength={300} hint="Never include children's names, schools or locations that could identify them." />
      <SelectField label="Related project" name="project_id" options={projects} placeholder="None" />
      <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-900">Safeguarding &amp; consent</p>
        <Check name="consent_confirmed" label={`I confirm consent has been obtained from the people shown (or their parent / guardian / institution) to publish this ${word}${mode === "photos" ? " (and every photograph in this upload)" : ""}.`} />
        {errors.consent_confirmed && <p className="field-error">You must confirm consent.</p>}
        <Check name="contains_minors" label={`This ${word} shows children (under 18).`}
          hint="It will stay unpublished until a Super Admin records safeguarding approval." />
      </div>
      <Check name="is_published" label="Publish immediately (if it does not show children)" />

      {progress !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {status && (
        <div role={status.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border p-4 text-sm ${status.tone === "ok" ? "border-teal-200 bg-teal-50 text-teal-900" : status.tone === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
          {status.text}{progress !== null && ` ${progress}%`}
        </div>
      )}
      <button type="submit" className="btn-primary" disabled={busy} aria-busy={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {busy ? "Uploading…" : mode === "photos" ? "Upload photographs" : "Upload video"}
      </button>
    </form>
  );
}
