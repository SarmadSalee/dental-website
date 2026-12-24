import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { clinic } from "@clinic/shared";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
const asset = (name: string) => readFile(join(process.cwd(), "assets", name));
const tooth = "M7 1c3 0 4 1.600 7 1.600S18 1 21 1c4 0 6 3.500 6 8 0 7-3 9-3.600 14-.4 3.500-1.200 6-3 6-3 0-2-9-6.400-9s-3.400 9-6.400 9c-1.800 0-2.600-2.500-3-6C4 18 1 16 1 9c0-4.500 2-8 6-8Z";

/** The picture shown when a page is shared on WhatsApp, Facebook, LinkedIn or X. */
export async function shareImage(title: string, line: string) {
  const [display, text, room] = await Promise.all([asset("marcellus-latin-400-normal.woff"), asset("hanken-grotesk-latin-600-normal.woff"), asset("share-room.png")]);
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#0f0f0e", color: "#fff", fontFamily: "Hanken" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 730, padding: "64px 0 64px 72px" }}>
        <div style={{ display: "flex", alignItems: "center", fontFamily: "Marcellus", fontSize: 40 }}>
          <svg width="42" height="45" viewBox="0 0 28 30" style={{ marginRight: 18 }}><path fill="#c9a55c" d={tooth} /></svg>{clinic.name}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Marcellus", fontSize: title.length > 34 ? 62 : 76, lineHeight: 1.1, letterSpacing: -1 }}>{title}</div>
          <div style={{ display: "flex", width: 96, height: 4, borderRadius: 4, background: "#c9a55c", marginTop: 32 }} />
        </div>
        <div style={{ display: "flex", fontSize: 30, lineHeight: 1.35, color: "#dcb977" }}>{line}</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/png;base64,${room.toString("base64")}`} width={350} height={546} style={{ position: "absolute", right: 60, bottom: 0 }} />
    </div>,
    { ...size, fonts: [{ name: "Marcellus", data: display, weight: 400 }, { name: "Hanken", data: text, weight: 600 }] });
}
