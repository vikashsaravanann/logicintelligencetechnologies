import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { getSignedInUser } from "@/lib/logic/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Logic AI", template: "%s | Logic AI" },
  description: "Logic AI, the assistant from Logic Intelligence Technologies.",
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function LogicLayout({ children }: { children: React.ReactNode }) {
  const user = await getSignedInUser();
  // The middleware already sends signed-out visitors to /login?next=…; this is the backstop.
  if (!user) redirect("/login?next=%2Flogic%2Fnew");
  return <div id="main-content">{children}</div>;
}
