"use client";

export default function TechStackMarqueeSection() {
  const technologies = [
    "Next.js 16",
    "React 19",
    "TypeScript",
    "Tailwind CSS",
    "Python 3.12",
    "FastAPI",
    "PostgreSQL",
    "Supabase",
    "Playwright",
    "Docker",
    "Vercel Edge",
    "AWS",
    "Framer Motion",
  ];

  return (
    <section className="py-12 bg-[#F8FAFC] border-b border-[#DFE7EF] overflow-hidden">
      <div className="mx-auto max-w-7xl px-6 lg:px-8 mb-6 text-center">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
          <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
          Core Production Technology Stack
        </span>
      </div>
      <div className="relative flex overflow-x-hidden group">
        <div className="animate-marquee whitespace-nowrap flex gap-10 md:gap-16 py-3 items-center">
          {[...technologies, ...technologies, ...technologies].map((tech, i) => (
            <span
              key={i}
              className="text-xl sm:text-2xl font-display font-semibold tracking-wide text-slate-400 hover:text-[#121826] transition-colors cursor-default select-none"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
