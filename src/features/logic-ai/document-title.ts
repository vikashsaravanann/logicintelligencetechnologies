/** The title of a downloaded answer: its first heading, or a short first line. A whole sentence is not a title. */
export function documentTitle(content: string): string {
  const lines = content.replace(/```[\s\S]*?(```|$)/g, "").split("\n").map((line) => line.trim()).filter(Boolean);
  const clean = (line: string) => line.replace(/^#+\s*/, "").replace(/[*`]/g, "").replace(/:$/, "").trim();
  const heading = lines.find((line) => /^#{1,6}\s+\S/.test(line) || /^\*\*[^*]+\*\*:?$/.test(line));
  if (heading) return clean(heading).slice(0, 120);
  const first = clean(lines[0] ?? "");
  return first && first.length <= 70 && !/[.!?।]$/.test(first) && !/^[-|>\d]/.test(first) ? first : "Logic Super Intelligence Answer";
}
