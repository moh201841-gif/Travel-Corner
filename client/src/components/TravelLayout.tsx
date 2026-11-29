/**
 * Travel Corner shell — Atlas Journal editorial system.
 *
 * Pairs a composed navigation and utility footer with language-aware routes and
 * configuration-safe actions. "Configuration-safe" is the operating rule: a contact action is
 * rendered only when the number behind it has been entered in the admin, so the site never offers
 * a button that goes nowhere.
 *
 * The brand lockup uses `BrandLockup`, which falls back to the typographic wordmark while no logo
 * has been uploaded — the logo URL used to point at the retired Manus storage and 404 on every
 * page load.
 */
import { Menu, X, ArrowUpRight, ChevronRight } from "lucide-react";
import { ReactNode, useState } from "react";
import { useLocation } from "wouter";
import { Language, siteCopy } from "@/data/travelData";
import { BrandLockup } from "@/components/BrandImage";
import { ContactActions } from "@/components/ConversionSections";
import { CookieNotice } from "@/components/CookieNotice";
import { useTrustDetails, telHref } from "@/lib/siteData";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { LEGAL_PAGE_KEYS, LEGAL_PAGE_LABELS } from "@shared/legalContent";
import { staticPagePath } from "@shared/seo";

type LayoutProps = { lang: Language; children: ReactNode; active?: string };

const navKeys = ["destinations", "packages", "umrah", "services", "plan", "about", "inspiration", "contact"] as const;

