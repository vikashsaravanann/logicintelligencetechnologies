import { Loader2 } from "lucide-react";

export default function Loading() {
  return <main role="status" className="flex min-h-[70vh] items-center justify-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Opening your order</main>;
}
