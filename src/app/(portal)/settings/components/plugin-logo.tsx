import { PLUGINS } from "@/config/plugins";

/** Original circular brand mark for each Connector & Plugin app. */
export function PluginLogo({ id, name }: { id: string; name: string }) {
  const item = PLUGINS.find((p) => p.id === id);
  const src = item?.iconSrc ?? "/images/logos/circular/lit-company-256.png";

  if (id === "discord") {
    return (
      <span
        className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[#5865F2] shadow-sm ring-1 ring-black/10"
        role="img"
        aria-label={`${name} logo`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`${name} logo`} width={28} height={28} className="h-7 w-7 object-contain brightness-0 invert" />
      </span>
    );
  }

  if (id === "google-calendar" || id === "google-sheets" || id === "cashfree") {
    return (
      <span
        className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-2 shadow-sm ring-1 ring-black/10"
        role="img"
        aria-label={`${name} logo`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`${name} logo`} width={32} height={32} className="h-full w-full rounded-full object-contain" />
      </span>
    );
  }

  return (
    <span
      className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-black/10"
      role="img"
      aria-label={`${name} logo`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={`${name} logo`} width={48} height={48} className="h-full w-full rounded-full object-cover" />
    </span>
  );
}
