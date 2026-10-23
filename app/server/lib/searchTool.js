import { tavily } from "@tavily/core";

const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

export async function searchWeb(query) {
    const response = await client.search(query, {
        maxResults: 5,
        searchDepth: "basic",
    });

    return response.results.map((r) => ({
        title: r.title,
        url: r.url,
        content: r.content,
    }));
}
