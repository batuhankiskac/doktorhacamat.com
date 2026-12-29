import { Fragment, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import ArrowIcon from "@/components/ArrowIcon";
import contactData from "@/data/contact.json";
import { telHref, whatsappHref } from "@/lib/contact-links";
import buttonStyles from "@/styles/button.module.css";
import type { HomeHeroSection } from "./types";
import styles from "./HomeHero.module.css";

type HomeHeroProps = {
  section: HomeHeroSection;
  imageAlt: string;
  eyebrow?: string;
  workingHours?: string;
};

// Başlıkta vurgulanacak kelimeyi <em> içine alır; bulunamazsa düz metin döner.
function renderTitle(title: string, emphasis?: string) {
  const index = emphasis ? title.indexOf(emphasis) : -1;
  if (!emphasis || index === -1) return title;
  return (
    <>
      {title.slice(0, index)}
      <em>{emphasis}</em>
      {title.slice(index + emphasis.length)}
    </>
  );
}

// data-enter gecikmesi: sıra numarası CSS'te --i olarak okunur.
const enterDelay = (i: number) => ({ "--i": i }) as CSSProperties;

export default function HomeHero({
  section,
  imageAlt,
  eyebrow,
  workingHours,
}: HomeHeroProps) {
  const { addressLocality, addressRegion } = contactData.addressParts;

  return (
    <section className={styles.hero} id={section.id}>
      {/* Hero görseli (muayenehanede doktor portresi) LCP öğesidir: preload ile erken istenir. */}
      <div className={styles.media}>
        <Image
          src="/images/doctor.avif"
          alt={imageAlt}
          fill
          preload
          sizes="(min-width: 900px) 70vw, 100vw"
          className={styles.image}
        />
      </div>
      <div className={styles.overlay} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.content}>
          {eyebrow ? (
            <p className={styles.eyebrow} data-enter="fade" style={enterDelay(0)}>
              {eyebrow}
            </p>
          ) : null}
          <h1 className={styles.title} data-enter style={enterDelay(1)}>
            {renderTitle(section.title, section.titleEmphasis)}
          </h1>
          <p className={styles.subtitle} data-enter style={enterDelay(2)}>
            {section.subtitle}
          </p>
          <div className={styles.actions} data-enter style={enterDelay(3)}>
            <a
              href={telHref}
              className={`${buttonStyles.button} ${buttonStyles.light}`}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              Hemen Ara · {contactData.phone}
            </a>
            <a
              href={whatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonStyles.button} ${buttonStyles.ghostLight}`}
            >
              WhatsApp&apos;tan Yazın
              <span className="sr-only"> (yeni sekmede açılır)</span>
            </a>
            {section.ctas.map((cta) => (
              <Link prefetch={false} key={cta.href} href={cta.href} className={styles.textCta}>
                {cta.label}
                <ArrowIcon className={buttonStyles.icon} />
              </Link>
            ))}
          </div>
          <p className={styles.ctaNote} data-enter style={enterDelay(3)}>
            {addressLocality}, {addressRegion} · Randevu ile hasta kabul edilir.
          </p>
        </div>
        {workingHours ? (
          <div className={styles.chip} data-enter="fade" style={enterDelay(4)}>
            <span className={styles.chipLabel}>Çalışma saatleri</span>
            <span className={styles.chipValue}>
              {/* Wraps between the day groups, not inside "09:30 - 19:00". */}
              {workingHours.split(/(?<=,) /).map((part, index) => (
                <Fragment key={part}>
                  {index > 0 && " "}
                  <span className={styles.hoursPart}>{part}</span>
                </Fragment>
              ))}
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
