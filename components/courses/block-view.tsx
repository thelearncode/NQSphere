"use client";

import type { Block } from "@/lib/courses/content";
import { Accordion, AudioView, Divider, FileDownload, Gallery, Heading, ImageView, LinkCard, Notice, Tabs, TextView } from "./blocks/content-blocks";
import { Acknowledge, Continue, Question, Quiz, Reflection } from "./blocks/interactive-blocks";
import { Video } from "./blocks/video-block";
import { PolicyCard } from "./blocks/policy-block";
import type { Learner } from "./learner";

// The one place that knows which piece draws each kind of block. The learner's page uses it, and the editor's canvas
// and preview will use the same one (docs/base-cursos.md, point 4), so they can never look different.

export function BlockView({ block, learner }: { block: Block; learner: Learner }) {
  switch (block.kind) {
    case "heading":
      return <Heading block={block} />;
    case "text":
      return <TextView block={block} urls={learner.urls} />;
    case "notice":
      return <Notice block={block} urls={learner.urls} />;
    case "image":
      return <ImageView block={block} urls={learner.urls} />;
    case "gallery":
      return <Gallery block={block} urls={learner.urls} />;
    case "video":
      return <Video block={block} learner={learner} />;
    case "audio":
      return <AudioView block={block} urls={learner.urls} />;
    case "file":
      return <FileDownload block={block} urls={learner.urls} />;
    case "link":
      return <LinkCard block={block} />;
    case "divider":
      return <Divider />;
    case "policy":
      return <PolicyCard block={block} policies={learner.policies} />;
    case "columns":
      return (
        <div className="grid gap-5 md:grid-cols-2 md:items-start">
          {[block.left, block.right].map((column, i) => (
            <div key={i} className="min-w-0 space-y-4">
              {column.map((b) => (
                <BlockView key={b.id} block={b} learner={learner} />
              ))}
            </div>
          ))}
        </div>
      );
    case "accordion":
      return <Accordion block={block} urls={learner.urls} />;
    case "tabs":
      return <Tabs block={block} urls={learner.urls} />;
    case "question":
      return <Question block={block} learner={learner} />;
    case "reflection":
      return <Reflection block={block} learner={learner} />;
    case "acknowledge":
      return <Acknowledge block={block} learner={learner} />;
    case "continue":
      return <Continue block={block} learner={learner} />;
    case "quiz":
      return <Quiz block={block} learner={learner} />;
    default: {
      // A new kind of block without its view does not compile.
      const missing: never = block;
      return missing;
    }
  }
}
