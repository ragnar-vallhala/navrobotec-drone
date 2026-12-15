/* The current stable Navigator release, read from get.navrobotec.in.
 *
 * The puller on that host writes /navigator/stable/latest.json when a release
 * is published, so the version and the files below are never typed into this
 * site: publishing a release is enough. The fetch runs on the server and is
 * cached for RELEASE_REVALIDATE seconds (the puller itself runs every 15
 * minutes), which also means the browser never makes a cross-origin request.
 *
 * Everything in the manifest is treated as untrusted input. Only the exact file
 * names the puller accepts are kept, the version must be a plain x.y.z, and a
 * checksum must be 64 hex characters, because these values end up in links and
 * on the page. A fetch or shape failure returns null and the page falls back to
 * the folder listing rather than failing the build or showing wrong data. */

export const RELEASE_REVALIDATE = 900;
export const GET_ORIGIN = "https://get.navrobotec.in";
export const STABLE_LISTING = `${GET_ORIGIN}/navigator/stable/`;

export type Os = "windows" | "macos" | "linux";

export type ReleaseFile = { name: string; sha256: string; size: number; url: string };

export type OsRelease = {
  installer: ReleaseFile;
  notices: ReleaseFile | null;
};

export type Release = {
  version: string;
  sums: { name: "SHA256SUMS"; url: string };
  byOs: Partial<Record<Os, OsRelease>>;
};

const VERSION = /^\d+\.\d+\.\d+$/;
const SHA = /^[0-9a-f]{64}$/;

function installerOs(name: string, version: string): Os | null {
  const stem = `navigator-${version}-stable-`;
  if (name === `${stem}windows-x64-setup.exe`) return "windows";
  if (name === `${stem}macos-arm64.dmg`) return "macos";
  if (name === `${stem}linux-x86_64.AppImage`) return "linux";
  return null;
}

function noticesOs(name: string, version: string): Os | null {
  const m = name.match(
    new RegExp(`^navigator-${version.replace(/\./g, "\\.")}-stable-THIRD-PARTY-NOTICES-(linux|windows|macos)\\.md$`),
  );
  return m ? (m[1] as Os) : null;
}

export function parseRelease(raw: unknown): Release | null {
  if (!raw || typeof raw !== "object") return null;
  const { channel, version, files } = raw as Record<string, unknown>;
  if (channel !== "stable" || typeof version !== "string" || !VERSION.test(version)) return null;
  if (!Array.isArray(files)) return null;

  const base = `${GET_ORIGIN}/navigator/stable/${version}/`;
  const byOs: Release["byOs"] = {};
  const notices: Partial<Record<Os, ReleaseFile>> = {};

  for (const f of files) {
    if (!f || typeof f !== "object") continue;
    const { name, sha256, size } = f as Record<string, unknown>;
    if (typeof name !== "string" || typeof sha256 !== "string" || typeof size !== "number") continue;
    if (!SHA.test(sha256) || !Number.isFinite(size) || size <= 0) continue;
    const file: ReleaseFile = { name, sha256, size, url: base + encodeURIComponent(name) };
    const inst = installerOs(name, version);
    if (inst) byOs[inst] = { installer: file, notices: null };
    const note = noticesOs(name, version);
    if (note) notices[note] = file;
  }

  for (const os of Object.keys(byOs) as Os[]) byOs[os]!.notices = notices[os] ?? null;
  if (!Object.keys(byOs).length) return null;

  return { version, sums: { name: "SHA256SUMS", url: base + "SHA256SUMS" }, byOs };
}

export async function getRelease(): Promise<Release | null> {
  try {
    const res = await fetch(`${GET_ORIGIN}/navigator/stable/latest.json`, {
      next: { revalidate: RELEASE_REVALIDATE },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return parseRelease(await res.json());
  } catch {
    return null;
  }
}

export function formatSize(bytes: number): string {
  return `${(bytes / 1048576).toFixed(1)} MB`;
}
