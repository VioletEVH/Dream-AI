import { MODEL_INDEX } from "./models.js";

const STORAGE_KEY = "ai-agent:model";

export const readModelPreference = () => {
    if (typeof window === "undefined") return null;

    let raw;
    try {
        raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
    if (!raw) return null;

    let saved;
    try {
        saved = JSON.parse(raw);
    } catch {
        return null;
    }

    const modelId = MODEL_INDEX.has(saved?.modelId) ? saved.modelId : null;

    const byProvider = {};
    for (const [providerId, id] of Object.entries(saved?.byProvider ?? {})) {
        if (MODEL_INDEX.has(id)) byProvider[providerId] = id;
    }

    return { modelId, byProvider };
};

export const writeModelPreference = ({ modelId, byProvider }) => {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                modelId: modelId ?? null,
                byProvider: byProvider ?? {},
            }),
        );
    } catch {}
};
