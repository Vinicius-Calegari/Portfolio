import { useEffect, useRef } from "react";
import type MatterNS from "matter-js";
import { ATLAS, HULLS, KINDS } from "./salgados";
import type { Kind } from "./salgados";

/* A pile of salgados with real physics, drawn on a canvas. Each piece falls,
   rolls and settles; the mouse can push them around. The loop stops once
   everything is at rest or the pile is off screen. */

export interface PileItem {
  id: string;
  kind: Kind;
  count: number;
}
type Matter = typeof MatterNS;
type Piece = { body: MatterNS.Body; id: string; kind: Kind; variant: number };

interface Engine {
  sync: (items: PileItem[]) => void;
  destroy: () => void;
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function start(
  M: Matter,
  canvas: HTMLCanvasElement,
  atlas: HTMLImageElement,
  sizeFor: (w: number, h: number) => number,
): Engine | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const engine = M.Engine.create({ enableSleeping: true });
  engine.gravity.y = 1.15;
  const still = reduced();
  let width = 0;
  let height = 0;
  let size = 40;
  let walls: MatterNS.Body[] = [];
  let pieces: Piece[] = [];
  let queue: { id: string; kind: Kind }[] = [];
  let wanted: PileItem[] = [];
  let sprites = new Map<string, HTMLCanvasElement>();
  let frame = 0;
  let visible = true;
  let last = 0;
  let owed = 0;
  let tick = 0;

  /* Matter centres a body on its centroid, so the art is shifted to match. */
  const centre = (kind: Kind) =>
    M.Vertices.centre(HULLS[kind].map(([x, y]) => ({ x, y })) as MatterNS.Vertex[]);

  function sprite(kind: Kind, variant: number) {
    const key = `${kind}${variant}`;
    const cached = sprites.get(key);
    if (cached) return cached;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement("canvas");
    c.width = c.height = Math.ceil(size * 1.5 * dpr);
    const g = c.getContext("2d")!;
    const mid = centre(kind);
    const k = (size / 100) * dpr;
    // The shadow is baked in, so drawing a hundred pieces stays cheap.
    g.shadowColor = "rgba(45, 15, 0, 0.5)";
    g.shadowBlur = 7 * k;
    g.imageSmoothingQuality = "high";
    g.drawImage(
      atlas,
      variant * ATLAS.cell,
      KINDS.indexOf(kind) * ATLAS.cell,
      ATLAS.cell,
      ATLAS.cell,
      c.width / 2 - mid.x * k,
      c.height / 2 - mid.y * k,
      100 * k,
      100 * k,
    );
    sprites.set(key, c);
    return c;
  }

