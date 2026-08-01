"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function FollowButton({
  creatorId,
  initialFollowing,
  initialFollowerCount,
}: {
  creatorId: string;
  initialFollowing: boolean;
  initialFollowerCount: number;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [followerCount, setFollowerCount] = useState(initialFollowerCount);
  const [pending, setPending] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  async function toggleFollow() {
    if (pending) return;
    setPending(true);
    setNeedsSignIn(false);

    const nextFollowing = !following;
    setFollowing(nextFollowing);
    setFollowerCount((prev) => (nextFollowing ? prev + 1 : prev - 1));

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.is_anonymous) {
      setFollowing(!nextFollowing);
      setFollowerCount((prev) => (nextFollowing ? prev - 1 : prev + 1));
      setNeedsSignIn(true);
      setPending(false);
      return;
    }

    const { error } = nextFollowing
      ? await supabase.from("follows").insert({ follower_id: user.id, followed_id: creatorId })
      : await supabase
          .from("follows")
          .delete()
          .match({ follower_id: user.id, followed_id: creatorId });

    if (error) {
      setFollowing(!nextFollowing);
      setFollowerCount((prev) => (nextFollowing ? prev - 1 : prev + 1));
    }

    setPending(false);
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={toggleFollow}
        disabled={pending}
        className={`rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
          following
            ? "border border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-100"
            : "bg-neutral-900 text-white hover:bg-neutral-700"
        }`}
      >
        {following ? "Following" : "Follow"}
      </button>
      <span className="text-sm text-neutral-500">
        {followerCount} follower{followerCount === 1 ? "" : "s"}
      </span>
      {needsSignIn && (
        <span className="text-xs text-neutral-500">Sign in to follow creators.</span>
      )}
    </div>
  );
}
