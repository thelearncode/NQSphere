import type { ReactNode } from "react";
import { Panel } from "@/components/app-shell/page-parts";
import type { FlowLane, Words } from "@/lib/procedures/types";

// The diagram of a procedure, drawn by the app, as riskcare printed it (Irene, 10/12/2026). A procedure of the app
// whose guide writes its flow is drawn with it: several starts, questions, loops (Irene chose this on 10/12/2026 over
// asking each service to link its steps in the editor). Any other: one box per step, in order, with who does it; a
// step with lines that start with "If" is a decision (amber), and its "If..." go out on the right. Plain SVG, no hooks.

const W = 700;
const BOX_X = 24;
const BOX_W = 330;
const SIDE_X = BOX_X + BOX_W + 34;
const GAP = 30;
const PILL_W = 70;
const PILL_H = 22;
const LINE = 13;

/** Cuts a text in lines of at most `max` letters, and at most `lines` lines. */
function wrap(text: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let now = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (!now) now = word;
    else if (`${now} ${word}`.length <= max) now = `${now} ${word}`;
    else {
      out.push(now);
      now = word;
    }
  }
  if (now) out.push(now);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = `${out[lines - 1].slice(0, max - 1)}…`;
  }
  return out;
}

/** The "If..." of a step: up to the end of its first sentence. */
export function branchesOf(step: Words): string[] {
  return step.does
    .filter((d) => /^if\b/i.test(d.trim()))
    .map((d) => {
      const end = d.search(/\.(\s|$)/);
      return end > 0 ? d.slice(0, end) : d;
    });
}

const cx = BOX_X + BOX_W / 2;

/** Where each box goes and its lines; each "If" with the top of its text. */
function layout(steps: Words[]) {
  let y = 4 + PILL_H + GAP;
  const boxes = steps.map((s, i) => {
    const title = wrap(`${i + 1}. ${s.title}`, 46, 2);
    const who = s.who ? wrap(s.who, 56, 2) : [];
    let sy = y + 6;
    const ifs = branchesOf(s).map((b) => {
      const lines = wrap(b, 44, 3);
      const top = sy;
      sy += lines.length * LINE + 8;
      return { lines, top };
    });
    const inside = 12 + title.length * 15 + who.length * LINE + 6;
    const h = Math.max(44, inside, sy - y - 4);
    const box = { i, y, h, title, who, ifs };
    y += h + GAP;
    return box;
  });
  return { boxes, endY: y };
}

// ---- The flow written in the guide (lib/procedures/types.ts, FlowLane): one lane under the other, each with its Start.

const F = { mx: 50, mw: 300, sx: 430, sw: 250, askW: 220, askH: 66, gap: 28, loopX: 14 };
const FCX = F.mx + F.mw / 2;
const SCX = F.sx + F.sw / 2;
const INK = "#5F5E5A";
const AMBER = "#C98A1B";

type Shape =
  | { k: "rect"; x: number; y: number; w: number; h: number; fill: string; stroke: string; rx: number }
  | { k: "diamond"; y: number; h: number }
  | { k: "text"; x: number; y: number; t: string; size: number; bold?: boolean; anchor?: "middle" | "end"; color?: string }
  | { k: "path"; d: string; color: string };

const pillW = (t: string) => Math.max(PILL_W, Math.round(t.length * 6.2) + 28);

function pill(shapes: Shape[], x: number, y: number, t: string, start: boolean) {
  const w = pillW(t);
  shapes.push({ k: "rect", x: x - w / 2, y, w, h: PILL_H, rx: 11, fill: start ? "#E8F2EC" : "#ECEAE4", stroke: start ? "#3B7A57" : INK });
  shapes.push({ k: "text", x, y: y + 15, t, size: 11, anchor: "middle" });
}

function textBox(shapes: Shape[], x: number, y: number, w: number, lines: string[], fill: string, stroke: string) {
  const h = 14 + lines.length * LINE;
  shapes.push({ k: "rect", x, y, w, h, rx: 6, fill, stroke });
  lines.forEach((t, n) => shapes.push({ k: "text", x: x + 10, y: y + 18 + n * LINE, t, size: 10 }));
  return h;
}

