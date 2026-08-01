"use client";

import { useState } from "react";

export function CopyPromptButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
        status === "copied"
          ? "bg-emerald-600 text-white"
          : status === "error"
            ? "bg-red-600 text-white"
            : "bg-neutral-900 text-white hover:bg-neutral-700"
      }`}
    >
      {status === "copied" ? "Copied!" : status === "error" ? "Couldn't copy" : "Copy prompt"}
    </button>
  );
}
