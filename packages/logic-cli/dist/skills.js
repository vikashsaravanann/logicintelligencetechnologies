import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
function parseFrontmatter(raw) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
    if (!match)
        return {};
    const meta = {};
    for (const line of match[1].split(/\r?\n/)) {
        const m = /^(name|description)\s*:\s*(.+)$/.exec(line.trim());
        if (m) {
            meta[m[1]] = m[2].replace(/^['"]|['"]$/g, "").trim();
        }
    }
    return meta;
}
function bundledSkillsDir() {
    const here = dirname(fileURLToPath(import.meta.url));
    const oneUp = resolve(here, "../skills");
    if (existsSync(oneUp))
        return oneUp;
    return resolve(here, "../../skills");
}
/**
 * Progressive Disclosure Step 1: Discover all SKILL.md headers (name + description only).
 */
export function discoverSkills(cwd = process.cwd()) {
    const roots = [
        bundledSkillsDir(),
        join(homedir(), ".logic", "skills"),
        join(cwd, ".logic", "skills"),
        join(cwd, "skills"),
    ];
    const bySlug = new Map();
    for (const root of roots) {
        if (!existsSync(root))
            continue;
        let entries = [];
        try {
            entries = readdirSync(root);
        }
        catch {
            continue;
        }
        for (const slug of entries) {
            const skillFile = join(root, slug, "SKILL.md");
            if (!existsSync(skillFile))
                continue;
            try {
                const head = readFileSync(skillFile, "utf8").slice(0, 1200);
                const meta = parseFrontmatter(head);
                bySlug.set(slug, {
                    slug,
                    name: meta.name || slug,
                    description: meta.description || "Custom Logic skill",
                    path: skillFile,
                });
            }
            catch {
                /* ignore unreadable skill */
            }
        }
    }
    return [...bySlug.values()].sort((a, b) => a.slug.localeCompare(b.slug));
}
/**
 * Progressive Disclosure Step 2: Load full markdown instructions ONLY when explicitly requested.
 */
export function loadSkillBody(skillPath) {
    return readFileSync(skillPath, "utf8");
}
