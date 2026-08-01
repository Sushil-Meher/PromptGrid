import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCreatorProfile } from "@/lib/prompts";
import { MasonryGrid } from "@/components/masonry-grid";
import { FollowButton } from "@/components/follow-button";

export default async function CreatorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [creator, supabase] = await Promise.all([getCreatorProfile(id), createClient()]);

  if (!creator) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwnProfile = user?.id === id;

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="text-lg font-semibold text-neutral-900">
            PromptGrid
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-neutral-900">{creator.handle}</h1>
            <p className="mt-1 text-sm text-neutral-500">
              {creator.prompts.length} prompt{creator.prompts.length === 1 ? "" : "s"} shared
            </p>
          </div>
          {!isOwnProfile && (
            <FollowButton
              creatorId={creator.id}
              initialFollowing={creator.isFollowing}
              initialFollowerCount={creator.followerCount}
            />
          )}
        </div>

        <MasonryGrid prompts={creator.prompts} />
      </main>
    </div>
  );
}
