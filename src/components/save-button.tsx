"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SaveButton({
  promptId,
  initialSaves,
  initialSaved,
}: {
  promptId: string;
  initialSaves: number;
  initialSaved: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [saves, setSaves] = useState(initialSaves);
  const [pending, setPending] = useState(false);

  async function toggleSave() {
    if (pending) return;
    setPending(true);

    const nextSaved = !saved;
    setSaved(nextSaved);
    setSaves((prev) => (nextSaved ? prev + 1 : prev - 1));

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSaved(!nextSaved);
      setSaves((prev) => (nextSaved ? prev - 1 : prev + 1));
      setPending(false);
      return;
    }

    const { error } = nextSaved
      ? await supabase.from("saves").insert({ prompt_id: promptId, user_id: user.id })
      : await supabase
          .from("saves")
          .delete()
          .match({ prompt_id: promptId, user_id: user.id });

    if (error) {
      setSaved(!nextSaved);
      setSaves((prev) => (nextSaved ? prev - 1 : prev + 1));
    }

    setPending(false);
  }

  return (
    <button
      type="button"
      onClick={toggleSave}
      aria-pressed={saved}
      disabled={pending}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium shadow-sm transition-colors disabled:opacity-70 ${
        saved
          ? "bg-red-600 text-white hover:bg-red-700"
          : "bg-white/90 text-neutral-900 hover:bg-white"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={2}
        className="h-4 w-4"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 4.5c-2-2.5-6-2-7 1.5-1 3 1.5 5.5 7 10.5 5.5-5 8-7.5 7-10.5-1-3.5-5-4-7-1.5z"
        />
      </svg>
      {saves}
    </button>
  );
}
