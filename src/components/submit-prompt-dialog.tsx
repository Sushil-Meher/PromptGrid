"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { PLATFORMS, type Platform } from "@/lib/types";
import { MIME_EXTENSIONS, getImageDimensions, scaledHeightFor } from "@/lib/image-upload";

export function SubmitPromptDialog() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform>(PLATFORMS[0]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  function reset() {
    setTitle("");
    setBody("");
    setImageFile(null);
    setPlatform(PLATFORMS[0]);
    setError(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (file && !MIME_EXTENSIONS[file.type]) {
      setError("Please choose a PNG, JPEG, WebP, or GIF image.");
      setImageFile(null);
      return;
    }
    setError(null);
    setImageFile(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !imageFile) return;

    setPending(true);
    setError(null);

    const supabase = createClient();
    const authorHandle = user.email ? `@${user.email.split("@")[0]}` : "@anonymous";

    let width: number;
    let height: number;
    try {
      ({ width, height } = await getImageDimensions(imageFile));
    } catch {
      setPending(false);
      setError("Could not read that image file.");
      return;
    }

    const extension = MIME_EXTENSIONS[imageFile.type];
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("prompt-images")
      .upload(path, imageFile, { contentType: imageFile.type });

    if (uploadError) {
      setPending(false);
      setError(uploadError.message);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("prompt-images").getPublicUrl(path);

    const { error: insertError } = await supabase.from("prompts").insert({
      title,
      body,
      image_url: publicUrl,
      image_height: scaledHeightFor(width, height),
      platform,
      author_id: user.id,
      author_handle: authorHandle,
    });

    setPending(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setOpen(false);
    reset();
    router.refresh();
  }

  const isRealUser = !!user && !user.is_anonymous;

  return (
    <>
      <button
        type="button"
        onClick={() => (isRealUser ? setOpen(true) : setError("sign-in-required"))}
        className="rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
      >
        Submit prompt
      </button>

      {!isRealUser && error === "sign-in-required" && (
        <p className="absolute right-4 top-14 z-20 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-600 shadow-lg sm:right-6">
          Sign in to submit a prompt.
        </p>
      )}

      {open && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-900">Submit a prompt</h2>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  reset();
                }}
                className="text-neutral-400 hover:text-neutral-700"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input
                required
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400"
              />
              <textarea
                required
                placeholder="The prompt text"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400"
              />

              {previewUrl ? (
                <div className="relative overflow-hidden rounded-lg border border-neutral-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Preview" className="max-h-48 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageFile(null)}
                    className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-1 text-xs text-white hover:bg-black/80"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 px-3 py-6 text-sm text-neutral-500 hover:border-neutral-400">
                  Choose an image (PNG, JPEG, WebP, or GIF)
                  <input
                    required
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}

              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              {error && error !== "sign-in-required" && (
                <p className="text-xs text-red-600">{error}</p>
              )}
              <button
                type="submit"
                disabled={pending || !imageFile}
                className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
              >
                {pending ? "Uploading…" : "Submit"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
