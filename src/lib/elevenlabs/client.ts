import "server-only";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

let cachedClient: ElevenLabsClient | null = null;

/**
 * Shared server-side ElevenLabs client reading `ELEVENLABS_API_KEY` from process environment.
 * Returns null gracefully when running without a configured key so builds/tests stay deterministic.
 */
export function getElevenLabsClient(): ElevenLabsClient | null {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedClient) {
    cachedClient = new ElevenLabsClient({ apiKey });
  }
  return cachedClient;
}
