"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface RailProps {
  ariaLabel: string;
  itemClassName?: string;
  children: ReactNode;
  /** When set, the rail auto-advances to the next slide on this interval (ms), looping. */
  autoPlayMs?: number;
}

/**
 * Horizontal, scroll-snapping card rail with dot pagination. Used for both
 * the Celestial Highlights hero carousel and the Sacred Services rail —
 * on wide screens more cards are simply visible at once, no layout change
 * needed.
 *
 * Takes pre-rendered children (not a render-prop) so the cards themselves
 * can stay server components.
 */
export function Rail({ ariaLabel, itemClassName, children, autoPlayMs }: RailProps) {
  const items = Children.toArray(children);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const pausedRef = useRef(false);
  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
            const idx = itemRefs.current.findIndex((el) => el === entry.target);
            if (idx !== -1) setActiveIndex(idx);
          }
        }
      },
      { root: container, threshold: [0.6] },
    );

    for (const el of itemRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [items.length]);

  useEffect(() => {
    if (!autoPlayMs || items.length <= 1) return;

    const id = setInterval(() => {
      if (pausedRef.current) return;
      scrollToIndex((activeIndexRef.current + 1) % items.length);
    }, autoPlayMs);

    return () => clearInterval(id);
  }, [autoPlayMs, items.length]);

  function scrollToIndex(index: number) {
    itemRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  }

  function pause() {
    pausedRef.current = true;
    clearTimeout(resumeTimeoutRef.current);
  }

  function resumeAfterDelay(delayMs = 2500) {
    clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, delayMs);
  }

  const autoPlayHandlers = autoPlayMs
    ? {
        onMouseEnter: pause,
        onMouseLeave: () => resumeAfterDelay(0),
        onPointerDown: pause,
        onPointerUp: () => resumeAfterDelay(),
        onFocus: pause,
        onBlur: () => resumeAfterDelay(),
      }
    : {};

  return (
    <div {...autoPlayHandlers}>
      <div
        ref={containerRef}
        role="list"
        aria-label={ariaLabel}
        className="scrollbar-none -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
      >
        {items.map((child, index) => (
          <div
            key={index}
            role="listitem"
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            className={cn("snap-start", itemClassName)}
          >
            {child}
          </div>
        ))}
      </div>
      {items.length > 1 ? (
        <div className="mt-4 flex justify-center gap-2">
          {items.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => {
                pause();
                scrollToIndex(index);
                resumeAfterDelay();
              }}
              className={cn(
                "h-1.5 rounded-full transition-all",
                index === activeIndex ? "w-5 bg-gold" : "w-1.5 bg-foreground/20",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
