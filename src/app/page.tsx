import { Suspense } from "react";
import { MasonryGrid } from "@/components/masonry-grid";
import { AuthWidget } from "@/components/auth-widget";
import { SubmitPromptDialog } from "@/components/submit-prompt-dialog";
import { SearchInput } from "@/components/search-input";
import { getPrompts } from "@/lib/prompts";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const prompts = await getPrompts(q);

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="text-lg font-semibold text-neutral-900">
            PromptGrid
          </span>
          <Suspense>
            <SearchInput />
          </Suspense>
          <div className="relative flex shrink-0 items-center gap-3">
            <SubmitPromptDialog />
            <AuthWidget />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {prompts.length > 0 ? (
          <MasonryGrid prompts={prompts} />
        ) : (
          <p className="py-16 text-center text-sm text-neutral-500">
            No prompts match “{q}”.
          </p>
        )}
      </main>
    </div>
  );
}
