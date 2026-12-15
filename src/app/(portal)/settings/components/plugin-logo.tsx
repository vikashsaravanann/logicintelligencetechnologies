import { siDiscord, siGooglecalendar, siGooglesheets, siInstagram, siTelegram, siWhatsapp } from "simple-icons";
import { MessageCircle } from "lucide-react";

type Brand = { path: string; hex: string };
const BRANDS: Record<string, Brand> = {
  whatsapp: siWhatsapp,
  instagram: siInstagram,
  telegram: siTelegram,
  discord: siDiscord,
  "google-calendar": siGooglecalendar,
  "google-sheets": siGooglesheets,
};

/** Circular brand mark for a plugin: white glyph on the brand colour. */
export function PluginLogo({ id, name }: { id: string; name: string }) {
  const brand = BRANDS[id];
  const base = "grid h-11 w-11 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]";
  if (brand) {
    return (
      <span className={base} style={{ backgroundColor: `#${brand.hex}` }} role="img" aria-label={`${name} logo`}>
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-white" aria-hidden>
          <path d={brand.path} />
        </svg>
      </span>
    );
  }
  if (id === "cashfree") {
    return (
      <span className={`${base} bg-[#6933D3] text-[17px] font-extrabold text-white`} role="img" aria-label={`${name} logo`}>
        C
      </span>
    );
  }
  return (
    <span className={`${base} bg-[#1565C0] text-white`} role="img" aria-label={`${name} logo`}>
      <MessageCircle className="h-[22px] w-[22px]" />
    </span>
  );
}
