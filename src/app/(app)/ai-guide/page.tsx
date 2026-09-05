import { YuuChat } from "@/components/ai/yuu-chat";

export default function AiGuidePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <div className="space-y-1">
        <p className="meta text-accent">Yuu</p>
        <h1 className="mt-2 flex items-center gap-2 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">AI Guide</h1>
        <p className="text-sm text-muted-foreground">
          YUU knows your visits, ratings, and preferences — ask for a recommendation.
        </p>
      </div>
      <YuuChat />
    </div>
  );
}
