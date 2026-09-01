export const PROVIDERS = [
  {
    id: "anthropic",
    name: "Anthropic",
    models: [
      {
        id: "claude-opus-5-high",
        label: "Claude Opus 5 (High)",
        message:
          "claude最新的模型，具备强大的Code和逻辑推理能力，支持上传文件和联网搜索。",
      },
      {
        id: "claude-sonnet-5",
        label: "Claude Sonnet 5",
        message:
          "claude最新的模型，具备强大的Code和逻辑推理能力，支持上传文件和联网搜索。",
      },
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
