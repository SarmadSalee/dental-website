"use client";
export function AskLink({ id, name }: { id: string; name: string }) {
  return <a href="#form" aria-label={`Ask about ${name}`} onClick={() => window.dispatchEvent(new CustomEvent("pick-treatment", { detail: id }))}>Ask about this</a>;
}
