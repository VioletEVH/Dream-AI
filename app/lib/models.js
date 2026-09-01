export const PROVIDERS = [
  {
    id: "anthropic",
    name: "Anthropic",
    models: [
      { id: "claude-opus-5-high", label: "Claude Opus 5 (High)" },
      { id: "claude-sonnet-5", label: "Claude Sonnet 5" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    models: [{ id: "gpt-5", label: "GPT-5" }],
  },
];
export const MODEL_INDEX = new Map(
  PROVIDERS.flatMap((p) =>
    p.models.map((m) => [m.id, { ...m, providerId: p.id }]),
  ),
);
