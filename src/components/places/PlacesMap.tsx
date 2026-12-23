"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Place } from "@/types";
import { useAnimationsEnabled } from "@/components/diagrams/motion";
import { PlaceCard } from "./PlaceCard";
import { MAP_HEIGHT, MAP_WIDTH, project } from "./projection";
import worldDots from "./world-dots.json";

type DotGrid = typeof worldDots;

const MAX_ZOOM = 8;
/** Zoom range over which the dots between the coarse ones grow in from nothing, doubling the density. */
const BETWEEN_GROW = [1.6, 3] as const;
/** The between dots load a little before they start to show, so they never pop in. */
const BETWEEN_LOAD = 1.3;
/**
 * Land dot diameter at zoom 1, in map units (about half the coarse grid step). Dots shrink with
 * the square root of the zoom, so on screen they grow slower than the gaps and stay clear of
 * the between dots once those are in.
 */
const DOT_SIZE = worldDots.step * 0.52;
/** Pointer travel, in px, before a press becomes a drag instead of a click. */
const DRAG_SLOP = 4;
const FLY_MS = 600;
/** Each +/- press multiplies or divides the zoom by this. */
const ZOOM_STEP = 1.6;

interface View {
  k: number;
  x: number;
  y: number;
}

const WORLD: View = { k: 1, x: 0, y: 0 };

/** Keeps the zoom in range and the map covering the frame. */
function clamp({ k, x, y }: View): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, k));
  return {
    k: zoom,
    x: Math.min(0, Math.max(MAP_WIDTH * (1 - zoom), x)),
    y: Math.min(0, Math.max(MAP_HEIGHT * (1 - zoom), y)),
  };
}

/** Zooms to `k` while keeping the map point under (px, py), in frame map units, still. */
function zoomAround(view: View, k: number, px: number, py: number): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, k));
  const ratio = zoom / view.k;
  return clamp({ k: zoom, x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio });
}

/** Safari's trackpad pinch. Not in TypeScript's DOM types. */
interface GestureEvent extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

