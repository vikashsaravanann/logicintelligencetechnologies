import "server-only";
import { google } from "googleapis";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { decryptSecret, encryptSecret } from "@/lib/logic/crypto";
import { GOOGLE_SCOPES, meetEventBody, meetLinkOf, type MeetBooking } from "./meet-pure";

/** Encryption context for the stored token (not a user id; fixed per purpose). */
const CONTEXT = "google-connection";

export function googleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() && process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim());
}

export function oauthClient(redirectUri?: string) {
  if (!googleOAuthConfigured()) throw new Error("google_oauth_not_configured");
  return new google.auth.OAuth2(process.env.GOOGLE_OAUTH_CLIENT_ID!.trim(), process.env.GOOGLE_OAUTH_CLIENT_SECRET!.trim(), redirectUri);
}

export function authUrl(redirectUri: string, state: string): string {
  return oauthClient(redirectUri).generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: true,
    scope: [...GOOGLE_SCOPES],
    state,
  });
}

/** Exchange the sign-in code, then store the encrypted refresh token. */
export async function saveConnection(code: string, redirectUri: string, connectedBy: string | null): Promise<string> {
  const client = oauthClient(redirectUri);
  const { tokens } = await client.getToken(code);
  if (!tokens.refresh_token) throw new Error("no_refresh_token");
  client.setCredentials(tokens);
  const { data } = await google.oauth2({ version: "v2", auth: client }).userinfo.get();
  const email = data.email ?? "";
  if (!email) throw new Error("no_email");
  const { error } = await supabaseAdmin.from("google_connections").upsert({
    id: "primary",
    email,
    refresh_token_enc: encryptSecret(tokens.refresh_token, CONTEXT),
    scopes: tokens.scope ?? "",
    connected_by: connectedBy && /^[0-9a-f-]{36}$/i.test(connectedBy) ? connectedBy : null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error("save_failed");
  return email;
}

export type GoogleConnection = { email: string; scopes: string; updatedAt: string };

export async function getConnection(): Promise<GoogleConnection | null> {
  const { data } = await supabaseAdmin.from("google_connections").select("email, scopes, updated_at").eq("id", "primary").maybeSingle();
  return data ? { email: data.email, scopes: data.scopes, updatedAt: data.updated_at } : null;
}

/** An authorised OAuth client for the connected account, or null. */
export async function connectedClient() {
  if (!googleOAuthConfigured()) return null;
  const { data } = await supabaseAdmin.from("google_connections").select("refresh_token_enc").eq("id", "primary").maybeSingle();
  if (!data?.refresh_token_enc) return null;
  const client = oauthClient();
  client.setCredentials({ refresh_token: decryptSecret(data.refresh_token_enc, CONTEXT) });
  return client;
}

export async function disconnect(): Promise<void> {
  try {
    const client = await connectedClient();
    const token = client?.credentials.refresh_token;
    if (client && token) await client.revokeToken(token);
  } catch {
    // Revocation is best-effort; the row is removed either way.
  }
  await must(supabaseAdmin.from("google_connections").delete().eq("id", "primary"));
}

/**
 * Create a Calendar event with a Google Meet link on the connected account.
 * Google emails the invite to the client. Retries reuse the same request id.
 */
export async function createMeetForBooking(b: MeetBooking, durationMinutes: number): Promise<{ link: string; eventId: string }> {
  const auth = await connectedClient();
  if (!auth) throw new Error("google_not_connected");
  const calendar = google.calendar({ version: "v3", auth });
  const res = await calendar.events.insert({
    calendarId: "primary",
    conferenceDataVersion: 1,
    sendUpdates: "all",
    requestBody: meetEventBody(b, durationMinutes),
  });
  const link = meetLinkOf(res.data);
  if (!link || !res.data.id) throw new Error("meet_not_created");
  return { link, eventId: res.data.id };
}
