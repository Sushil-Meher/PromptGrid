import Link from "next/link";
import { notFound } from "next/navigation";
import { getPromptById } from "@/lib/prompts";
import { PlatformTag } from "@/components/platform-tag";
import { SaveButton } from "@/components/save-button";
import { CopyPromptButton } from "@/components/copy-prompt-button";

export default async function PromptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prompt = await getPromptById(id);

  if (!prompt) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="text-lg font-semibold text-neutral-900">
            PromptGrid
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link href="/" className="mb-4 inline-block text-sm text-neutral-500 hover:text-neutral-900">
          ← Back to gallery
        </Link>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="overflow-hidden rounded-2xl bg-neutral-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={prompt.imageUrl} alt={prompt.title} className="w-full object-cover" />
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-xl font-semibold text-neutral-900">{prompt.title}</h1>
              <PlatformTag platform={prompt.platform} />
            </div>
            {prompt.authorId ? (
              <Link
                href={`/creator/${prompt.authorId}`}
                className="text-sm text-neutral-500 hover:text-neutral-900 hover:underline"
              >
                {prompt.author}
              </Link>
            ) : (
              <p className="text-sm text-neutral-500">{prompt.author}</p>
            )}

            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="whitespace-pre-wrap text-sm text-neutral-800">{prompt.body}</p>
            </div>

            <div className="flex items-center gap-3">
              <CopyPromptButton text={prompt.body} />
              <SaveButton
                promptId={prompt.id}
                initialSaves={prompt.saves}
                initialSaved={prompt.isSaved}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
