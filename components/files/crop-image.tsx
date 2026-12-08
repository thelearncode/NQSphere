"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";

// Pieza común: choose which part of a photo shows, by dragging it and zooming (Irene, 07/11/2026: the picture of a
// course is 16:9, with a tool to move and zoom). What comes out is a new JPEG with only that part.

const ASPECT = 16 / 9;

export function CropImage({
  file,
  maxWidth = 1600,
  onDone,
  onClose,
}: {
  /** null: closed. */
  file: File | null;
  maxWidth?: number;
  onDone: (cropped: File) => void;
  onClose: () => void;
}) {
  return (
    <Modal open={file !== null} onClose={onClose} title="Choose the part that shows" wide>
      {file && <Cropper key={`${file.name}-${file.lastModified}`} file={file} maxWidth={maxWidth} onDone={onDone} onClose={onClose} />}
    </Modal>
  );
}

function Cropper({ file, maxWidth, onDone, onClose }: { file: File; maxWidth: number; onDone: (f: File) => void; onClose: () => void }) {
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [centre, setCentre] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");

  // The photo of this computer, shown from memory and freed when the window closes.
  const show = useCallback(
    (element: HTMLImageElement | null) => {
      if (!element) return;
      const url = URL.createObjectURL(file);
      image.current = element;
      element.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  // The part of the photo that shows, in its own pixels: it never leaves the photo.
  let view = { x: 0, y: 0, w: 1, h: 1 };
  if (size) {
    const base = size.w / size.h > ASPECT ? { w: size.h * ASPECT, h: size.h } : { w: size.w, h: size.w / ASPECT };
    const w = base.w / zoom;
    const h = base.h / zoom;
    const x = Math.min(size.w - w / 2, Math.max(w / 2, centre.x)) - w / 2;
    const y = Math.min(size.h - h / 2, Math.max(h / 2, centre.y)) - h / 2;
    view = { x, y, w, h };
  }
  const move = (dx: number, dy: number) =>
    setCentre({ x: view.x + view.w / 2 + dx, y: view.y + view.h / 2 + dy });

  const use = () => {
    if (!image.current || !size) return;
    const width = Math.max(1, Math.round(Math.min(maxWidth, view.w)));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.round(width / ASPECT);
    const ctx = canvas.getContext("2d");
    if (!ctx) return setError("This browser can't crop photos.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image.current, view.x, view.y, view.w, view.h, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return setError("The photo could not be prepared.");
        onDone(new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.85,
    );
  };

  return (
    <div className="space-y-3">
      <div
        tabIndex={0}
        role="application"
        aria-label="Drag the photo, or use the arrow keys, to choose the part that shows"
        className="relative aspect-video w-full cursor-grab touch-none select-none overflow-hidden rounded-lg bg-nq-page active:cursor-grabbing"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const scale = view.w / e.currentTarget.clientWidth;
          move((drag.current.x - e.clientX) * scale, (drag.current.y - e.clientY) * scale);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(e) => {
          const step = view.w / 20;
          const by: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
          if (!by[e.key]) return;
          e.preventDefault();
          move(...by[e.key]);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo of this computer, not uploaded yet */}
        <img
          ref={show}
          alt=""
          draggable={false}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            setSize({ w, h });
            setCentre({ x: w / 2, y: h / 2 });
          }}
          onError={() => setError("This file is not a photo the browser can read.")}
          className="pointer-events-none absolute max-w-none"
          style={
            size
              ? { width: `${(size.w / view.w) * 100}%`, left: `${(-view.x / view.w) * 100}%`, top: `${(-view.y / view.h) * 100}%` }
              : { width: "100%" }
          }
        />
      </div>
      <label className="flex items-center gap-3 text-[13px] text-nq-ink2">
        Zoom
        <input type="range" min={1} max={4} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1" />
      </label>
      {error && <p className="text-[13px] text-nq-bad">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={use} disabled={!size}>
          Use photo
        </Button>
      </div>
    </div>
  );
}
