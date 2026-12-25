import { after } from "next/server";

/**
 * Work that the visitor does not wait for, such as a notice by email. The server stays awake until it is finished.
 * Work that is only started and not registered here can be cut off as soon as the answer has been sent.
 */
export function inBackground(work: () => Promise<unknown>): void {
  const run = async () => {
    try {
      await work();
    } catch (error) {
      console.error("[background]", error instanceof Error ? error.message : error);
    }
  };
  try {
    after(run);
  } catch {
    // Outside of a request, for example in a script, nothing ends early.
    void run();
  }
}
