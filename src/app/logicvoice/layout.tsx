import { Poppins, JetBrains_Mono } from "next/font/google";
import LogicVoiceHeader from "@/features/logic-voice/LogicVoiceHeader";
import ClientWidgets from "@/components/shared/client-widgets";
import "@/features/groundline/groundline.css";

// Logic Voice uses Groundline's design system: same fonts, canvas and glass surfaces,
// scoped to .gl-root so the rest of the site is untouched.
const poppins = Poppins({ variable: "--font-gl-poppins", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-gl-jetbrains", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export default function LogicVoiceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className={`gl-root ${poppins.variable} ${jetbrainsMono.variable} w-full max-w-[100vw] overflow-x-clip`}>
        <div aria-hidden className="app-canvas" />
        <LogicVoiceHeader />
        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
      </div>
      <ClientWidgets />
    </>
  );
}
