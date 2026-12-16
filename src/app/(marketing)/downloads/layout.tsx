import { Poppins, JetBrains_Mono } from "next/font/google";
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
 * Downloads hub uses Groundline / Logic Voice's exact frosted luminous canvas (.gl-root + .app-canvas).
 */
export default function DownloadsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`gl-root ${poppins.variable} ${jetbrainsMono.variable} w-full max-w-[100vw] overflow-x-clip`}>
      <div aria-hidden className="app-canvas" />
      {children}
    </div>
  );
}
