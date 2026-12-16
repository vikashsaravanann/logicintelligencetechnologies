import { Poppins, JetBrains_Mono } from "next/font/google";
import DocsHeader from "./components/DocsHeader";
import { DocsTransitionLayer } from "./components/DocsTransitionLayer";
import ClientWidgets from "@/components/shared/client-widgets";
import "@/features/groundline/groundline.css";

const poppins = Poppins({
  variable: "--font-gl-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-gl-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

/**
 * Standalone Developer Docs layout styled identically to Logic Voice and Groundline:
 * dedicated floating top header, centered Logic Super Intelligence route transition loader,
 * and unified company footer.
 */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className={`gl-root ${poppins.variable} ${jetbrainsMono.variable} w-full max-w-[100vw] overflow-x-clip`}>
        <div aria-hidden className="app-canvas" />
        <DocsHeader />
        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          <DocsTransitionLayer>{children}</DocsTransitionLayer>
        </main>
      </div>
      <ClientWidgets />
    </>
  );
}
