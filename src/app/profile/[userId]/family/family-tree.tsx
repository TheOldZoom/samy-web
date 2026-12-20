"use client";

import Counter from "@/components/ui/counter";
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import Link from "next/link";
import { LocateFixed, Maximize, Minus, Plus } from "lucide-react";
import { DiscordAvatar } from "@/components/discord/avatar";
import type { FamilyMember, WebsiteFamily } from "@/lib/profile";
import {
  layoutFamily,
  lineStyles,
  type Bounds,
  type FamilyLayout,
  type Point,
} from "./map-layout";
import styles from "./map.module.css";

type Size = { width: number; height: number };
type Camera = { center: Point; scale: number };
const overviewSize = { width: 144, height: 94 };

function fit(bounds: Bounds, size: Size): Camera {
  return {
    center: {
      x: (bounds.left + bounds.right) / 2,
      y: (bounds.top + bounds.bottom) / 2,
    },
    scale: Math.min(
      1.12,
      size.width / (bounds.right - bounds.left),
      size.height / (bounds.bottom - bounds.top),
    ),
  };
}

function keepOnMap(camera: Camera, bounds: Bounds): Camera {
  return {
    ...camera,
    center: {
      x: Math.max(bounds.left, Math.min(bounds.right, camera.center.x)),
      y: Math.max(bounds.top, Math.min(bounds.bottom, camera.center.y)),
    },
  };
}

function canvasContext(canvas: HTMLCanvasElement, size: Size) {
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(size.width * density);
  const height = Math.round(size.height * density);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, size.width, size.height);
  return context;
}

function drawRoutes(
  context: CanvasRenderingContext2D,
  layout: FamilyLayout,
  compact: boolean,
) {
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = compact ? 5 : 2.4;
  for (const { type, points } of layout.routes) {
    const line = lineStyles[type];
    context.strokeStyle = line.ink;
    context.setLineDash(compact ? [] : [...line.dash]);
    context.beginPath();
    const [start, ...rest] = points;
    context.moveTo(start!.x, start!.y);
    for (const point of rest) context.lineTo(point.x, point.y);
    context.stroke();
  }
  context.setLineDash([]);
}

function TreeCanvas({
  layout,
  size,
  camera,
  overview,
}: {
  layout: FamilyLayout;
  size: Size;
  camera: Camera;
  overview?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!canvas.current || !size.width) return;
    const surface = overview ? overviewSize : size;
    const view = overview
      ? fit(layout.bounds, {
          width: surface.width - 14,
          height: surface.height - 14,
        })
      : camera;
    const context = canvasContext(canvas.current, surface);
    if (!context) return;
    context.save();
    context.translate(surface.width / 2, surface.height / 2);
    context.scale(view.scale, view.scale);
    context.translate(-view.center.x, -view.center.y);
    drawRoutes(context, layout, Boolean(overview));

    if (overview) {
      context.fillStyle = "#ffffff";
      for (const station of layout.stations.values()) {
        context.beginPath();
        context.arc(
          station.x,
          station.y,
          Math.max(5, 1.5 / view.scale),
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      context.strokeStyle = "#ffcf62";
      context.lineWidth = 1 / view.scale;
      const width = size.width / camera.scale;
      const height = size.height / camera.scale;
      context.strokeRect(
        camera.center.x - width / 2,
        camera.center.y - height / 2,
        width,
        height,
      );
    }
    context.restore();
  }, [camera, layout, overview, size]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className={overview ? styles.overview : styles.routes}
      style={overview ? overviewSize : undefined}
    />
  );
}

function memberDescription(member: FamilyMember, isOwner: boolean) {
  if (isOwner) return "Profile owner";
  const distance = Math.abs(member.generation);
  if (!distance) return "Same generation as the profile owner";
  return `${distance} generation${distance === 1 ? "" : "s"} ${member.generation < 0 ? "above" : "below"} the profile owner`;
}

function MemberName({ member }: { member: FamilyMember }) {
  return member.hasProfile ? (
    <Link
      href={`/profile/${member.id}`}
      prefetch={false}
      className="site-link font-medium"
    >
      {member.displayName}
    </Link>
  ) : (
    <span className="font-medium">{member.displayName}</span>
  );
}

