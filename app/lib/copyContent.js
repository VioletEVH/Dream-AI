export async function copyContent(content) {
    return await navigator.clipboard.writeText(content);
}
