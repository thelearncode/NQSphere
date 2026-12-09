"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, Extension, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Bold, Heading, ImagePlus, Italic, Link2, List, IndentDecrease, IndentIncrease, ListOrdered, Table, Underline } from "lucide-react";
import { cn } from "@/lib/utils";
import { safeHref, type RichDoc, type RichNode } from "@/lib/rich-text/doc";

// The editor of a text with format (Tiptap; Irene, 05/12/2026: B, I, U, bullets, numbered list, link and image).
// Pieza común: Noticeboard now, Helpdesk and Ideas later. What it gives (onChange) is the editor's JSON; the server
// cleans it with cleanDoc (lib/rich-text/doc.ts) before saving. Pictures go up with `uploadImage` (the screen decides
// where) and keep their place in the bucket in the attribute `path`; `src` is only the link to see them now.

// The picture of the editor, with the place in the bucket.
const PathImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      path: {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute("data-path"),
        renderHTML: (attrs: { path?: string | null }) => (attrs.path ? { "data-path": attrs.path } : {}),
      },
    };
  },
});

// In a document, a numbered list tells the style where it goes on from (.nq-clauses in globals.css).
const ListStart = Extension.create({
  name: "nqListStart",
  addGlobalAttributes() {
    return [
      {
        types: ["orderedList"],
        attributes: {
          nqStart: {
            default: null,
            rendered: true,
            renderHTML: (attrs: { start?: number }) =>
              attrs.start && attrs.start > 1 ? { style: `--nq-start:${attrs.start - 1}` } : {},
          },
        },
      },
    ];
  },
});

/** A saved text, ready for the editor: each picture gets its link to be seen. */
function withSources(doc: RichDoc, links: Record<string, string>): object {
  const walk = (n: RichNode): object => {
    if (n.type === "image") return { type: "image", attrs: { path: n.attrs.path, alt: n.attrs.alt ?? "", src: links[n.attrs.path] ?? "" } };
    if ("content" in n && Array.isArray(n.content)) return { ...n, content: n.content.map(walk) };
    return n;
  };
  return walk(doc);
}

function ToolButton({
  label,
  active,
  onClick,
  disabled,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex size-8 items-center justify-center rounded-md text-nq-ink2 hover:bg-nq-hover disabled:opacity-40",
        active && "bg-nq-accbg text-nq-acc hover:bg-nq-accbg",
      )}
    >
      {children}
    </button>
  );
}

