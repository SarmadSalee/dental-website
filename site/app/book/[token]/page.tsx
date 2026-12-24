import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingFlow } from "@/components/BookingFlow";

export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Book({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <div className="landing book"><div className="wrap"><Suspense><BookingFlow token={token} /></Suspense></div></div>;
}
