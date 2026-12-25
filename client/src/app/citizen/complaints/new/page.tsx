"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Notice, PageHeading } from "@/components/citizen-ui";
import { useAuth } from "@/features/auth/auth-context";
import { submitComplaint } from "@/features/complaints/complaint-api";
import { readableApiError } from "@/lib/api";
import { useToast } from "@/components/toast-provider";

const categories = ["Household waste", "Illegal dumping", "Overflowing bin", "Construction debris", "Street litter", "Other"];
const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxImageSize = 5 * 1024 * 1024;

export default function NewComplaintPage() {
  const { session } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imageError, setImageError] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [locating, setLocating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const submitLock = useRef(false);

  useEffect(() => {
    if (!image) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    setImageError("");
    if (!selected) return;
    if (!acceptedTypes.has(selected.type)) {
      setImageError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (selected.size > maxImageSize) {
      setImageError("The image must be 5 MB or smaller.");
      return;
    }
    setImage(selected);
  }

  function useCurrentLocation() {
    setError("");
    if (!navigator.geolocation) { setError("Location is not available in this browser. Enter coordinates manually."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => { setLatitude(position.coords.latitude.toFixed(6)); setLongitude(position.coords.longitude.toFixed(6)); setLocating(false); toast.success("Current location added."); },
      () => { const message = "We could not access your location. Check browser permission or enter coordinates manually."; setError(message); toast.error(message); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current || submitted) return;
    setError(""); setSuccess(false); setProgress(0);
    const lat = Number(latitude); const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      const message = "Enter valid latitude and longitude values, or use your current location.";
      setError(message); toast.error(message); return;
    }
    submitLock.current = true;
    setBusy(true);
    try {
      const result = await submitComplaint({
        title: title.trim(), description: description.trim(), category,
        location: { latitude: lat, longitude: lng, ...(address.trim() ? { address: address.trim() } : {}) },
        ...(image ? { image } : {}),
      }, session!.token, setProgress);
      setSuccess(true);
      setSubmitted(true);
      toast.success("Complaint submitted successfully.");
      window.setTimeout(() => router.push(`/citizen/complaints/${result.complaint._id}?submitted=1`), 450);
    } catch (submitError) { const message = await readableApiError(submitError); setError(message); toast.error(message); }
    finally { submitLock.current = false; setBusy(false); }
  }

  return <>
    <PageHeading eyebrow="Help your neighborhood" title="Report a waste issue" description="Share what you have noticed. Accurate details help the response team find the right place." />
    {error && <div className="mb-5"><Notice>{error}</Notice></div>}
    {success && <div className="mb-5"><Notice>{image ? "Your report and photo were received." : "Your report was received."} Opening its details…</Notice></div>}
    <form onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
        <section><div className="mb-5 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-xs font-bold text-green-800">01</span><div><h2 className="text-base font-semibold">Tell us about the issue</h2><p className="text-xs text-slate-500">Describe the waste problem you found.</p></div></div>
          <div className="space-y-4">
            <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Title</span><input required minLength={3} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Overflowing waste near the park entrance" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label>
            <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Category</span><select required value={category} onChange={(event) => setCategory(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-green-600 focus:ring-4 focus:ring-green-50"><option value="">Choose a category</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Description</span><textarea required minLength={5} maxLength={2000} rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tell us what you see and any nearby landmarks…" className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-50" /><span className="mt-1 block text-right text-[11px] text-slate-400">{description.length}/2000</span></label>
          </div>
        </section>
        <div className="h-px bg-slate-100" />
        <section><div className="mb-5 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-xs font-bold text-green-800">02</span><div><h2 className="text-base font-semibold">Where is it?</h2><p className="text-xs text-slate-500">Coordinates are required to submit a report.</p></div></div><button type="button" disabled={locating || busy} onClick={useCurrentLocation} className="shrink-0 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-emerald-50 disabled:opacity-60">{locating ? "Finding location…" : "Use my location"}</button></div>
          <div className="space-y-4">
            <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Address or nearby landmark <span className="font-normal text-slate-400">(optional)</span></span><input maxLength={300} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Area, street or landmark" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Latitude</span><input required type="number" step="any" min="-90" max="90" value={latitude} onChange={(event) => setLatitude(event.target.value)} placeholder="24.8607" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Longitude</span><input required type="number" step="any" min="-180" max="180" value={longitude} onChange={(event) => setLongitude(event.target.value)} placeholder="67.0011" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label></div>
          </div>
        </section>
        <div className="h-px bg-slate-100" />
        <section>
          <div className="mb-4 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-xs font-bold text-green-800">03</span><div><h2 className="text-base font-semibold">Add a photo</h2><p className="text-xs text-slate-500">Optional. JPEG, PNG, or WebP up to 5 MB.</p></div></div>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={chooseImage} className="sr-only" aria-label="Choose a complaint photo" />
          {previewUrl ? <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {/* Local object URL previews the selected file before it is sent. */}
            <img src={previewUrl} alt="Selected complaint photo preview" className="max-h-72 w-full object-contain" />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white p-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-700">{image?.name}</p><p className="text-xs text-slate-500">{((image?.size ?? 0) / (1024 * 1024)).toFixed(2)} MB</p></div><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-emerald-50 disabled:opacity-50">Replace</button><button type="button" disabled={busy} onClick={() => { setImage(null); setImageError(""); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Remove</button></div></div>
          </div> : <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-emerald-300 bg-[#f0fdf4] px-4 py-7 text-center transition hover:border-green-600 hover:bg-emerald-50 disabled:opacity-50"><span className="mb-3 grid size-11 place-items-center rounded-full bg-white text-xl text-green-700 shadow-sm">＋</span><span className="text-sm font-semibold text-green-900">Upload Photo</span><span className="mt-1 text-xs text-green-900/60">Choose from your device or camera</span></button>}
          {imageError && <p role="alert" className="mt-2 text-sm text-red-700">{imageError}</p>}
          {busy && image && <div className="mt-3"><div className="mb-1 flex justify-between text-xs text-slate-600"><span>{progress < 100 ? "Uploading photo…" : "Finishing complaint submission…"}</span><span>{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#15803d] transition-[width]" style={{ width: `${progress}%` }} /></div></div>}
        </section>
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><Link href="/citizen" className="rounded-xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link><button disabled={busy || submitted} type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-800 disabled:opacity-60">{busy && <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}{submitted ? "Submitted" : busy ? "Submitting…" : "Submit report"}</button></div>
      </div>
      <aside className="h-fit rounded-2xl border border-emerald-100 bg-[#f0fdf4] p-5"><h3 className="text-sm font-semibold text-green-950">A helpful report includes</h3><ul className="mt-4 space-y-3 text-xs leading-5 text-green-950/75"><li className="flex gap-2"><span className="font-bold text-[#15803d]">✓</span>A short, clear description</li><li className="flex gap-2"><span className="font-bold text-[#15803d]">✓</span>A useful area or landmark</li><li className="flex gap-2"><span className="font-bold text-[#15803d]">✓</span>Accurate map coordinates</li></ul><p className="mt-5 border-t border-emerald-200 pt-4 text-[11px] leading-5 text-green-900/60">Your report will appear in My Complaints after the server confirms it was saved.</p></aside>
    </form>
  </>;
}