export function TravelLayout({ lang, children, active }: LayoutProps) {
  const [, navigate] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const details = useTrustDetails(lang);
  const t = siteCopy[lang];
  const isAr = lang === "ar";

  const destinationFor = (key: string, targetLanguage = lang) => {
    const base = `/${targetLanguage}`;
    if (key === "home") return base;
    if (key === "plan") return `${base}/plan-your-trip`;
    return `${base}/${key}`;
  };

  const switchLanguage = () => {
    const current = window.location.pathname;
    const next = lang === "en" ? "ar" : "en";
    const normalized = current === "/" ? `/${next}` : current.replace(/^\/(en|ar)/, `/${next}`);
    navigate(normalized);
  };

  const whatsappUrl = buildWhatsAppUrl(
    details.whatsapp,
    isAr
      ? "مرحباً ترافل كورنر، أود الاستفسار عن أحد العروض."
      : "Hello Travel Corner, I would like to ask about one of your offers."
  );

  return (
    <div className="site-shell" dir={isAr ? "rtl" : "ltr"} lang={lang}>
      <div className="site-note">
        <span className="signal-dot" aria-hidden="true" />
        <span>{isAr ? "الأسعار وتواريخ السفر تخضع لتأكيد فريق ترافل كورنر قبل الحجز." : "Rates and travel dates are confirmed by the Travel Corner team before booking."}</span>
      </div>
      <header className="site-header">
        <button className="brand-lockup official-lockup" onClick={() => navigate(destinationFor("home"))} aria-label="Travel Corner home">
          <BrandLockup lang={lang} />
        </button>
        <nav className="desktop-nav" aria-label={isAr ? "التنقل الأساسي" : "Primary navigation"}>
          {navKeys.slice(0, 5).map((key) => (
            <button className={`nav-link ${active === key ? "is-active" : ""}`} key={key} onClick={() => navigate(destinationFor(key))}>
              {t.nav[key]}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          <button className="language-toggle" onClick={switchLanguage} aria-label={isAr ? "التبديل إلى الإنجليزية" : "Switch to Arabic"}>
            <span>{isAr ? "EN" : "ع"}</span>
          </button>
          <button className="header-cta" onClick={() => navigate(destinationFor("plan"))}>
            <span>{t.plan}</span><ArrowUpRight size={16} strokeWidth={2.2} />
          </button>
          <button className="menu-trigger" onClick={() => setMobileOpen(true)} aria-label={isAr ? "فتح القائمة" : "Open menu"}><Menu size={22} /></button>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label={isAr ? "قائمة التنقل" : "Navigation menu"}>
          <div className="mobile-menu-head">
            <div className="brand-lockup static official-lockup"><BrandLockup lang={lang} /></div>
            <button className="menu-close" onClick={() => setMobileOpen(false)} aria-label={isAr ? "إغلاق القائمة" : "Close menu"}><X size={23} /></button>
          </div>
          <div className="mobile-nav-links">
            <button onClick={() => { navigate(destinationFor("home")); setMobileOpen(false); }}>{t.nav.home}<ChevronRight size={20} /></button>
            {navKeys.map((key) => <button key={key} onClick={() => { navigate(destinationFor(key)); setMobileOpen(false); }}>{t.nav[key]}<ChevronRight size={20} /></button>)}
          </div>
          <div className="mobile-menu-bottom">
            <button className="header-cta full" onClick={() => { navigate(destinationFor("plan")); setMobileOpen(false); }}>{t.plan}<ArrowUpRight size={17} /></button>
            <button className="language-toggle wide" onClick={switchLanguage}>{isAr ? "English version" : "النسخة العربية"}</button>
          </div>
        </div>
      )}

      <main>{children}</main>

      <footer className="site-footer">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="brand-lockup static official-lockup"><BrandLockup lang={lang} /></div>
            <p>{isAr ? "ركنك الهادئ لخطة سفر مدروسة، من أول فكرة حتى لحظة الانطلاق." : "Your considered corner for travel that begins with a better conversation."}</p>
          </div>
          <div className="footer-links"><span>{isAr ? "استكشف" : "Explore"}</span>{(["destinations", "packages", "umrah", "inspiration"] as const).map((key) => <button key={key} onClick={() => navigate(destinationFor(key))}>{t.nav[key]}</button>)}</div>
          <div className="footer-links"><span>{isAr ? "خطط" : "Plan"}</span>{(["services", "plan", "contact"] as const).map((key) => <button key={key} onClick={() => navigate(destinationFor(key))}>{t.nav[key]}</button>)}</div>
          {/*
            The legal pages. Linked from every page of the site because that is where a visitor
            expects to find them, and because a policy nobody can reach is not a policy.
          */}
          <div className="footer-links">
            <span>{isAr ? "معلومات قانونية" : "Legal"}</span>
            {LEGAL_PAGE_KEYS.map((key) => (
              <button key={key} onClick={() => navigate(staticPagePath(lang, key))}>
                {LEGAL_PAGE_LABELS[key][lang]}
              </button>
            ))}
          </div>
          <div className="footer-status">
            <span className="status-label">{isAr ? "للحجز والاستفسار" : "Bookings & enquiries"}</span>
            {details.phones.map((phone) => {
              const href = telHref(phone);
              return href ? (
                <p key={phone}>
                  <a href={href} dir="ltr">{phone}</a>
                </p>
              ) : (
                <p key={phone} dir="ltr">{phone}</p>
              );
            })}
            {whatsappUrl && details.whatsapp && (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                {isAr ? `واتساب ${details.whatsapp}` : `WhatsApp ${details.whatsapp}`}
                <ArrowUpRight size={16} />
              </a>
            )}
            {details.email && (
              <p>
                <a href={`mailto:${details.email}`} dir="ltr">{details.email}</a>
              </p>
            )}
            <button onClick={() => navigate(destinationFor("contact"))}>{t.contact}<ArrowUpRight size={16} /></button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {details.legalName ?? "Travel Corner"}</span>
          {/* The licence number belongs in the footer of every page once it is entered, and nowhere
              at all until then. */}
          {details.license && (
            <span dir="ltr" className="footer-licence">
              {isAr ? "ترخيص" : "Licence"} {details.license.number}
            </span>
          )}
          <span>{isAr ? "الأسعار وتواريخ السفر تخضع للتأكيد قبل الحجز." : "Rates and travel dates are confirmed before booking."}</span>
        </div>
      </footer>

      {/* Sticky WhatsApp and call buttons, on every page. Each appears only if its number is set. */}
      <ContactActions lang={lang} />
      <CookieNotice lang={lang} />
    </div>
  );
}
