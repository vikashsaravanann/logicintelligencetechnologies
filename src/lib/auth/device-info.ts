export function maskIpAddress(raw: string | null | undefined): string {
  const ip = (raw || "").split(",")[0]?.trim() || "";
  if (!ip) return "Hidden";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (ip.includes(":")) {
    const segs = ip.split(":").filter(Boolean).slice(0, 3);
    if (segs.length) return `${segs.join(":")}::/48`;
  }
  return "Masked";
}

export function detectOsAndDevice(uaRaw: string | null | undefined): {
  osName: string;
  deviceLabel: string;
  isDesktop: boolean;
  uaShort: string;
} {
  const ua = (uaRaw || "").trim();
  const isDesktop = /logic-super-intelligence|tauri/i.test(ua);
  const osName = /iphone|ipad|ios/i.test(ua)
    ? "iOS / iPadOS"
    : /android/i.test(ua)
      ? "Android"
      : /macintosh|mac os x/i.test(ua)
        ? "macOS"
        : /windows nt/i.test(ua)
          ? "Windows"
          : /linux/i.test(ua)
            ? "Linux"
            : "Unknown OS";

  const browser = isDesktop
    ? "Logic SI Desktop App"
    : /edg\//i.test(ua)
      ? "Microsoft Edge"
      : /chrome|crios/i.test(ua)
        ? "Chrome"
        : /safari/i.test(ua)
          ? "Safari"
          : /firefox/i.test(ua)
            ? "Firefox"
            : "Browser";

  return {
    osName,
    deviceLabel: `${browser} on ${osName}`.slice(0, 96),
    isDesktop,
    uaShort: ua.slice(0, 180) || "Unknown client",
  };
}
