export const promptTextForEstimate = (messages = []) => {
    return messages
        .map((m) =>
            typeof m.content === "string"
                ? m.content
                : m.content
                      .filter((part) => part.type === "text")
                      .map((part) => part.text)
                      .join(""),
        )
        .join("\n");
};
