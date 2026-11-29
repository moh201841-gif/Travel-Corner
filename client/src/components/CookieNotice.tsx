/**
 * Cookie notice.
 *
 * This site stores almost nothing: the fact that this notice has been dismissed, and the chosen
 * language. Both are first-party and neither identifies anyone — so the honest notice is a short
 * one that says exactly that, with a link to the privacy policy, and not a consent dialog offering
 * choices that would make no difference.
 *
 * If advertising or profiling trackers are ever added, this is not sufficient and a real consent
 * mechanism (refuse by default, load nothing before a choice) is required. That is recorded in the
 * admin's legal to-do rather than left for somebody to discover.
 *
 * The dismissal is kept in localStorage, wrapped in try/catch: in a private window or with site
 * data blocked, the accessor throws, and a cookie notice that crashes the page it sits on would be
 * a poor trade for remembering a dismissal.
 */
import { useEffect, useState } from "react";
import { Cookie, X } from "lucide-react";
import { useLocation } from "wouter";
import type { Language } from "@shared/seo";

const STORAGE_KEY = "travel-corner-cookie-notice";

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dismissed";
  } catch {
    // Treated as dismissed so a browser that blocks storage is not shown the notice on every page.
    return true;
  }
}

function writeDismissed() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "dismissed");
  } catch {
    /* Nothing to do: the notice simply reappears next time. */
  }
}

const COPY = {
  en: {
    body: "This site stores two things in your browser: that you have seen this notice, and your language. Neither identifies you, and we run no advertising trackers.",
    policy: "Read the privacy policy",
    dismiss: "Got it",
    close: "Dismiss cookie notice",
  },
  ar: {
    body: "يحفظ هذا الموقع عنصرين في متصفحك: أنك رأيت هذا الإشعار، ولغتك المختارة. ولا يُعرّف أيٌّ منهما شخصك، ولا نستخدم أي أدوات تتبع إعلانية.",
    policy: "اقرأ سياسة الخصوصية",
    dismiss: "حسناً",
    close: "إغلاق إشعار ملفات تعريف الارتباط",
  },
} as const;

export function CookieNotice({ lang }: { lang: Language }) {
  // Starts hidden and is shown from an effect, so a server-rendered or hydrated first paint never
  // flashes a notice the visitor has already dismissed.
  const [visible, setVisible] = useState(false);
  const [, navigate] = useLocation();
  const t = COPY[lang];

  useEffect(() => {
    if (!readDismissed()) setVisible(true);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    writeDismissed();
    setVisible(false);
  };

  return (
    <div className="cookie-notice" role="region" aria-label={lang === "ar" ? "إشعار الخصوصية" : "Privacy notice"}>
      <Cookie size={18} aria-hidden="true" />
      <p>{t.body}</p>
      <div className="cookie-notice-actions">
        <button
          type="button"
          className="cookie-notice-link"
          onClick={() => {
            navigate(`/${lang}/privacy`);
            dismiss();
          }}
        >
          {t.policy}
        </button>
        <button type="button" className="cookie-notice-accept" onClick={dismiss}>
          {t.dismiss}
        </button>
        <button type="button" className="cookie-notice-close" onClick={dismiss} aria-label={t.close}>
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
