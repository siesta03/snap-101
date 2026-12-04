export type ParsedLessonVideo =
  | {
      kind: 'youtube';
      embedUrl: string;
    }
  | {
      kind: 'native';
      src: string;
      mimeType: string;
    };

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase();

  if (host === 'youtu.be') {
    const id = url.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
    return YOUTUBE_ID_PATTERN.test(id) ? id : null;
  }

  if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'www.youtube-nocookie.com'
  ) {
    if (url.pathname === '/watch') {
      const id = url.searchParams.get('v') ?? '';
      return YOUTUBE_ID_PATTERN.test(id) ? id : null;
    }

    const match = url.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/);
    if (match?.[1]) {
      return match[1];
    }
  }

  return null;
}

function resolveNativeMimeType(pathname: string): string | null {
  const lower = pathname.toLowerCase();
  if (lower.endsWith('.webm')) {
    return 'video/webm';
  }
  if (lower.endsWith('.mp4')) {
    return 'video/mp4';
  }
  if (lower.endsWith('.ogg') || lower.endsWith('.ogv')) {
    return 'video/ogg';
  }
  return null;
}

/**
 * Safely parses an optional lesson videoUrl into either a privacy-enhanced
 * YouTube embed URL or a self-hosted native HTML5 video source.
 * Rejects javascript: or unrecognized schemes.
 */
export function parseLessonVideoUrl(
  rawUrl: string | undefined,
): ParsedLessonVideo | null {
  if (!rawUrl) {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  // Relative self-hosted paths (e.g., /media/aperture-demo.webm)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    const pathWithoutQuery = trimmed.split(/[?#]/)[0] ?? '';
    const mimeType = resolveNativeMimeType(pathWithoutQuery);
    if (!mimeType) {
      return null;
    }
    return {
      kind: 'native',
      src: trimmed,
      mimeType,
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    const youtubeId = extractYouTubeId(parsed);
    if (youtubeId) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}`,
      };
    }

    const mimeType = resolveNativeMimeType(parsed.pathname);
    if (mimeType) {
      return {
        kind: 'native',
        src: parsed.toString(),
        mimeType,
      };
    }
  } catch {
    return null;
  }

  return null;
}
