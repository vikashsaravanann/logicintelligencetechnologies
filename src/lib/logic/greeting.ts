const IST_TIME_ZONE = "Asia/Kolkata";

export function getLogicGreeting(now: Date = new Date()): string {
  const hourPart = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: IST_TIME_ZONE,
  })
    .formatToParts(now)
    .find((part) => part.type === "hour");
  const hour = Number(hourPart?.value);

  if (hour >= 2 && hour < 5) return "Good early morning";
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}
