import type { Metadata } from "next";
import { TransferCheck } from "@/components/TransferCheck";

export const metadata: Metadata = { title: "Check a transfer", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key = "" } = await searchParams;
  return <div className="landing book"><div className="wrap"><TransferCheck id={key} /></div></div>;
}
