"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PLATFORMS, type OwnPrompt, type Platform } from "@/lib/types";
import { PlatformTag } from "@/components/platform-tag";
import { MIME_EXTENSIONS, getImageDimensions, scaledHeightFor, storagePathFromPublicUrl } from "@/lib/image-upload";

export function OwnPromptCard({ prompt }: { prompt: OwnPrompt }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  return (
    <div className="mb-4 break-inside-avoid overflow-hidden rounded-2xl bg-neutral-100 shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={prompt.imageUrl}
        alt={prompt.title}
        width={480}
        height={prompt.imageHeight}
        className="w-full object-cover"
      />
      <div className="flex items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-neutral-900">{prompt.title}</p>
          <p className="mt-0.5 text-xs text-neutral-500">{prompt.saves} saves</p>
        </div>
        <PlatformTag platform={prompt.platform} />
      </div>
      <div className="flex gap-2 border-t border-neutral-200 p-3">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-900 hover:bg-neutral-50"
        >
          Edit
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={async () => {
            if (!window.confirm(`Delete "${prompt.title}"? This can't be undone.`)) return;
            setDeleting(true);
            const supabase = createClient();
            const { error } = await supabase.from("prompts").delete().eq("id", prompt.id);
            if (error) {
              setDeleting(false);
              window.alert(`Could not delete: ${error.message}`);
              return;
            }
            const path = storagePathFromPublicUrl(prompt.imageUrl);
            if (path) {
              await supabase.storage.from("prompt-images").remove([path]);
            }
            router.refresh();
          }}
          className="flex-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
        >
          {deleting ? "Deleting…" : "Delete"}
        </button>
      </div>

      {editing && (
        <EditPromptDialog prompt={prompt} onClose={() => setEditing(false)} />
      )}
    </div>
  );
}

function EditPromptDialog({ prompt, onClose }: { prompt: OwnPrompt; onClose: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(prompt.title);
  const [body, setBody] = useState(prompt.body);
  const [platform, setPlatform] = useState<Platform>(prompt.platform);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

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
    setPending(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setPending(false);
      setError("You must be signed in.");
      return;
    }

    let imageUrl = prompt.imageUrl;
    let imageHeight = prompt.imageHeight;
    let oldPathToRemove: string | null = null;

    if (imageFile) {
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

      imageUrl = publicUrl;
      imageHeight = scaledHeightFor(width, height);
      oldPathToRemove = storagePathFromPublicUrl(prompt.imageUrl);
    }

    const { error: updateError } = await supabase
      .from("prompts")
      .update({ title, body, platform, image_url: imageUrl, image_height: imageHeight })
      .eq("id", prompt.id);

    setPending(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    if (oldPathToRemove) {
      await supabase.storage.from("prompt-images").remove([oldPathToRemove]);
    }

    onClose();
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900">Edit prompt</h2>
          <button
            type="button"
            onClick={onClose}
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

          <div className="relative overflow-hidden rounded-lg border border-neutral-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl ?? prompt.imageUrl}
              alt="Preview"
              className="max-h-48 w-full object-cover"
            />
            <label className="absolute right-2 top-2 cursor-pointer rounded-full bg-black/60 px-2 py-1 text-xs text-white hover:bg-black/80">
              Replace
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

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
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
