"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 5000;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const SLIDES = [
  { src: "/landing/kitchen-plating.webp", theme: "kitchen" },
  { src: "/landing/dining-table.webp", theme: "hall" },
  { src: "/landing/waiter-tray.webp", theme: "waiters" },
  { src: "/landing/kitchen-line.webp", theme: "kitchen" },
  { src: "/landing/cafe-interior.webp", theme: "restaurant" },
  { src: "/landing/waiter-plate.webp", theme: "waiters" },
] as const;

const COUNT = SLIDES.length;

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

const controlClass =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";

const overlayControlClass = cn(
  controlClass,
  "absolute top-1/2 -translate-y-1/2 border border-border/60 bg-card/85 text-foreground shadow-sm backdrop-blur hover:bg-card",
);

export function HeroCarousel({ className }: { className?: string }) {
  const t = useTranslations("HomePage");
  const reducedMotion = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  const rotating =
    !reducedMotion &&
    !userPaused &&
    !hovered &&
    !focused &&
    !touching &&
    !tabHidden;

  const goTo = useCallback(
    (target: number, smooth = true) => {
      const track = trackRef.current;
      if (!track) {return;}
      const next = (target + COUNT) % COUNT;
      track.scrollTo({
        left: next * track.clientWidth,
        behavior: smooth && !reducedMotion ? "smooth" : "auto",
      });
      setIndex(next);
    },
    [reducedMotion],
  );

  useEffect(() => {
    if (!rotating) {return;}
    const timer = window.setTimeout(
      () => goTo(index + 1, index + 1 < COUNT),
      AUTOPLAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [rotating, index, goTo]);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const handleScroll = () => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track || !track.clientWidth) {return;}
      setIndex(Math.round(track.scrollLeft / track.clientWidth));
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(index - 1);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!sectionRef.current?.contains(event.relatedTarget)) {setFocused(false);}
  };

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label={t("carousel_label")}
      className={cn("flex flex-col gap-3", className)}
      onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
    >
      <div className="relative overflow-hidden rounded-4xl border border-border/70 bg-muted shadow-xl shadow-primary/12">
        <div
          ref={trackRef}
          role="group"
          tabIndex={0}
          aria-label={t("carousel_track")}
          aria-live={rotating ? "off" : "polite"}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onTouchStart={() => setTouching(true)}
          onTouchEnd={() => setTouching(false)}
          onTouchCancel={() => setTouching(false)}
          className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/60 sm:aspect-video lg:aspect-[4/3] [&::-webkit-scrollbar]:hidden"
        >
          {SLIDES.map((slide, slideIndex) => (
            <div
              key={slide.src}
              role="group"
              aria-roledescription="slide"
              aria-label={t("carousel_slide", {
                current: slideIndex + 1,
                total: COUNT,
              })}
              className="relative h-full shrink-0 basis-full snap-center"
            >
              <Image
                src={slide.src}
                alt={t(`carousel_${slideIndex + 1}_alt`)}
                fill
                sizes="(min-width: 1280px) 512px, (min-width: 1024px) 42vw, (min-width: 640px) calc(100vw - 80px), calc(100vw - 48px)"
                preload={slideIndex === 0}
                className="object-cover"
                draggable={false}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 via-black/35 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-4 pr-16 sm:p-5">
                <span className="rounded-full bg-card/90 px-3 py-1 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-primary backdrop-blur">
                  {t(`carousel_theme_${slide.theme}`)}
                </span>
                <p className="max-w-full line-clamp-2 text-sm font-medium text-primary-foreground sm:text-base">
                  {t(`carousel_${slideIndex + 1}_caption`)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label={t("carousel_prev")}
          onClick={() => goTo(index - 1)}
          className={cn(overlayControlClass, "left-3")}
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          aria-label={t("carousel_next")}
          onClick={() => goTo(index + 1)}
          className={cn(overlayControlClass, "right-3")}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        {reducedMotion ? (
          <span />
        ) : (
          <button
            type="button"
            aria-label={userPaused ? t("carousel_play") : t("carousel_pause")}
            aria-pressed={userPaused}
            onClick={() => setUserPaused((paused) => !paused)}
            className={cn(
              controlClass,
              "border border-border/70 bg-card text-foreground hover:bg-muted",
            )}
          >
            {userPaused ? (
              <Play className="size-4" />
            ) : (
              <Pause className="size-4" />
            )}
          </button>
        )}

        <div className="flex items-center">
          {SLIDES.map((slide, slideIndex) => (
            <button
              key={slide.src}
              type="button"
              aria-label={t("carousel_go_to", { n: slideIndex + 1 })}
              aria-current={slideIndex === index ? "true" : undefined}
              onClick={() => goTo(slideIndex)}
              className={cn(controlClass, "group/dot")}
            >
              <span
                className={cn(
                  "h-2 rounded-full transition-all group-hover/dot:bg-primary/60",
                  slideIndex === index
                    ? "w-6 bg-primary"
                    : "w-2 bg-muted-foreground/40",
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