function midpoint([a, b]: Point[]) {
  return { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
}

function separation([a, b]: Point[]) {
  return Math.hypot(a!.x - b!.x, a!.y - b!.y);
}

export function FamilyTree({ tree }: { tree: WebsiteFamily }) {
  const layout = useMemo(() => layoutFamily(tree), [tree]);
  const members = useMemo(
    () => new Map(tree.members.map((member) => [member.id, member])),
    [tree.members],
  );
  const owner = layout.stations.get(tree.rootId)!;
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [camera, setCamera] = useState<Camera>({ center: owner, scale: 1 });
  const [selectedId, setSelectedId] = useState(tree.rootId);
  const [dragging, setDragging] = useState(false);
  const selected = members.get(selectedId)!;
  const viewport = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gestureMoved = useRef(false);
  const dragStart = useRef<Point | null>(null);

  useLayoutEffect(() => {
    const area = viewport.current;
    if (!area) return;
    let initialized = false;
    const resize = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = area;
      const dimensions = { width, height };
      setSize(dimensions);
      if (initialized || !width || !height) return;
      initialized = true;
      const initialView = fit(layout.bounds, dimensions);
      setCamera(
        initialView.scale >= 0.76 ? initialView : { center: owner, scale: 0.9 },
      );
    });
    resize.observe(area);
    return () => resize.disconnect();
  }, [layout.bounds, owner]);

  const transformView = useCallback(
    (factor: number, previous: Point, next: Point = previous) => {
      setCamera((current) => {
        const minimum = Math.min(0.4, fit(layout.bounds, size).scale);
        const scale = Math.max(minimum, Math.min(2.5, current.scale * factor));
        return keepOnMap(
          {
            scale,
            center: {
              x:
                current.center.x +
                (previous.x - size.width / 2) / current.scale -
                (next.x - size.width / 2) / scale,
              y:
                current.center.y +
                (previous.y - size.height / 2) / current.scale -
                (next.y - size.height / 2) / scale,
            },
          },
          layout.bounds,
        );
      });
    },
    [layout.bounds, size],
  );

  useLayoutEffect(() => {
    const area = viewport.current;
    if (!area || !size.width) return;
    function onWheel(event: WheelEvent) {
      if (
        !area!.contains(document.activeElement) &&
        !event.ctrlKey &&
        !event.metaKey
      )
        return;
      event.preventDefault();
      const bounds = area!.getBoundingClientRect();
      const unit = event.deltaMode === 0 ? 1 : 18;
      transformView(Math.exp(-event.deltaY * unit * 0.0016), {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });
    }
    area.addEventListener("wheel", onWheel, { passive: false });
    return () => area.removeEventListener("wheel", onWheel);
  }, [size.width, transformView]);

  function zoom(factor: number) {
    transformView(factor, { x: size.width / 2, y: size.height / 2 });
  }

  function centerOnOwner() {
    setSelectedId(tree.rootId);
    setCamera({ center: owner, scale: 1 });
  }

  function pan(dx: number, dy: number) {
    setCamera(({ center, scale }) =>
      keepOnMap(
        {
          center: { x: center.x + dx / scale, y: center.y + dy / scale },
          scale,
        },
        layout.bounds,
      ),
    );
  }

  function onKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    switch (event.key) {
      case "ArrowUp":
        pan(0, -55);
        break;
      case "ArrowDown":
        pan(0, 55);
        break;
      case "ArrowLeft":
        pan(-55, 0);
        break;
      case "ArrowRight":
        pan(55, 0);
        break;
      case "+":
      case "=":
        zoom(1.25);
        break;
      case "-":
        zoom(0.8);
        break;
      case "Home":
        centerOnOwner();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  function pointerPosition(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function beginGesture(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    const point = pointerPosition(event);
    if (!pointers.current.size) {
      gestureMoved.current = false;
      dragStart.current = point;
      if (
        !(event.target instanceof Element) ||
        !event.target.closest("button")
      ) {
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }
    pointers.current.set(event.pointerId, point);
  }

  function moveGesture(event: PointerEvent<HTMLDivElement>) {
    const previousPoint = pointers.current.get(event.pointerId);
    if (!previousPoint) return;
    const previous = [...pointers.current.values()];
    const point = pointerPosition(event);
    if (
      !gestureMoved.current &&
      previous.length === 1 &&
      separation([dragStart.current!, point]) < 5
    )
      return;
    if (!gestureMoved.current) {
      gestureMoved.current = true;
      setDragging(true);
    }
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    pointers.current.set(event.pointerId, point);
    if (previous.length === 2) {
      const next = [...pointers.current.values()];
      transformView(
        separation(next) / Math.max(1, separation(previous)),
        midpoint(previous),
        midpoint(next),
      );
    } else {
      pan(previousPoint.x - point.x, previousPoint.y - point.y);
    }
  }

  function endGesture(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (!pointers.current.size) setDragging(false);
  }

  const zoomPercent = Math.round(camera.scale * 100);
  const center = { x: size.width / 2, y: size.height / 2 };

  return (
    <>
      <section aria-label="Family tree map" className={styles.frame}>
        <div className={styles.stage}>
          <p id="family-map-help" className="sr-only">
            Drag or use the arrow keys to move. Pinch, scroll when the map is
            focused, or use plus and minus to zoom. Press Home to return to the
            profile owner.
          </p>
          <div
            ref={viewport}
            role="region"
            aria-label="Interactive family map"
            aria-describedby="family-map-help"
            tabIndex={0}
            className={styles.viewport}
            data-dragging={dragging}
            onKeyDown={onKeyboard}
            onPointerDown={beginGesture}
            onPointerMove={moveGesture}
            onPointerUp={endGesture}
            onPointerCancel={endGesture}
            onLostPointerCapture={endGesture}
            onPointerLeave={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId))
                endGesture(event);
            }}
            onClickCapture={(event) => {
              if (gestureMoved.current && event.detail) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
          >
            <TreeCanvas layout={layout} size={size} camera={camera} />
            <div
              className={styles.world}
              style={{
                visibility: size.width ? "visible" : "hidden",
                transform: `translate(${center.x}px, ${center.y}px) scale(${camera.scale}) translate(${-camera.center.x}px, ${-camera.center.y}px)`,
              }}
            >
              {[...layout.stations].map(([id, station]) => {
                const member = members.get(id)!;
                const isOwner = id === tree.rootId;
                return (
                  <button
                    key={id}
                    type="button"
                    className={styles.station}
                    data-owner={isOwner}
                    data-selected={id === selectedId}
                    aria-label={`${member.displayName}, ${memberDescription(member, isOwner)}`}
                    aria-pressed={id === selectedId}
                    style={{ left: station.x, top: station.y }}
                    onClick={() => setSelectedId(id)}
                    onFocus={(event) => {
                      if (
                        event.currentTarget.matches(":focus-visible") &&
                        (Math.abs(station.x - camera.center.x) * camera.scale >
                          center.x - 74 ||
                          Math.abs(station.y - camera.center.y) * camera.scale >
                            center.y - 67)
                      )
                        setCamera((current) => ({
                          ...current,
                          center: station,
                        }));
                    }}
                  >
                    <span className={styles.marker}>
                      <DiscordAvatar user={member} size={68} />
                    </span>
                    <span className={styles.name}>{member.displayName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={styles.controls}
            aria-label="Map controls"
            role="group"
          >
            <button
              aria-label="Zoom in"
              title="Zoom in"
              type="button"
              onClick={() => zoom(1.25)}
            >
              <Plus aria-hidden />
            </button>
            <button
              aria-label="Zoom out"
              title="Zoom out"
              type="button"
              onClick={() => zoom(0.8)}
            >
              <Minus aria-hidden />
            </button>
            <button
              aria-label="Fit family tree"
              title="Fit family tree"
              type="button"
              onClick={() => setCamera(fit(layout.bounds, size))}
            >
              <Maximize aria-hidden />
            </button>
            <button
              aria-label="Center on profile owner"
              title="Center on profile owner"
              type="button"
              onClick={centerOnOwner}
            >
              <LocateFixed aria-hidden />
            </button>
          </div>

          {tree.members.length > 12 && (
            <TreeCanvas layout={layout} size={size} camera={camera} overview />
          )}
          {selectedId !== tree.rootId && (
            <div className={styles.selection} aria-live="polite">
              <strong>{selected.displayName}</strong>
              {selected.hasProfile && (
                <Link href={`/profile/${selected.id}`} prefetch={false}>
                  Open profile
                </Link>
              )}
            </div>
          )}
        </div>

        <div className={styles.statusbar}>
          <ul className={styles.legend} aria-label="Relationship types">
            {(["marriage", "adoption"] as const).map((type) => (
              <li key={type}>
                <span className={styles.swatch} data-kind={type} aria-hidden />
                {lineStyles[type].label}
              </li>
            ))}
          </ul>
          <p>
            <Counter value={tree.members.length} /> people{" "}
            <span aria-hidden>·</span>{" "}
            <Counter value={layout.generationCount} /> generation
            {layout.generationCount === 1 ? "" : "s"}
          </p>
          <a href="#family-relationships" className="site-link">
            Relationship list
          </a>
          <output aria-label="Map zoom" className="sr-only">
            {zoomPercent}%
          </output>
        </div>
      </section>

      {tree.limitReached && (
        <p className="mt-3 text-sm text-muted-foreground">
          This tree has reached the {tree.members.length}-member display limit.
        </p>
      )}

      <section
        id="family-relationships"
        tabIndex={-1}
        aria-labelledby="family-relationships-heading"
        className="mt-8 scroll-mt-24"
      >
        <h2 id="family-relationships-heading" className="text-xl font-semibold">
          Relationships
        </h2>
        <ul className="mt-3 divide-y divide-border border-y border-border text-sm">
          {tree.edges.map(({ type, from, to }) => (
            <li key={`${type}:${from}:${to}`} className="break-words py-3">
              <MemberName member={members.get(from)!} />{" "}
              <span className="text-muted-foreground">
                {lineStyles[type].verb}
              </span>{" "}
              <MemberName member={members.get(to)!} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
