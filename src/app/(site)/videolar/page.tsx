import type { CSSProperties } from "react";
import ExternalLink from "@/components/ExternalLink";
import PublicContentList from "@/components/PublicContentList";
import VideoCard from "@/components/VideoCard";
import { getVideos } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import contactData from "@/data/contact.json";
import styles from "./page.module.css";

export const metadata = pageMetadata({
  title: "Videolar",
  description: "Hacamat uygulaması, hazırlığı ve faydaları üzerine Prof. Dr. Muharrem Kıskaç'ın videoları.",
  path: "/videolar",
});

// data-enter gecikmesi: sıra numarası CSS'te --i olarak okunur.
const enterDelay = (i: number) => ({ "--i": i }) as CSSProperties;

export default function VideosPage() {
  return (
    <main id="main-content" className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow} data-enter style={enterDelay(0)}>
          Rehber
        </p>
        <h1 className={styles.title} data-enter style={enterDelay(1)}>
          Videolar
        </h1>
      </header>
      <div className={styles.body}>
        {/* Suspense yok: hazır sayfa HTML'i listeyi değil yükleniyor metnini gösterirdi. */}
        <PublicContentList
          load={getVideos}
          emptyText={
            <>
              Videolarımız çok yakında burada olacak. O zamana kadar{" "}
              <ExternalLink href={contactData.social.youtube}>
                YouTube kanalımıza
              </ExternalLink>{" "}
              göz atabilirsiniz.
            </>
          }
          renderItem={(video, index) => (
            <VideoCard video={video} index={index} />
          )}
        />
      </div>
    </main>
  );
}
