export const PLATFORMS = [
  "Midjourney",
  "DALL·E",
  "Stable Diffusion",
  "ChatGPT",
  "Claude",
  "Runway",
  "Sora",
] as const;

export type Platform = (typeof PLATFORMS)[number];

export interface Prompt {
  id: string;
  title: string;
  imageUrl: string;
  imageHeight: number;
  platform: Platform;
  author: string;
  authorId: string | null;
  saves: number;
  isSaved: boolean;
}

export interface PromptDetail extends Prompt {
  body: string;
}

export type OwnPrompt = PromptDetail;
