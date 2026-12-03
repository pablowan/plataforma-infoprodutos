/**
 * Converte URLs comuns de vídeo (YouTube, Vimeo) em URLs de embed.
 * Retorna `null` se a URL não for válida (apenas https é aceito).
 */
export function toEmbedUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;

  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");

  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname.startsWith("/embed/")) return url.toString();
    const shorts = url.pathname.match(/^\/shorts\/([\w-]{6,})/);
    const id = shorts?.[1] ?? url.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === "vimeo.com") {
    const id = url.pathname.match(/^\/(\d+)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  // Outros players (Panda Video, Bunny Stream, Vimeo player etc.) já em formato embed.
  return url.toString();
}
