import Link from "next/link";
import Platforms from "./Platforms";
import { getRelease, STABLE_LISTING } from "@/lib/navigator-release";
import styles from "./page.module.css";

/* The version and the file list come from get.navrobotec.in at request time and
   are cached for the same interval the puller runs at, so a published release
   shows up here without a change to this site. See lib/navigator-release.ts. */
/* Must be a literal: Next reads segment config statically. Keep equal to
   RELEASE_REVALIDATE in lib/navigator-release.ts (900 s, the puller interval). */
export const revalidate = 900;

export const metadata = {
  title: "Download Navigator",
  description:
    "Download NAVRobotec Navigator, the ground station for VAYU and VaiOS, for Windows, macOS and Linux. Every file is listed with its SHA-256 checksum.",
};

export default async function Download() {
  const release = await getRelease();

  return (
    <div className="page">
      <section className="section-tight">
        <div className="shell">
          <p className="label label-signal">Navigator</p>
          <h1 className="h1">Download Navigator</h1>
          <p className={`lede ${styles.lede}`}>
            The ground station for VAYU and VaiOS: plan a mission and watch the
            aircraft. The Linux and macOS builds also include a flight
            simulator.
          </p>
          {release && (
            <p className={`data ${styles.version}`}>
              Current stable release <strong>{release.version}</strong>
            </p>
          )}
        </div>
      </section>

      <section className="section-tight tinted rule">
        <div className="shell">
          {release ? (
            <>
              <Platforms release={release} />
              <p className={`small ${styles.sums}`}>
                All checksums for this release are in{" "}
                <a href={release.sums.url}>SHA256SUMS</a>. Compare the output of the
                command on each card with the value shown before you run the file.
              </p>
            </>
          ) : (
            <div className={styles.fallback} role="status">
              <h2 className="h3">The release list is not available right now.</h2>
              <p className="small">
                You can still get every published version, with its checksums, from
                the release folder.
              </p>
              <a href={STABLE_LISTING} className="btn btn-primary">
                Open the release folder
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="section-tight">
        <div className={`shell ${styles.more}`}>
          <p className="small">
            Need help getting started, or want Navigator in your fleet?
          </p>
          <div className={styles.actions}>
            <Link href="/docs/navigator" className="btn btn-ghost">
              Navigator docs
            </Link>
            <Link href="/contact" className="btn btn-ghost">
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
