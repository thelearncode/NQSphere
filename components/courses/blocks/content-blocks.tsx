"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AlertTriangle, ChevronDown, Download, ExternalLink, FileText, ImageIcon, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { RichTextView } from "@/components/rich-text/rich-text-view";
import { safeHref, type RichDoc } from "@/lib/rich-text/doc";
import type {
  AccordionBlock,
  AudioBlock,
  FileBlock,
  GalleryBlock,
  HeadingBlock,
  ImageBlock,
  LinkBlock,
  NoticeBlock,
  Picture,
  TabsBlock,
  TextBlock,
} from "@/lib/courses/content";
import { HEADING_STYLE } from "@/lib/courses/themes";

// The blocks of a lesson that are only read (docs/base-cursos.md, point 2).

type Urls = Record<string, string>;

const RICH = "space-y-4 text-[16.5px] leading-[1.65] text-nq-ink";

function Rich({ doc, urls, className }: { doc: RichDoc; urls: Urls; className?: string }) {
  return <RichTextView doc={doc} links={urls} className={className ?? RICH} />;
}

export function Heading({ block }: { block: HeadingBlock }) {
  return (
    <h2 className="pt-4 text-2xl leading-tight" style={HEADING_STYLE}>
      {block.text}
    </h2>
  );
}

export function TextView({ block, urls }: { block: TextBlock; urls: Urls }) {
  return <Rich doc={block.doc} urls={urls} />;
}

const NOTICES = {
  info: { icon: Info, className: "bg-[var(--course-accbg)] text-[color:var(--course-acc)]" },
  important: { icon: AlertTriangle, className: "bg-nq-warnbg text-nq-warn" },
  warning: { icon: TriangleAlert, className: "bg-nq-badbg text-nq-bad" },
} as const;

export function Notice({ block, urls }: { block: NoticeBlock; urls: Urls }) {
  const { icon: Icon, className } = NOTICES[block.tone];
  return (
    <div className={cn("flex gap-3.5 rounded-xl px-[18px] py-4", className)} role="note">
      <Icon className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
      <Rich doc={block.doc} urls={urls} className="min-w-0 space-y-2 text-[15.5px] leading-relaxed" />
    </div>
  );
}

function PictureFigure({ picture, urls, className }: { picture: Picture; urls: Urls; className?: string }) {
  const url = picture.file ? urls[picture.file.path] : undefined;
  return (
    <figure className={className}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket, not a static image
        <img src={url} alt={picture.alt} loading="lazy" className="aspect-video w-full rounded-[14px] object-cover" />
      ) : (
        <div className="flex aspect-video w-full items-center justify-center rounded-[14px] bg-nq-page text-nq-ink3">
          <ImageIcon className="size-8" strokeWidth={1.5} />
        </div>
      )}
      {picture.caption && <figcaption className="mt-2 text-[13px] leading-snug text-nq-ink3">{picture.caption}</figcaption>}
    </figure>
  );
}

export function ImageView({ block, urls }: { block: ImageBlock; urls: Urls }) {
  return (
    <PictureFigure
      picture={block}
      urls={urls}
      className={cn(block.width === "narrow" && "mx-auto max-w-md", block.width === "wide" && "lg:-mx-16")}
    />
  );
}

export function Gallery({ block, urls }: { block: GalleryBlock; urls: Urls }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {block.pictures.map((p) => (
        <PictureFigure key={p.id} picture={p} urls={urls} />
      ))}
    </div>
  );
}

export function AudioView({ block, urls }: { block: AudioBlock; urls: Urls }) {
  const ref = useRef<HTMLAudioElement>(null);
  // Next keeps a page you leave, hidden: without this the sound would go on.
  useLayoutEffect(() => {
    const audio = ref.current;
    return () => audio?.pause();
  }, []);
  return (
    <div className="rounded-xl border border-nq-line p-4">
      <p className="mb-2 text-sm font-medium">{block.title}</p>
      <audio ref={ref} controls preload="none" className="w-full" src={block.file ? urls[block.file.path] : undefined}>
        Your browser can&apos;t play this sound.
      </audio>
    </div>
  );
}

export function FileDownload({ block, urls }: { block: FileBlock; urls: Urls }) {
  const url = block.file ? urls[block.file.path] : undefined;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      download={block.file?.name}
      className="flex items-center gap-3 rounded-xl border border-nq-line p-4 hover:bg-nq-hover"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--course-accbg)] text-[color:var(--course-acc)]">
        <FileText className="size-5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{block.label || block.file?.name}</span>
        <span className="block truncate text-[13px] text-nq-ink3">{block.file?.name}</span>
      </span>
      <Download className="size-4 shrink-0 text-nq-ink3" />
    </a>
  );
}

export function LinkCard({ block }: { block: LinkBlock }) {
  const href = safeHref(block.url);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-3 rounded-xl border border-nq-line p-4 hover:bg-nq-hover">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-[color:var(--course-acc)]">{block.title || href}</span>
        {block.description && <span className="block text-[13px] text-nq-ink2">{block.description}</span>}
      </span>
      <ExternalLink className="size-4 shrink-0 text-nq-ink3" />
    </a>
  );
}

export function Divider() {
  return (
    <div className="flex justify-center gap-2 py-4" role="separator">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-1.5 rounded-full bg-nq-line2" />
      ))}
    </div>
  );
}

export function Accordion({ block, urls }: { block: AccordionBlock; urls: Urls }) {
  const [open, setOpen] = useState<string | null>(block.parts[0]?.id ?? null);
  return (
    <div className="overflow-hidden rounded-xl border border-nq-line">
      {block.parts.map((part) => (
        <div key={part.id} className="border-t border-nq-line first:border-t-0">
          <button
            type="button"
            onClick={() => setOpen(open === part.id ? null : part.id)}
            aria-expanded={open === part.id}
            className="flex w-full items-center gap-3 px-[18px] py-3.5 text-left text-[15.5px] font-medium hover:bg-nq-hover"
          >
            <span className="flex-1">{part.title}</span>
            <ChevronDown className={cn("size-4 text-nq-ink3 transition-transform", open === part.id && "rotate-180")} />
          </button>
          {open === part.id && (
            <div className="px-[18px] pb-4">
              <Rich doc={part.doc} urls={urls} className="space-y-3 text-[15px] leading-relaxed text-nq-ink2" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function Tabs({ block, urls }: { block: TabsBlock; urls: Urls }) {
  const [current, setCurrent] = useState(block.parts[0]?.id);
  const part = block.parts.find((p) => p.id === current) ?? block.parts[0];
  return (
    <div className="rounded-xl border border-nq-line">
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-nq-line px-2">
        {block.parts.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === part?.id}
            onClick={() => setCurrent(p.id)}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm",
              p.id === part?.id
                ? "border-[color:var(--course-acc)] font-medium text-nq-ink"
                : "border-transparent text-nq-ink2 hover:text-nq-ink",
            )}
          >
            {p.title}
          </button>
        ))}
      </div>
      {part && (
        <div role="tabpanel" className="p-[18px]">
          <Rich doc={part.doc} urls={urls} className="space-y-3 text-[15.5px] leading-relaxed text-nq-ink" />
        </div>
      )}
    </div>
  );
}
