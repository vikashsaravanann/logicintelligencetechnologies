/** Asks the website for the password email or the 6-digit sign-in code. Throws a text that the page can show. */
export async function requestAccessEmail(kind: "reset" | "code", email: string): Promise<void> {
  const res = await fetch("/api/auth/email-access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, email: email.trim() }) });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !data?.ok) throw new Error(data?.error ?? "The email could not be sent. Please try again.");
}
