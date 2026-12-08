"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SIGNATURE_HEIGHT as HEIGHT, SIGNATURE_WIDTH as WIDTH } from "@/lib/signature/image";

// The box to draw a signature in with a finger, a stylus or the mouse: ONE piece for every module that signs
// (docs/base-growth-plan.md, point 4). onChange gets the PNG as a data URL after each stroke, or null while the box is
// empty. The picture is always WIDTH x HEIGHT pixels whatever its size on screen, so the server can check it
// (lib/signature/image.ts).

const INK = "#111827";
const LINE_WIDTH = 4;

type Point = { x: number; y: number };

export function SignatureBox({
  onChange,
  disabled = false,
  label = "Draw your signature",
}: {
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
  label?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const last = useRef<Point | null>(null);
  const inkCount = useRef(0);
  const [hasInk, setHasInk] = useState(false);

  const paintBackground = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  useEffect(() => {
    paintBackground();
  }, [paintBackground]);

  function pointOf(e: React.PointerEvent<HTMLCanvasElement>): Point {
    const rect = (canvasRef.current as HTMLCanvasElement).getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * WIDTH, y: ((e.clientY - rect.top) / rect.height) * HEIGHT };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = pointOf(e);
    last.current = p;
    // A tap leaves a dot.
    ctx.beginPath();
    ctx.arc(p.x, p.y, LINE_WIDTH / 2, 0, Math.PI * 2);
    ctx.fill();
    inkCount.current += 1;
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || disabled) return;
    const ctx = canvasRef.current?.getContext("2d");
    const from = last.current;
    if (!ctx || !from) return;
    const to = pointOf(e);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(from.x, from.y, (from.x + to.x) / 2, (from.y + to.y) / 2);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    last.current = to;
    inkCount.current += 1;
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    const canvas = canvasRef.current;
    if (!canvas || inkCount.current === 0) return;
    setHasInk(true);
    onChange(canvas.toDataURL("image/png"));
  }

  function clear() {
    paintBackground();
    inkCount.current = 0;
    drawing.current = false;
    last.current = null;
    setHasInk(false);
    onChange(null);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-nq-ink2">{label}</span>
        <Button type="button" variant="outline" size="sm" onClick={clear} disabled={disabled || !hasInk}>
          Clear
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label="Signature box"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={end}
        className={`w-full max-w-md rounded-lg border-2 border-dashed border-nq-line2 bg-white ${disabled ? "opacity-60" : "cursor-crosshair"}`}
        style={{ touchAction: "none", aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      />
      <p className="text-xs text-nq-ink3">Draw with your finger, a stylus or the mouse. Clear to start again.</p>
    </div>
  );
}
