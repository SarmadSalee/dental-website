import { after } from "next/server";
import { handle } from "@/server/app";
import { sweepIfDue } from "@/server/confirm";

/** Every /api address. The routes themselves are in server/app.ts. */
export const maxDuration = 60;
const run = (req: Request) => {
  // Unfinished work, such as an email that failed, is picked up after the answer has been sent.
  after(sweepIfDue);
  return handle(req);
};
export { run as GET, run as POST };
