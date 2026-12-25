import Image from "next/image";
import { COMPANY, whatsappChatUrl } from "@/config/company";

const CHANNELS = [
  { name: "WhatsApp", href: whatsappChatUrl("Hi Logic Intelligence Technologies, I have a question about my agreement."), icon: "/images/social/whatsapp-circle.png" },
  { name: "LinkedIn", href: COMPANY.linkedinUrl, icon: "/images/social/linkedin-circle.png" },
  { name: "Instagram", href: COMPANY.instagramUrl, icon: "/images/social/instagram-circle.png" },
  { name: "Email", href: `mailto:${COMPANY.email}`, icon: "/images/social/email-circle.png" },
];

/** The foot of the signing page: how to reach the company, and nothing that leads away from signing. */
export function SigningFooter() {
  return (
    <footer className="mt-8 border-t border-sky-100 bg-white py-10 print:hidden">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#52677C]">Questions About This Agreement?</p>
        <ul className="flex flex-wrap items-center justify-center gap-3">
          {CHANNELS.map((channel) => (
            <li key={channel.name}>
              <a href={channel.href} target="_blank" rel="noopener noreferrer" aria-label={channel.name} title={channel.name} className="flex size-11 items-center justify-center rounded-full border border-sky-100 bg-white p-1 transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500">
                <Image src={channel.icon} alt="" width={36} height={36} className="rounded-full object-contain" />
              </a>
            </li>
          ))}
        </ul>
        <div className="text-[13px] text-[#334155]">
          <p className="font-semibold text-[#0B2545]">{COMPANY.legalName}</p>
          <p className="mt-0.5 text-[#52677C]">Coimbatore, Tamil Nadu, India</p>
        </div>
      </div>
    </footer>
  );
}