/** The shapes of one lane, from `top`; returns where it ends. */
function laneShapes(lane: FlowLane<number>, steps: Words[], top: number, shapes: Shape[]): number {
  pill(shapes, FCX, top, lane.start, true);
  let from = top + PILL_H; // the bottom of what goes before, on the main line
  let y = from + F.gap;
  let sideFree = top; // the side column is free below this
  let firstTop = 0;
  const stepTop = new Map<number, number>(); // where each step starts, for the loops that go back to one
  let downLabel: string | null = null;
  let join: { y: number; after: number } | null = null;

  const line = (y1: number, y2: number) => shapes.push({ k: "path", d: `M${FCX},${y1} V${y2 - 1}`, color: INK });

  lane.items.forEach((it, i) => {
    line(from, y);
    if (downLabel) shapes.push({ k: "text", x: FCX + 6, y: from + 13, t: downLabel, size: 9.5, color: AMBER });
    downLabel = null;
    if (i === 0) firstTop = y;
    let h: number;

    if ("step" in it) {
      stepTop.set(it.step, y);
      const s = steps[it.step];
      const title = wrap(`${it.step + 1}. ${s.title}`, 42, 2);
      const who = s.who ? wrap(s.who, 52, 2) : [];
      h = Math.max(44, 12 + title.length * 15 + who.length * LINE + 6);
      shapes.push({ k: "rect", x: F.mx, y, w: F.mw, h, rx: 6, fill: "#F4F3EF", stroke: "#9C9A92" });
      title.forEach((t, n) => shapes.push({ k: "text", x: F.mx + 10, y: y + 17 + n * 15, t, size: 11.5, bold: true }));
      who.forEach((t, n) => shapes.push({ k: "text", x: F.mx + 10, y: y + 17 + title.length * 15 + n * LINE, t, size: 9.5, color: INK }));
    } else if ("box" in it) {
      h = textBox(shapes, F.mx, y, F.mw, wrap(it.box, 50, 3), "#FFFFFF", "#9C9A92");
    } else {
      h = F.askH;
      const mid = y + h / 2;
      shapes.push({ k: "diamond", y, h });
      const lines = wrap(it.ask, 24, 2);
      lines.forEach((t, n) =>
        shapes.push({ k: "text", x: FCX, y: mid + 4 + (n - (lines.length - 1) / 2) * 13, t, size: 10.5, bold: true, anchor: "middle" }),
      );
      downLabel = it.down;
      const right = FCX + F.askW / 2;
      const left = FCX - F.askW / 2;

      if (it.to === "back") {
        const top = (it.back === undefined ? undefined : stepTop.get(it.back)) ?? firstTop;
        shapes.push({ k: "path", d: `M${left},${mid} H${F.loopX} V${top - F.gap / 2} H${FCX - 1}`, color: AMBER });
        wrap(it.side, 12, 3).forEach((t, n) =>
          shapes.push({ k: "text", x: left - 6, y: mid + 13 + n * 12, t, size: 9.5, anchor: "end", color: AMBER }),
        );
      } else {
        shapes.push({ k: "text", x: right + 6, y: mid - 5, t: it.side, size: 9.5, color: AMBER });
        if (it.sideBox) {
          const lines = wrap(it.sideBox, 40, 4);
          const bh = 14 + lines.length * LINE;
          const by = Math.max(mid - bh / 2, sideFree + 10);
          shapes.push({
            k: "path",
            d: by <= mid - 6 ? `M${right},${mid} H${F.sx - 1}` : `M${right},${mid} H${SCX} V${by - 1}`,
            color: AMBER,
          });
          textBox(shapes, F.sx, by, F.sw, lines, "#FFFFFF", "#9C9A92");
          if (it.to === "end") {
            const py = by + bh + 18;
            shapes.push({ k: "path", d: `M${SCX},${by + bh} V${py - 1}`, color: INK });
            pill(shapes, SCX, py, "End", false);
            sideFree = py + PILL_H;
          } else {
            join = { y: by + bh, after: i + 1 };
            sideFree = by + bh;
          }
        } else {
          shapes.push({ k: "path", d: `M${right},${mid} H${F.sx - 1}`, color: AMBER });
          pill(shapes, F.sx + PILL_W / 2, mid - PILL_H / 2, "End", false);
          sideFree = mid + PILL_H / 2;
        }
      }
    }

    from = y + h;
    y = from + F.gap;
    if (join && join.after === i) {
      const jy = Math.max(from, join.y) + F.gap / 2;
      shapes.push({ k: "path", d: `M${SCX},${join.y} V${jy} H${FCX + 1}`, color: AMBER });
      y = jy + F.gap / 2;
      join = null;
    }
  });

  line(from, y);
  if (downLabel) shapes.push({ k: "text", x: FCX + 6, y: from + 13, t: downLabel, size: 9.5, color: AMBER });
  pill(shapes, FCX, y, "End", false);
  return Math.max(y + PILL_H, sideFree);
}

function flowLayout(lanes: FlowLane<number>[], steps: Words[]) {
  const shapes: Shape[] = [];
  let top = 4;
  lanes.forEach((lane, n) => {
    if (n > 0) {
      shapes.push({ k: "path", d: `M0,${top + 8} H${W}`, color: "#D9D7D0" });
      top += 26;
    }
    top = laneShapes(lane, steps, top, shapes) + 14;
  });
  return { shapes, height: top };
}

