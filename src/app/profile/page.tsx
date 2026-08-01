import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSavedPrompts, getUserPrompts } from "@/lib/prompts";
import { OwnPromptCard } from "@/components/own-prompt-card";
import { PromptCard } from "@/components/prompt-card";
import { ChangePasswordForm } from "@/components/change-password-form";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.is_anonymous) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-4 text-center">
        <p className="text-sm text-neutral-600">Sign in to view your profile.</p>
        <Link href="/" className="text-sm font-medium text-neutral-900 underline">
          Back to PromptGrid
        </Link>
      </div>
    );
  }

  const [ownPrompts, savedPrompts, { count: followerCount }] = await Promise.all([
    getUserPrompts(user.id),
    getSavedPrompts(user.id),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("followed_id", user.id),
  ]);

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="text-lg font-semibold text-neutral-900">
            PromptGrid
          </Link>
          <span className="text-sm text-neutral-500">{user.email}</span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold text-neutral-900">Account</h2>
          <ChangePasswordForm />
        </section>

        <section className="mb-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-neutral-900">
              Your prompts ({ownPrompts.length})
            </h2>
            <p className="text-sm text-neutral-500">
              {followerCount ?? 0} follower{(followerCount ?? 0) === 1 ? "" : "s"}
              {ownPrompts.length > 0 && (
                <>
                  {" · "}
                  <Link href={`/creator/${user.id}`} className="underline hover:text-neutral-900">
                    View your public profile
                  </Link>
                </>
              )}
            </p>
          </div>
          {ownPrompts.length > 0 ? (
            <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
              {ownPrompts.map((prompt) => (
                <OwnPromptCard key={prompt.id} prompt={prompt} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-500">
              You haven&apos;t submitted any prompts yet.
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-neutral-900">
            Saved prompts ({savedPrompts.length})
          </h2>
          {savedPrompts.length > 0 ? (
            <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
              {savedPrompts.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-500">You haven&apos;t saved any prompts yet.</p>
          )}
        </section>
      </main>
    </div>
  );
}