/** A flat dotted world map with a marker per place. Zooms with buttons, pinch or ⌘ scroll, and pans by dragging. */
export function PlacesMap({ places }: { places: Place[] }) {
  const animate = useAnimationsEnabled();
  const [view, setView] = useState<View>(WORLD);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, onPin] = useState<string | null>(null);
  const [betweenDots, setBetweenDots] = useState<DotGrid | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const viewRef = useRef(view);
  const flight = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const press = useRef({ x: 0, y: 0, moved: false, pinchDistance: 0 });

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const points = useMemo(
    () => new Map(places.map((place) => [place.slug, project(place.lng, place.lat)])),
    [places],
  );

  const activeSlug = pinned ?? hovered;
  const active = places.find((place) => place.slug === activeSlug);

  const stopFlight = () => cancelAnimationFrame(flight.current);

  const flyTo = useCallback(
    (target: View) => {
      cancelAnimationFrame(flight.current);
      const end = clamp(target);
      if (!animate) {
        setView(end);
        return;
      }
      const from = viewRef.current;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / FLY_MS);
        const e = 1 - (1 - t) ** 3;
        setView({ k: from.k + (end.k - from.k) * e, x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e });
        if (t < 1) flight.current = requestAnimationFrame(step);
      };
      flight.current = requestAnimationFrame(step);
    },
    [animate],
  );

  /** Client coordinates to map units of the frame (not of the zoomed map). */
  const toFrame = (clientX: number, clientY: number): [number, number] => {
    const rect = frame.current!.getBoundingClientRect();
    return [((clientX - rect.left) / rect.width) * MAP_WIDTH, ((clientY - rect.top) / rect.height) * MAP_HEIGHT];
  };

  const zoomBy = (factor: number) => {
    const current = viewRef.current;
    flyTo(zoomAround(current, current.k * factor, MAP_WIDTH / 2, MAP_HEIGHT / 2));
  };

  // Wheel and Safari gesture listeners must be non-passive to keep the page from zooming or scrolling.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      cancelAnimationFrame(flight.current);
      const [px, py] = toFrame(event.clientX, event.clientY);
      // d3-zoom's curve at half speed: trackpad pinches (ctrlKey) send small deltas, so they count for more.
      const delta = -event.deltaY * (event.deltaMode === 1 ? 0.05 : event.deltaMode ? 1 : 0.002) * (event.ctrlKey ? 10 : 1) * 0.5;
      setView((v) => zoomAround(v, v.k * 2 ** delta, px, py));
    };
    let gestureStart = 1;
    const onGestureStart = (event: Event) => {
      event.preventDefault();
      gestureStart = viewRef.current.k;
    };
    const onGestureChange = (event: Event) => {
      event.preventDefault();
      const gesture = event as GestureEvent;
      const [px, py] = toFrame(gesture.clientX, gesture.clientY);
      setView((v) => zoomAround(v, gestureStart * gesture.scale, px, py));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("gesturestart", onGestureStart, { passive: false });
    el.addEventListener("gesturechange", onGestureChange, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("gesturestart", onGestureStart);
      el.removeEventListener("gesturechange", onGestureChange);
    };
  }, []);

  useEffect(() => () => cancelAnimationFrame(flight.current), []);

  // The between dots are about three times as many as the coarse ones, so they load only once someone zooms.
  const wantsBetween = view.k > BETWEEN_LOAD;
  useEffect(() => {
    if (!wantsBetween || betweenDots) return;
    let live = true;
    import("./world-dots-between.json").then((grid) => live && setBetweenDots(grid.default));
    return () => {
      live = false;
    };
  }, [wantsBetween, betweenDots]);
  // Grown rather than faded, so mid-zoom shows smaller dots, not a two-tone mix of solid and faint ones.
  const betweenGrowth = Math.min(1, Math.max(0, (view.k - BETWEEN_GROW[0]) / (BETWEEN_GROW[1] - BETWEEN_GROW[0])));
  const dotWidth = DOT_SIZE / Math.sqrt(view.k);

  useEffect(() => {
    if (!pinned) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onPin(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinned]);

  // Warm the browser cache with every place photo so the card shows instantly on hover.
  useEffect(() => {
    for (const place of places) {
      const src = place.visits.find((visit) => visit.photo)?.photo;
      if (src) new Image().src = src;
    }
  }, [places]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    stopFlight();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) press.current = { x: event.clientX, y: event.clientY, moved: false, pinchDistance: 0 };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, current);
    const rect = event.currentTarget.getBoundingClientRect();
    const unit = MAP_WIDTH / rect.width;

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const [px, py] = toFrame((a.x + b.x) / 2, (a.y + b.y) / 2);
      const last = press.current.pinchDistance;
      press.current.moved = true;
      press.current.pinchDistance = distance;
      if (last) setView((v) => zoomAround(v, (v.k * distance) / last, px, py));
      return;
    }

    if (!press.current.moved) {
      if (Math.hypot(current.x - press.current.x, current.y - press.current.y) < DRAG_SLOP) return;
      press.current.moved = true;
      // Capture only once it is a drag, so a plain click still lands on the marker under it.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const dx = (current.x - previous.x) * unit;
    const dy = (current.y - previous.y) * unit;
    setView((v) => clamp({ k: v.k, x: v.x + dx, y: v.y + dy }));
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    // A plain press on open map (not a marker or the zoom buttons) lets go of the pinned place. Escape does too.
    if (event.type === "pointerup" && !press.current.moved && event.target instanceof SVGElement) onPin(null);
    press.current.pinchDistance = 0;
  };

  const toScreen = (slug: string): [number, number] => {
    const [mx, my] = points.get(slug)!;
    // Rounded so the server and the browser print identical digits (no hydration mismatch).
    const round = (n: number) => Math.round(n * 1000) / 1000;
    return [round(((mx * view.k + view.x) / MAP_WIDTH) * 100), round(((my * view.k + view.y) / MAP_HEIGHT) * 100)];
  };
  const inFrame = ([sx, sy]: [number, number]) => sx >= 0 && sx <= 100 && sy >= 0 && sy <= 100;

  const activeAt = active ? toScreen(active.slug) : null;
  const showCard = active && activeAt && inFrame(activeAt);
  const zoomed = view.k > 1.001;

  return (
    <div className="relative">
        <div
          ref={frame}
          role="group"
          aria-label="Map of places I have been"
          style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}
          className={`relative w-full overflow-hidden select-none ${zoomed ? "cursor-grab touch-none active:cursor-grabbing" : "touch-pan-y"}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} className="absolute inset-0 size-full" aria-hidden>
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              <path d={worldDots.path} fill="none" stroke="var(--color-brand-300)" strokeWidth={dotWidth} strokeLinecap="round" />
              {betweenDots && betweenGrowth > 0 && (
                <path
                  d={betweenDots.path}
                  fill="none"
                  stroke="var(--color-brand-300)"
                  strokeWidth={dotWidth * betweenGrowth}
                  strokeLinecap="round"
                />
              )}
            </g>
          </svg>

          {places.map((place) => {
            const at = toScreen(place.slug);
            if (!inFrame(at)) return null;
            const isActive = place.slug === activeSlug;
            return (
              <div
                key={place.slug}
                className={`absolute ${isActive ? "z-10" : ""}`}
                style={{ left: `${at[0]}%`, top: `${at[1]}%` }}
              >
                <button
                  type="button"
                  aria-label={`${place.name}, ${place.country}`}
                  aria-pressed={pinned === place.slug}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(place.slug)}
                  onPointerLeave={() => setHovered((slug) => (slug === place.slug ? null : slug))}
                  onFocus={() => setHovered(place.slug)}
                  onBlur={() => setHovered((slug) => (slug === place.slug ? null : slug))}
                  onClick={() => {
                    if (press.current.moved) return;
                    onPin(pinned === place.slug ? null : place.slug);
                  }}
                  className="grid size-6 -translate-1/2 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  <span
                    className={`block size-3 rounded-full border-2 border-page-bg transition-colors duration-200 ${isActive ? "bg-gray-900" : "bg-brand-500"}`}
                  />
                </button>
                <span
                  aria-hidden
                  className={`pointer-events-none absolute top-0 left-2.5 -translate-y-1/2 whitespace-nowrap text-xs font-bold text-gray-800 transition-opacity duration-200 [text-shadow:0_0_3px_var(--color-page-bg),0_0_6px_var(--color-page-bg)] ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {place.name}
                </span>
              </div>
            );
          })}

          <div className="absolute top-2 right-2 z-20 flex overflow-hidden rounded-lg border border-gray-300 bg-page-bg">
            <button
              type="button"
              onClick={() => zoomBy(1 / ZOOM_STEP)}
              disabled={!zoomed}
              aria-label="Zoom out"
              className="grid size-8 cursor-pointer place-items-center text-base text-gray-700 transition-colors duration-200 hover:text-brand-500 disabled:cursor-default disabled:text-gray-300"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => zoomBy(ZOOM_STEP)}
              disabled={view.k >= MAX_ZOOM}
              aria-label="Zoom in"
              className="grid size-8 cursor-pointer place-items-center border-l border-gray-300 text-base text-gray-700 transition-colors duration-200 hover:text-brand-500 disabled:cursor-default disabled:text-gray-300"
            >
              +
            </button>
          </div>
        </div>

        {showCard && (
          <div
            style={{ "--x": `${activeAt[0]}%`, "--y": `${activeAt[1]}%` } as CSSProperties}
            className={`z-30 mt-3 w-full sm:absolute sm:mt-0 sm:w-66 ${
              // Open toward the roomier side, so the card stays on screen wherever the dot is.
              activeAt[1] > 50 ? "sm:bottom-[max(0px,calc(100%-var(--y)-28px))]" : "sm:top-[max(0px,calc(var(--y)-28px))]"
            } ${
              activeAt[0] > 55 ? "sm:right-[calc(100%-var(--x)+18px)]" : "sm:left-[calc(var(--x)+18px)]"
            } ${pinned ? "" : "pointer-events-none max-sm:hidden"}`}
          >
            <PlaceCard place={active} pinned={pinned === active.slug} onClose={() => onPin(null)} />
          </div>
        )}
    </div>
  );
}
