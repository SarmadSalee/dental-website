"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const targets = ".sec h2, .sec .eyebrow, .sec .lead, .index li, .xray, .care > div, .family .wrap, .steps li, details, .list li, .places > div, .prices article, .people article, .quotes figure, .band .wrap, .rates tbody tr, .urgent li";

/**
 * Lets content glide in as it is scrolled to. Things are hidden only by this script, and only below
 * the screen, so the page is complete without JavaScript and for people who prefer less motion.
 */
export function Motion() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/book/") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const found = [...document.querySelectorAll<HTMLElement>(targets)].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    const seen = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        const el = e.target as HTMLElement;
        el.style.setProperty("--wait", `${Math.min(i, 7) * 70}ms`);
        el.dataset.reveal = "in";
        seen.unobserve(el);
      });
    }, { rootMargin: "0px 0px -7% 0px" });
    found.forEach((el) => { el.dataset.reveal = "wait"; seen.observe(el); });

    // The hero drawing rests while it is off screen.
    const room = document.querySelector<HTMLElement>(".room");
    const rest = new IntersectionObserver(([e]) => { if (room) room.dataset.rest = String(!e!.isIntersecting); });
    if (room) rest.observe(room);
    return () => { seen.disconnect(); rest.disconnect(); found.forEach((el) => { delete el.dataset.reveal; }); };
  }, [path]);
  return null;
}
