import { createHash } from "node:crypto";

export function isValidDesktopLoopbackPort(port: number | null | undefined): port is number {
  return typeof port === "number" && Number.isInteger(port) && port >= 1024 && port <= 65535;
}

export function isValidDesktopState(state: string | null | undefined): state is string {
  return typeof state === "string" && /^[A-Za-z0-9_-]{16,200}$/.test(state);
}

export function isValidDesktopTicket(ticket: string | null | undefined): ticket is string {
  return typeof ticket === "string" && /^[A-Za-z0-9_-]{24,200}$/.test(ticket);
}

export function hashDesktopTicket(ticket: string): string {
  return createHash("sha256").update(ticket).digest("hex");
}