function FlowDiagram({ steps, flow, id }: { steps: Words[]; flow: FlowLane<number>[]; id: string }) {
  const arrow = `arrow-${id}`;
  const { shapes, height } = flowLayout(flow, steps);
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" className="diagram" role="img" aria-label="Diagram of the steps">
      <defs>
        <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={INK} />
        </marker>
      </defs>
      {shapes.map((s, n) => {
        if (s.k === "rect") return <rect key={n} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={s.fill} stroke={s.stroke} />;
        if (s.k === "diamond") {
          const m = s.y + s.h / 2;
          const p = `${FCX},${s.y} ${FCX + F.askW / 2},${m} ${FCX},${s.y + s.h} ${FCX - F.askW / 2},${m}`;
          return <polygon key={n} points={p} fill="#FBF1DF" stroke={AMBER} />;
        }
        if (s.k === "path") {
          // The separator between lanes has no arrow.
          const sep = s.color === "#D9D7D0";
          return <path key={n} d={s.d} fill="none" stroke={s.color} markerEnd={sep ? undefined : `url(#${arrow})`} />;
        }
        return (
          <text key={n} x={s.x} y={s.y} fontSize={s.size} fontWeight={s.bold ? 600 : undefined} textAnchor={s.anchor} fill={s.color ?? "#1F1F1D"}>
            {s.t}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * `flow`: the one of the guide, when the steps are still the app's (lib/procedures/paper.ts); otherwise one step after
 * the other. `id`: unique in the page (several procedures print together).
 */
export function ProcedureDiagram({ steps, flow, id = "d" }: { steps: Words[]; flow?: FlowLane<number>[] | null; id?: string }) {
  if (flow?.length) return <FlowDiagram steps={steps} flow={flow} id={id} />;
  return <StepsDiagram steps={steps} id={id} />;
}

function StepsDiagram({ steps, id }: { steps: Words[]; id: string }) {
  const arrow = `arrow-${id}`;
  const { boxes, endY } = layout(steps);
  const height = endY + PILL_H + 4;

  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" className="diagram" role="img" aria-label="Diagram of the steps">
      <defs>
        <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#5F5E5A" />
        </marker>
      </defs>
      <rect x={cx - PILL_W / 2} y={4} width={PILL_W} height={PILL_H} rx={11} fill="#E8F2EC" stroke="#3B7A57" />
      <text x={cx} y={4 + 15} textAnchor="middle" fontSize={11} fill="#1F1F1D">
        Start
      </text>
      {boxes.map((b, k) => {
        const decision = b.ifs.length > 0;
        const fromY = k === 0 ? 4 + PILL_H : boxes[k - 1].y + boxes[k - 1].h;
        return (
          <g key={b.i}>
            <line x1={cx} y1={fromY} x2={cx} y2={b.y - 1} stroke="#5F5E5A" markerEnd={`url(#${arrow})`} />
            <rect
              x={BOX_X}
              y={b.y}
              width={BOX_W}
              height={b.h}
              rx={6}
              fill={decision ? "#FBF1DF" : "#F4F3EF"}
              stroke={decision ? "#C98A1B" : "#9C9A92"}
            />
            {b.title.map((t, n) => (
              <text key={n} x={BOX_X + 10} y={b.y + 17 + n * 15} fontSize={11.5} fontWeight={600} fill="#1F1F1D">
                {t}
              </text>
            ))}
            {b.who.map((t, n) => (
              <text key={n} x={BOX_X + 10} y={b.y + 17 + b.title.length * 15 + n * LINE} fontSize={9.5} fill="#5F5E5A">
                {t}
              </text>
            ))}
            {b.ifs.map(({ lines, top }, n) => {
              const mid = top + 6;
              return (
                <g key={n}>
                  <line x1={BOX_X + BOX_W} y1={mid} x2={SIDE_X - 4} y2={mid} stroke="#C98A1B" markerEnd={`url(#${arrow})`} />
                  {lines.map((t, m) => (
                    <text key={m} x={SIDE_X} y={top + 10 + m * LINE} fontSize={9.5} fill="#1F1F1D">
                      {t}
                    </text>
                  ))}
                </g>
              );
            })}
          </g>
        );
      })}
      <line
        x1={cx}
        y1={boxes.length ? boxes[boxes.length - 1].y + boxes[boxes.length - 1].h : 4 + PILL_H}
        x2={cx}
        y2={endY - 1}
        stroke="#5F5E5A"
        markerEnd={`url(#${arrow})`}
      />
      <rect x={cx - PILL_W / 2} y={endY} width={PILL_W} height={PILL_H} rx={11} fill="#ECEAE4" stroke="#5F5E5A" />
      <text x={cx} y={endY + 15} textAnchor="middle" fontSize={11} fill="#1F1F1D">
        End
      </text>
    </svg>
  );
}

/**
 * The procedure with its diagram on screen (Irene, 10/12/2026: "no solo en la impresión"), while it is read and while
 * it is written (13/12/2026: "no lo veo en mi pantalla", in the editor): beside it on a wide screen, under it on a
 * narrow one. Its column is wide enough to read it at almost its real size (700 wide), never wider.
 */
export function WithDiagram({ steps, flow, children }: { steps: Words[]; flow: FlowLane<number>[] | null; children: ReactNode }) {
  return (
    <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_44rem]">
      <div className="min-w-0">{children}</div>
      {steps.length > 0 && (
        <Panel className="max-w-[44rem]">
          <p className="mb-3 text-[13px] text-nq-ink2">Diagram of the steps</p>
          <ProcedureDiagram steps={steps} flow={flow} id="screen" />
        </Panel>
      )}
    </div>
  );
}
