import type { Prompt } from "@/lib/types";
import { PromptCard } from "@/components/prompt-card";

export function MasonryGrid({ prompts }: { prompts: Prompt[] }) {
  return (
    <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
      {prompts.map((prompt) => (
        <PromptCard key={prompt.id} prompt={prompt} />
      ))}
    </div>
  );
}
