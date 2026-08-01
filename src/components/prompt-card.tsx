import Link from "next/link";
import type { Prompt } from "@/lib/types";
import { PlatformTag } from "@/components/platform-tag";
import { SaveButton } from "@/components/save-button";

export function PromptCard({ prompt }: { prompt: Prompt }) {
  return (
    <div className="group relative mb-4 break-inside-avoid overflow-hidden rounded-2xl bg-neutral-100 shadow-sm transition-shadow hover:shadow-lg">
      <Link href={`/prompt/${prompt.id}`} className="block">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={prompt.imageUrl}
            alt={prompt.title}
            width={480}
            height={prompt.imageHeight}
            className="w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <div className="flex items-start justify-between gap-2 px-3 pt-3">
          <p className="min-w-0 truncate text-sm font-medium text-neutral-900">
            {prompt.title}
          </p>
          <PlatformTag platform={prompt.platform} />
        </div>
      </Link>
      <div className="px-3 pb-3 pt-0.5">
        {prompt.authorId ? (
          <Link
            href={`/creator/${prompt.authorId}`}
            className="text-xs text-neutral-500 hover:text-neutral-900 hover:underline"
          >
            {prompt.author}
          </Link>
        ) : (
          <span className="text-xs text-neutral-500">{prompt.author}</span>
        )}
      </div>
      <div
        className={`absolute right-3 top-3 transition-opacity group-hover:opacity-100 ${
          prompt.isSaved ? "opacity-100" : "opacity-0"
        }`}
      >
        <SaveButton
          promptId={prompt.id}
          initialSaves={prompt.saves}
          initialSaved={prompt.isSaved}
        />
      </div>
    </div>
  );
}
