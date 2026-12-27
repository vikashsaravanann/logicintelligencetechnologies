"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** A computer shows the email wider than the phone layout of the designs (660px and below). */
const WIDTH = { computer: 700, phone: 375 } as const;
export type Device = keyof typeof WIDTH;

/** Computer view first; the phone view on a small screen, where the other one is too small to read. */
export function useDevice() {
  const [device, setDevice] = useState<Device>("computer");
  useEffect(() => {
    const small = window.matchMedia("(max-width: 639px)");
    const follow = () => setDevice(small.matches ? "phone" : "computer");
    follow();
    small.addEventListener("change", follow);
    return () => small.removeEventListener("change", follow);
  }, []);
  return [device, setDevice] as const;
}

const PREVIEW_STYLE = '<base target="_blank"><style>html,body{margin:0!important;padding:0!important}html{overflow:hidden}</style>';

/**
 * One email in a frame: always the same width for each device, exactly as high
 * as the email, and made smaller when the screen is narrower than a computer.
 */
export function EmailFrame({ html, device, title }: { html: string; device: Device; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const watcher = useRef<ResizeObserver | null>(null);
  const [room, setRoom] = useState(0);
  const [height, setHeight] = useState(480);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const measure = useCallback(() => {
    const root = frame.current?.contentDocument?.documentElement;
    if (!root) return;
    const next = Math.ceil(root.getBoundingClientRect().height);
    if (next > 0) setHeight(next);
  }, []);

  const watch = useCallback(() => {
    watcher.current?.disconnect();
    const body = frame.current?.contentDocument?.body;
    if (!body) return;
    watcher.current = new ResizeObserver(measure);
    watcher.current.observe(body);
    measure();
  }, [measure]);

  // The frame may have loaded before the page became interactive.
  useEffect(() => {
    watch();
    return () => watcher.current?.disconnect();
  }, [watch]);

  // A phone has its own narrow screen; only the computer view is scaled down.
  const width = device === "phone" ? Math.min(WIDTH.phone, room || WIDTH.phone) : WIDTH.computer;
  const scale = room && room < width ? room / width : 1;
  const document = html.includes("</head>") ? html.replace("</head>", `${PREVIEW_STYLE}</head>`) : PREVIEW_STYLE + html;

  return (
    <div ref={box} className="w-full min-w-0">
      <div className="mx-auto overflow-hidden rounded-xl border border-[var(--lit-border-light,#DFE7EF)]" style={{ width: width * scale + 2, height: height * scale + 2 }}>
        <iframe
          ref={frame}
          srcDoc={document}
          title={title}
          onLoad={watch}
          sandbox="allow-same-origin"
          scrolling="no"
          className="block border-0 bg-white"
          style={{ width, maxWidth: "none", height, transform: `scale(${scale})`, transformOrigin: "top left" }}
        />
      </div>
    </div>
  );
}
