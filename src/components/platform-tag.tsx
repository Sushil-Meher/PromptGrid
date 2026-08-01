import type { Platform } from "@/lib/types";

const PLATFORM_STYLES: Record<Platform, string> = {
  Midjourney: "bg-indigo-100 text-indigo-700",
  "DALL·E": "bg-emerald-100 text-emerald-700",
  "Stable Diffusion": "bg-amber-100 text-amber-700",
  ChatGPT: "bg-teal-100 text-teal-700",
  Claude: "bg-orange-100 text-orange-700",
  Runway: "bg-purple-100 text-purple-700",
  Sora: "bg-sky-100 text-sky-700",
};

export function PlatformTag({ platform }: { platform: Platform }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${PLATFORM_STYLES[platform]}`}
    >
      {platform}
    </span>
  );
}
