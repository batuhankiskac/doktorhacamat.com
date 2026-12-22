import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotFoundContent from "@/components/NotFoundContent";
import AnalyticsConsent from "@/components/AnalyticsConsent";
import { CONSENT_DEFAULT_SCRIPT } from "@/lib/consent";
import styles from "./(site)/layout.module.css";

// Eşleşmeyen URL'ler (site) düzenine girmez; başlık, alt bilgi,
// çerez tercihi ve anonim sayaç burada eklenir.
export default function RootNotFound() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: CONSENT_DEFAULT_SCRIPT }} />
      <a href="#main-content" className={styles.skipLink}>
        İçeriğe atla
      </a>
      <Header />
      <NotFoundContent />
      <Footer />
      <AnalyticsConsent />
    </>
  );
}
