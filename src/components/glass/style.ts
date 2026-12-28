/** Frosted glass on a soft blue and violet light: every box has the same edge, corner and shadow. */
export const GLASS = "border border-white/70 bg-white/65 shadow-[0_8px_30px_rgba(11,37,69,0.08)] backdrop-blur-xl print:border-slate-200 print:bg-white print:shadow-none";
export const CARD = `rounded-3xl p-5 sm:p-7 ${GLASS}`;
export const INPUT = "mt-1.5 h-12 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white/80 px-3.5 text-center text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15";
export const HEAD = "text-center text-base font-bold text-[var(--lit-navy,#0B2545)]";
export const BOX = "flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/60 px-4 py-4 text-center text-sm leading-relaxed text-slate-700 print:border-slate-200";
export const NUMBER = "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E3F2FD] text-xs font-bold text-[#1565C0]";
export const GRID = "mt-4 grid auto-rows-fr gap-3 sm:grid-cols-2";
/** Two columns; a last field without a neighbour takes the full width. */
export const FIELDS = "mt-5 grid gap-4 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2";
