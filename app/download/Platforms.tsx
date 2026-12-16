"use client";

import { useSyncExternalStore } from "react";
import { formatSize, type Os, type Release } from "@/lib/navigator-release";
import styles from "./page.module.css";

/* Which card to highlight. The server cannot know, so the first render (and the
   static HTML) highlights nothing and every card is fully usable; the client
   then marks the visitor's own. useSyncExternalStore gives exactly that: its
   server snapshot is null, and there is no effect that sets state afterwards.
   Decoration only — nothing here hides a download. */
function detectOs(): Os | null {
  const ua = navigator.userAgent;
  if (/android|iphone|ipad|ipod/i.test(ua)) return null; // desktop app: no match on phones
  if (/windows/i.test(ua)) return "windows";
  if (/macintosh|mac os x/i.test(ua)) return "macos";
  if (/linux|x11/i.test(ua)) return "linux";
  return null;
}
const subscribe = () => () => {};

type Card = {
  os: Os;
  title: string;
  requirement: string;
  note?: string;
  steps: string[];
  verify: string;
};

const CARDS: Card[] = [
  {
    os: "windows",
    title: "Windows",
    requirement: "Windows 64-bit installer",
    note: "Flight simulator not included yet (Linux and macOS only).",
    steps: ["Run the setup file and follow the installer.", "Start Navigator from the Start menu."],
    verify: "Get-FileHash <file> -Algorithm SHA256",
  },
  {
    os: "macos",
    title: "macOS",
    requirement: "Apple silicon (M1 or later)",
    note: "Signed, and includes the flight simulator.",
    steps: ["Open the disk image.", "Drag Navigator into Applications, then open it from there."],
    verify: "shasum -a 256 <file>",
  },
  {
    os: "linux",
    title: "Linux",
    requirement: "x86_64 AppImage",
    note: "Includes the flight simulator.",
    steps: [
      "Make it executable: chmod +x <file>",
      "Run it: ./<file>",
      "On some distributions an AppImage also needs FUSE 2 installed.",
    ],
    verify: "sha256sum <file>",
  },
];

export default function Platforms({ release }: { release: Release }) {
  const mine = useSyncExternalStore(subscribe, detectOs, () => null);

  return (
    <div className={styles.cards}>
      {CARDS.map((card) => {
        const entry = release.byOs[card.os];
        if (!entry) return null;
        const { installer, notices } = entry;
        const isMine = mine === card.os;
        return (
          <article
            key={card.os}
            className={styles.card}
            data-mine={isMine ? "" : undefined}
            aria-labelledby={`dl-${card.os}`}
          >
            <header className={styles.cardHead}>
              <h2 id={`dl-${card.os}`} className="h3">
                {card.title}
              </h2>
              {isMine && <span className={`label label-signal ${styles.yours}`}>Your system</span>}
            </header>
            <p className={`small ${styles.requirement}`}>
              {card.requirement}
              {card.note ? `. ${card.note}` : ""}
            </p>

            <a
              href={installer.url}
              className={`btn ${isMine ? "btn-primary" : "btn-ghost"} btn-block`}
              download
            >
              Download {formatSize(installer.size)}
            </a>

            <dl className={styles.meta}>
              <dt className="label">File</dt>
              <dd className="data">{installer.name}</dd>
              <dt className="label">SHA-256</dt>
              <dd className={`data ${styles.hash}`}>{installer.sha256}</dd>
            </dl>

            <ol className={`small ${styles.steps}`}>
              {card.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>

            <p className={`small ${styles.links}`}>
              Check it: <code className="data">{card.verify}</code>
            </p>
            {notices && (
              <p className={`small ${styles.links}`}>
                <a href={notices.url}>Third-party notices</a>
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
