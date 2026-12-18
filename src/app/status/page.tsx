import type { Metadata } from "next";
import { StatusBoard } from "./status-board";

export const metadata: Metadata = {
  title: "Platform Status | Logic Intelligence Technologies",
  description: "Live availability for the Logic Intelligence Technologies gateway and platform dependencies.",
  alternates: { canonical: "/status" },
};

export default function StatusPage() {
  return <StatusBoard />;
}