function Toolbar({
  editor,
  onImage,
  uploading,
  document,
}: {
  editor: Editor;
  onImage: (() => void) | null;
  uploading: boolean;
  document: boolean;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      link: e.isActive("link"),
      heading: e.isActive("heading"),
      table: e.isActive("table"),
      inList: e.isActive("listItem"),
    }),
  });
  const [linking, setLinking] = useState<string | null>(null);
  const [linkError, setLinkError] = useState(false);

  function openLink() {
    const current = editor.getAttributes("link").href as string | undefined;
    setLinkError(false);
    setLinking(current ?? "");
  }

  function applyLink() {
    if (linking === null) return;
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!linking.trim()) {
      chain.unsetLink().run();
      setLinking(null);
      return;
    }
    const href = safeHref(linking);
    if (!href) return setLinkError(true);
    if (editor.state.selection.empty && !editor.isActive("link")) {
      // Nothing selected: the address itself is the text of the link.
      editor.chain().focus().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      chain.setLink({ href }).run();
    }
    setLinking(null);
  }

  return (
    <div className="border-b border-nq-line">
      <div className="flex flex-wrap items-center gap-0.5 px-1.5 py-1">
        <ToolButton label="Bold" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="size-4" strokeWidth={2} />
        </ToolButton>
        <ToolButton label="Italic" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="size-4" strokeWidth={2} />
        </ToolButton>
        <ToolButton label="Underline" active={s.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline className="size-4" strokeWidth={2} />
        </ToolButton>
        <span className="mx-1 h-5 w-px bg-nq-line" />
        <ToolButton label="Bullet list" active={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="size-4" strokeWidth={2} />
        </ToolButton>
        <ToolButton label="Numbered list" active={s.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="size-4" strokeWidth={2} />
        </ToolButton>
        {document && (
          <>
            <ToolButton label="Move in (sub-item)" disabled={!s.inList} onClick={() => editor.chain().focus().sinkListItem("listItem").run()}>
              <IndentIncrease className="size-4" strokeWidth={2} />
            </ToolButton>
            <ToolButton label="Move out" disabled={!s.inList} onClick={() => editor.chain().focus().liftListItem("listItem").run()}>
              <IndentDecrease className="size-4" strokeWidth={2} />
            </ToolButton>
            <ToolButton label="Subheading" active={s.heading} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
              <Heading className="size-4" strokeWidth={2} />
            </ToolButton>
            <ToolButton
              label="Table"
              active={s.table}
              disabled={s.table}
              onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()}
            >
              <Table className="size-4" strokeWidth={2} />
            </ToolButton>
          </>
        )}
        <span className="mx-1 h-5 w-px bg-nq-line" />
        <ToolButton label="Link" active={s.link || linking !== null} onClick={openLink}>
          <Link2 className="size-4" strokeWidth={2} />
        </ToolButton>
        {onImage && (
          <ToolButton label={uploading ? "Uploading..." : "Picture"} onClick={onImage} disabled={uploading}>
            <ImagePlus className="size-4" strokeWidth={2} />
          </ToolButton>
        )}
        {uploading && <span className="ml-1 text-xs text-nq-ink3">Uploading the picture...</span>}
      </div>
      {s.table && (
        <div className="flex flex-wrap items-center gap-1 border-t border-nq-line px-2.5 py-1 text-xs text-nq-ink2">
          <span className="mr-1 text-nq-ink3">Table:</span>
          {(
            [
              ["Add row", () => editor.chain().focus().addRowAfter().run()],
              ["Add column", () => editor.chain().focus().addColumnAfter().run()],
              ["Delete row", () => editor.chain().focus().deleteRow().run()],
              ["Delete column", () => editor.chain().focus().deleteColumn().run()],
              ["Delete table", () => editor.chain().focus().deleteTable().run()],
            ] as const
          ).map(([label, act]) => (
            <button key={label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={act} className="rounded px-2 py-0.5 hover:bg-nq-hover">
              {label}
            </button>
          ))}
        </div>
      )}
      {linking !== null && (
        <div className="flex items-center gap-2 border-t border-nq-line px-2.5 py-1.5">
          <input
            autoFocus
            value={linking}
            onChange={(e) => {
              setLinking(e.target.value);
              setLinkError(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setLinking(null);
              }
            }}
            placeholder="https://..."
            aria-label="Address of the link"
            className={cn(
              "h-8 flex-1 rounded-md border px-2.5 text-sm outline-none focus:ring-1 focus:ring-ring",
              linkError ? "border-nq-bad" : "border-nq-line2",
            )}
          />
          <button type="button" onClick={applyLink} className="rounded-md px-2.5 py-1 text-[13px] font-medium text-nq-acc hover:bg-nq-accbg">
            {linking.trim() ? "Apply" : "Remove link"}
          </button>
          <button type="button" onClick={() => setLinking(null)} className="rounded-md px-2 py-1 text-[13px] text-nq-ink3 hover:bg-nq-hover">
            Cancel
          </button>
          {linkError && <span className="text-xs text-nq-bad">Write an address that starts with https://</span>}
        </div>
      )}
    </div>
  );
}

export function RichTextEditor({
  initial,
  links = {},
  onChange,
  uploadImage,
  placeholder,
  minHeight = 180,
  label,
  document: isDocument = false,
  onEditor,
}: {
  /** For a screen that puts text in from outside (the AI review of a policy): the editor, once it is there. */
  onEditor?: (editor: Editor) => void;
  /** A long document (Policies): also subheadings, tables and the 1.0 / 1.1 / a) numbering. */
  document?: boolean;
  /** The saved text, when it is changed. */
  initial: RichDoc | null;
  /** Links to see its pictures (path -> url). */
  links?: Record<string, string>;
  onChange: (json: unknown) => void;
  /** Uploads a picture and gives its place in the bucket and a link to see it, or the error. Without it: no picture. */
  uploadImage?: (file: File) => Promise<{ path: string; url: string } | { error: string }>;
  placeholder?: string;
  minHeight?: number;
  label: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: isDocument ? { levels: [3] } : false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", protocols: ["mailto"] },
      }),
      PathImage.configure({ inline: false, allowBase64: false }),
      ...(isDocument ? [TableKit.configure({ table: { resizable: false } }), ListStart] : []),
    ],
    content: initial ? withSources(initial, links) : "",
    editorProps: {
      attributes: {
        "aria-label": label,
        class: cn("nq-rich max-w-none px-3.5 py-3 text-sm leading-relaxed text-nq-ink outline-none", isDocument && "nq-clauses"),
        style: `min-height:${minHeight}px`,
        "data-placeholder": placeholder ?? "",
      },
    },
    // A plain copy: the editor's attrs are objects without a prototype, which a server action cannot read
    // ("Cannot access href on the server": React sends them as temporary references).
    onUpdate: ({ editor: e }) => onChange(JSON.parse(JSON.stringify(e.getJSON()))),
  });

  useEffect(() => {
    if (editor) onEditor?.(editor);
  }, [editor, onEditor]);

  async function addImage(list: FileList | null) {
    const file = list?.[0];
    if (!file || !editor || !uploadImage) return;
    setError(null);
    setUploading(true);
    const result = await uploadImage(file);
    setUploading(false);
    if ("error" in result) return setError(result.error);
    editor
      .chain()
      .focus()
      .insertContent({ type: "image", attrs: { src: result.url, alt: file.name.slice(0, 200), path: result.path } })
      .run();
  }

  return (
    <div>
      <div className="overflow-hidden rounded-lg border border-nq-line2 bg-white focus-within:ring-1 focus-within:ring-ring">
        {editor && (
          <Toolbar
            editor={editor}
            document={isDocument}
            onImage={uploadImage ? () => fileRef.current?.click() : null}
            uploading={uploading}
          />
        )}
        <EditorContent editor={editor} />
        {!editor && <div style={{ minHeight }} />}
      </div>
      {uploadImage && (
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            void addImage(e.target.files);
            e.target.value = "";
          }}
        />
      )}
      {error && <p className="mt-1 text-xs text-nq-bad">{error}</p>}
    </div>
  );
}
