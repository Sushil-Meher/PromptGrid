import { createClient } from "@/lib/supabase/server";
import type { OwnPrompt, Platform, Prompt } from "@/lib/types";

interface PromptRow {
  id: string;
  title: string;
  image_url: string;
  image_height: number;
  platform: string;
  author_handle: string;
  author_id: string | null;
  saves_count: number;
}

interface OwnPromptRow extends PromptRow {
  body: string;
}

const PROMPT_COLUMNS =
  "id, title, image_url, image_height, platform, author_handle, author_id, saves_count";

function toPrompt(row: PromptRow, savedIds: Set<string>): Prompt {
  return {
    id: row.id,
    title: row.title,
    imageUrl: row.image_url,
    imageHeight: row.image_height,
    platform: row.platform as Platform,
    author: row.author_handle,
    authorId: row.author_id,
    saves: row.saves_count,
    isSaved: savedIds.has(row.id),
  };
}

function toOwnPrompt(row: OwnPromptRow, savedIds: Set<string>): OwnPrompt {
  return { ...toPrompt(row, savedIds), body: row.body };
}

export async function getPrompts(query?: string): Promise<Prompt[]> {
  const supabase = await createClient();

  let promptsQuery = supabase
    .from("prompts")
    .select(PROMPT_COLUMNS)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  const trimmed = query?.trim();
  if (trimmed) {
    const escaped = trimmed.replace(/[%_]/g, "\\$&");
    promptsQuery = promptsQuery.or(
      `title.ilike.%${escaped}%,author_handle.ilike.%${escaped}%,platform.ilike.%${escaped}%`
    );
  }

  const [{ data: prompts, error: promptsError }, { data: userData }] = await Promise.all([
    promptsQuery,
    supabase.auth.getUser(),
  ]);

  if (promptsError) {
    throw new Error(`Failed to load prompts: ${promptsError.message}`);
  }

  let savedIds = new Set<string>();
  if (userData.user) {
    const { data: saves, error: savesError } = await supabase
      .from("saves")
      .select("prompt_id")
      .eq("user_id", userData.user.id);

    if (savesError) {
      throw new Error(`Failed to load saves: ${savesError.message}`);
    }

    savedIds = new Set((saves ?? []).map((row) => row.prompt_id as string));
  }

  return (prompts ?? []).map((row) => toPrompt(row, savedIds));
}

export async function getUserPrompts(userId: string): Promise<OwnPrompt[]> {
  const supabase = await createClient();

  const [{ data: prompts, error: promptsError }, { data: saves, error: savesError }] =
    await Promise.all([
      supabase
        .from("prompts")
        .select(`${PROMPT_COLUMNS}, body`)
        .eq("author_id", userId)
        .order("created_at", { ascending: false }),
      supabase.from("saves").select("prompt_id").eq("user_id", userId),
    ]);

  if (promptsError) {
    throw new Error(`Failed to load your prompts: ${promptsError.message}`);
  }
  if (savesError) {
    throw new Error(`Failed to load saves: ${savesError.message}`);
  }

  const savedIds = new Set((saves ?? []).map((row) => row.prompt_id as string));
  return ((prompts ?? []) as OwnPromptRow[]).map((row) => toOwnPrompt(row, savedIds));
}

export async function getSavedPrompts(userId: string): Promise<Prompt[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("saves")
    .select(`prompts (${PROMPT_COLUMNS})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load saved prompts: ${error.message}`);
  }

  const rows = ((data ?? []) as unknown as { prompts: PromptRow | null }[])
    .map((row) => row.prompts)
    .filter((row): row is PromptRow => row !== null);

  const savedIds = new Set(rows.map((row) => row.id));
  return rows.map((row) => toPrompt(row, savedIds));
}

export async function getPromptById(id: string): Promise<OwnPrompt | null> {
  const supabase = await createClient();

  const [{ data: prompt, error: promptError }, { data: userData }] = await Promise.all([
    supabase.from("prompts").select(`${PROMPT_COLUMNS}, body`).eq("id", id).maybeSingle(),
    supabase.auth.getUser(),
  ]);

  if (promptError) {
    throw new Error(`Failed to load prompt: ${promptError.message}`);
  }
  if (!prompt) {
    return null;
  }

  let savedIds = new Set<string>();
  if (userData.user) {
    const { data: save } = await supabase
      .from("saves")
      .select("prompt_id")
      .eq("user_id", userData.user.id)
      .eq("prompt_id", id)
      .maybeSingle();

    if (save) {
      savedIds = new Set([id]);
    }
  }

  return toOwnPrompt(prompt as OwnPromptRow, savedIds);
}

export interface CreatorProfile {
  id: string;
  handle: string;
  prompts: Prompt[];
  followerCount: number;
  isFollowing: boolean;
}

export async function getCreatorProfile(creatorId: string): Promise<CreatorProfile | null> {
  const supabase = await createClient();

  const [{ data: prompts, error: promptsError }, { count: followerCount }, { data: userData }] =
    await Promise.all([
      supabase
        .from("prompts")
        .select(PROMPT_COLUMNS)
        .eq("author_id", creatorId)
        .order("created_at", { ascending: false }),
      supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("followed_id", creatorId),
      supabase.auth.getUser(),
    ]);

  if (promptsError) {
    throw new Error(`Failed to load creator: ${promptsError.message}`);
  }
  if (!prompts || prompts.length === 0) {
    return null;
  }

  let savedIds = new Set<string>();
  let isFollowing = false;

  if (userData.user) {
    const [{ data: saves }, { data: followRow }] = await Promise.all([
      supabase.from("saves").select("prompt_id").eq("user_id", userData.user.id),
      supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", userData.user.id)
        .eq("followed_id", creatorId)
        .maybeSingle(),
    ]);
    savedIds = new Set((saves ?? []).map((row) => row.prompt_id as string));
    isFollowing = !!followRow;
  }

  return {
    id: creatorId,
    handle: prompts[0].author_handle,
    prompts: prompts.map((row) => toPrompt(row, savedIds)),
    followerCount: followerCount ?? 0,
    isFollowing,
  };
}