  function spawn(id: string, kind: Kind) {
    const k = size / 100;
    const verts = HULLS[kind].map(([x, y]) => ({ x: x * k, y: y * k }));
    const margin = size * 0.7;
    const x = margin + Math.random() * Math.max(1, width - margin * 2);
    const body = M.Bodies.fromVertices(x, -size * (0.6 + Math.random()), [verts], {
      restitution: 0.18,
      friction: 0.55,
      frictionAir: 0.008,
      density: 0.0012,
      angle: Math.random() * Math.PI * 2,
      sleepThreshold: 40,
    });
    M.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.18);
    M.Composite.add(engine.world, body);
    pieces.push({ body, id, kind, variant: pieces.length % ATLAS.variants });
  }

  const wakeAll = () => pieces.forEach((p) => M.Sleeping.set(p.body, false));

  function step() {
    if (queue.length && tick % 2 === 0) {
      const next = queue.shift()!;
      spawn(next.id, next.kind);
    }
    tick++;
    M.Engine.update(engine, 1000 / 60);
    // A piece squeezed out of the walls comes back in from the top.
    for (const p of pieces)
      if (p.body.position.y > height + size * 2 || p.body.position.x < -size || p.body.position.x > width + size) {
        M.Body.setPosition(p.body, { x: width / 2, y: -size });
        M.Body.setVelocity(p.body, { x: 0, y: 0 });
      }
  }

  function draw() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    const s = size * 1.5;
    for (const p of pieces) {
      ctx!.save();
      ctx!.translate(p.body.position.x, p.body.position.y);
      ctx!.rotate(p.body.angle);
      ctx!.drawImage(sprite(p.kind, p.variant), -s / 2, -s / 2, s, s);
      ctx!.restore();
    }
  }

  const resting = () => !queue.length && pieces.every((p) => p.body.isSleeping);

  function loop(now: number) {
    frame = 0;
    owed = Math.min(50, owed + (last ? now - last : 1000 / 60));
    last = now;
    while (owed >= 1000 / 60) {
      step();
      owed -= 1000 / 60;
    }
    draw();
    if (visible && !resting()) frame = requestAnimationFrame(loop);
    else last = 0;
  }
  function run() {
    if (still) {
      // No motion: work out where the pieces end up and show only that.
      for (let i = 0; i < 420 && !resting(); i++) step();
      draw();
      return;
    }
    if (!frame && visible) {
      last = 0;
      frame = requestAnimationFrame(loop);
    }
  }

  function sync(items: PileItem[]) {
    wanted = items;
    let removed = false;
    const known = new Set([...pieces, ...queue].map((p) => p.id));
    items.forEach((i) => known.add(i.id));
    known.forEach((id) => {
      const item = items.find((i) => i.id === id);
      const target = item?.count || 0;
      const queued = queue.filter((q) => q.id === id).length;
      const placed = pieces.filter((p) => p.id === id);
      let diff = target - placed.length - queued;
      for (; diff > 0 && item; diff--) queue.push({ id, kind: item.kind });
      while (diff < 0) {
        const q = queue.map((x) => x.id).lastIndexOf(id);
        if (q >= 0) queue.splice(q, 1);
        else {
          const p = placed.pop()!;
          M.Composite.remove(engine.world, p.body);
          pieces = pieces.filter((x) => x !== p);
          removed = true;
        }
        diff++;
      }
    });
    if (removed) wakeAll();
    run();
  }

  function layout() {
    const box = canvas.getBoundingClientRect();
    const w = Math.round(box.width);
    const h = Math.round(box.height);
    // Mobile browsers change the height while the address bar hides: ignore it.
    if (!w || !h || (w === width && Math.abs(h - height) < 120)) return;
    width = w;
    height = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    size = sizeFor(w, h);
    sprites = new Map();
    walls.forEach((b) => M.Composite.remove(engine.world, b));
    const solid = { isStatic: true, friction: 0.8 };
    walls = [
      M.Bodies.rectangle(w / 2, h + 100, w + 800, 200, solid),
      M.Bodies.rectangle(-100, h / 2 - 2000, 200, h + 5000, solid),
      M.Bodies.rectangle(w + 100, h / 2 - 2000, 200, h + 5000, solid),
    ];
    M.Composite.add(engine.world, walls);
    pieces.forEach((p) => M.Composite.remove(engine.world, p.body));
    pieces = [];
    queue = [];
    sync(wanted);
  }

  let px = 0;
  let py = 0;
  const push = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || still) return;
    const box = canvas.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const vx = Math.max(-14, Math.min(14, x - px));
    const vy = Math.max(-14, Math.min(14, y - py));
    px = x;
    py = y;
    let hit = false;
    for (const p of pieces) {
      const d = Math.hypot(p.body.position.x - x, p.body.position.y - y);
      if (d < size * 0.75) {
        M.Sleeping.set(p.body, false);
        M.Body.setVelocity(p.body, {
          x: p.body.velocity.x * 0.5 + vx * 0.55,
          y: p.body.velocity.y * 0.5 + vy * 0.55 - 1,
        });
        hit = true;
      }
    }
    if (hit) run();
  };

  const host = canvas.parentElement!;
  host.addEventListener("pointermove", push);
  const resize = new ResizeObserver(layout);
  resize.observe(canvas);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !resting()) run();
  });
  seen.observe(canvas);
  layout();

  return {
    sync,
    destroy() {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", push);
      resize.disconnect();
      seen.disconnect();
      M.Engine.clear(engine);
    },
  };
}

export default function Pile({
  items,
  sizeFor,
  className,
}: {
  items: PileItem[];
  /** piece size in px, from the canvas size */
  sizeFor: (width: number, height: number) => number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const latest = useRef(items);
  latest.current = items;
  const signature = items.map((i) => `${i.id}:${i.count}`).join();
  useEffect(() => {
    let live = true;
    const atlas = new Image();
    atlas.src = ATLAS.src;
    void Promise.all([import("matter-js"), atlas.decode()])
      .then(([m]) => {
        if (!live || !canvas.current) return;
        engine.current = start(
          ((m as { default?: Matter }).default || m) as Matter,
          canvas.current,
          atlas,
          sizeFor,
        );
        engine.current?.sync(latest.current);
      })
      // Decorative: without it the page still says everything in text.
      .catch(() => {});
    return () => {
      live = false;
      engine.current?.destroy();
      engine.current = null;
    };
    // A new sizeFor means a new box: the pile is rebuilt at the new scale.
  }, [sizeFor]);
  useEffect(() => {
    engine.current?.sync(latest.current);
  }, [signature]);
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
