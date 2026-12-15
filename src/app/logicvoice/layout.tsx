import LogicVoiceHeader from "@/features/logic-voice/LogicVoiceHeader";
import ClientWidgets from "@/components/shared/client-widgets";

export default function LogicVoiceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LogicVoiceHeader />
      <main id="main-content" tabIndex={-1} className="w-full max-w-[100vw] overflow-x-hidden bg-white text-[#121826] focus:outline-none">
        {children}
      </main>
      <ClientWidgets />
    </>
  );
}
