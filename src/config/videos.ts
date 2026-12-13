/**
 * Every video on the site lives here. To add a reel: drop the files into
 * public/videos/{landscape,portrait}/, add an entry, and place it with
 * <LitFilm id="…" /> or <LitReelRail ids={[…]} />.
 */

export interface LandscapeFilm {
  id: string;
  title: string;
  /** 720p source served to phones and small screens. */
  src720: string;
  /** 1080p source served to desktops only. */
  src1080?: string;
  poster: string;
}

export interface PortraitReel {
  id: string;
  title: string;
  /** Short muted loop shown on the card. */
  preview: string;
  /** Full reel with sound, opened in the player. */
  full: string;
  poster: string;
}

export const LANDSCAPE_FILMS: Record<string, LandscapeFilm> = {
  "lit-rebrand": {
    id: "lit-rebrand",
    title: "Logic Intelligence Technologies — who we are",
    src720: "/videos/landscape/lit-rebrand-720.mp4",
    src1080: "/videos/landscape/lit-rebrand-1080.mp4",
    poster: "/videos/posters/lit-rebrand.jpg",
  },
  brand: {
    id: "brand",
    title: "How we build: from idea to launch",
    src720: "/videos/landscape/brand-720.mp4",
    src1080: "/videos/landscape/brand-1080.mp4",
    poster: "/videos/posters/brand.jpg",
  },
  scale: {
    id: "scale",
    title: "Built to scale with your business",
    src720: "/videos/landscape/scale-720.mp4",
    src1080: "/videos/landscape/scale-1080.mp4",
    poster: "/videos/posters/scale.jpg",
  },
};

const reel = (n: number, id: string, title: string): PortraitReel => ({
  id,
  title,
  preview: `/videos/portrait/r${n}-preview.mp4`,
  full: `/videos/portrait/r${n}.mp4`,
  poster: `/videos/posters/r${n}.jpg`,
});

export const PORTRAIT_REELS: Record<string, PortraitReel> = {
  "system-basics": reel(1, "system-basics", "System basics every product needs"),
  "ai-agents": reel(2, "ai-agents", "What an AI agent actually does"),
  cdn: reel(3, "cdn", "Why a CDN makes your site fast"),
  "blast-radius": reel(4, "blast-radius", "When one service fails"),
  stack: reel(5, "stack", "The stack behind our builds"),
  "premium-web": reel(6, "premium-web", "What makes a website feel premium"),
};

/** Which reels appear on which service page. */
export const SERVICE_REELS: Record<string, string[]> = {
  "ai-agents-automation": ["ai-agents"],
  "full-stack-development": ["premium-web", "stack"],
  "web-designing": ["premium-web"],
  "cloud-deployment": ["cdn", "blast-radius"],
  "web-deployment": ["cdn"],
  "api-development": ["system-basics", "blast-radius"],
  "custom-saas-development": ["system-basics", "stack"],
};
