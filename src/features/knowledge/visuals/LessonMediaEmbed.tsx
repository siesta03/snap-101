import { Film } from 'lucide-react';
import { parseLessonVideoUrl } from './videoUrlUtils';

interface LessonMediaEmbedProps {
  videoUrl: string;
  lessonTitle: string;
}

const LAZY_VIDEO_ATTRS: Record<string, string> = {
  loading: 'lazy',
};

export function LessonMediaEmbed({
  videoUrl,
  lessonTitle,
}: LessonMediaEmbedProps) {
  const parsed = parseLessonVideoUrl(videoUrl);
  if (!parsed) {
    return null;
  }

  return (
    <div className="mt-3 overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15">
      <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
        <Film aria-hidden="true" className="h-3.5 w-3.5 text-sky-300" />
        <span>Supplemental Video Clip</span>
      </p>

      {parsed.kind === 'youtube' ? (
        <div className="overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
          <iframe
            src={parsed.embedUrl}
            title={`${lessonTitle} video guide`}
            width={800}
            height={450}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="aspect-video w-full border-0"
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
          <video
            controls
            preload="metadata"
            width={800}
            height={450}
            playsInline
            {...LAZY_VIDEO_ATTRS}
            className="aspect-video w-full"
          >
            <source src={parsed.src} type={parsed.mimeType} />
          </video>
        </div>
      )}
    </div>
  );
}
