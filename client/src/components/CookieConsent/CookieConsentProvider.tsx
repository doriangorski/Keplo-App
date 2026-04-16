import { createContext, useState, useEffect, useCallback } from "react";
import { CookieConsentBanner } from "./CookieConsentBanner";
import { CookieConsentModal } from "./CookieConsentModal";

export interface ConsentState {
  essential: boolean;
  analytics: boolean;
  functional: boolean;
}

interface CookieConsentContextType {
  consentState: ConsentState;
  hasConsented: boolean;
  updateConsent: (state: ConsentState) => void;
  openSettings: () => void;
}

const COOKIE_NAME = "keplo_cookie_consent";
const COOKIE_EXPIRY_DAYS = 365;

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function setCookie(name: string, value: string, days: number) {
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  const secure = window.location.protocol === "https:" ? ";Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${date.toUTCString()};path=/;SameSite=Lax${secure}`;
}

function clearNonEssentialCookies(state: ConsentState) {
  if (!state.analytics) {
    const analyticsPatterns = ["_ga", "_gid", "_gat"];
    document.cookie.split(";").forEach((c) => {
      const name = c.trim().split("=")[0];
      if (analyticsPatterns.some((p) => name.startsWith(p))) {
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
      }
    });
  }
}

export const CookieConsentContext = createContext<CookieConsentContextType | null>(null);

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const [consentState, setConsentState] = useState<ConsentState>({
    essential: true,
    analytics: false,
    functional: false,
  });
  const [hasConsented, setHasConsented] = useState(true);
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const stored = getCookie(COOKIE_NAME);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setConsentState({ essential: true, analytics: !!parsed.analytics, functional: !!parsed.functional });
        setHasConsented(true);
        setShowBanner(false);
      } catch {
        setHasConsented(false);
        setShowBanner(true);
      }
    } else {
      setHasConsented(false);
      setShowBanner(true);
    }
  }, []);

  const updateConsent = useCallback((state: ConsentState) => {
    const newState = { ...state, essential: true };
    setConsentState(newState);
    setHasConsented(true);
    setShowBanner(false);
    setShowModal(false);
    setCookie(COOKIE_NAME, JSON.stringify(newState), COOKIE_EXPIRY_DAYS);
    clearNonEssentialCookies(newState);
  }, []);

  const openSettings = useCallback(() => {
    setShowModal(true);
  }, []);

  return (
    <CookieConsentContext.Provider value={{ consentState, hasConsented, updateConsent, openSettings }}>
      {children}
      {showBanner && (
        <CookieConsentBanner
          onAcceptAll={() => updateConsent({ essential: true, analytics: true, functional: true })}
          onRejectAll={() => updateConsent({ essential: true, analytics: false, functional: false })}
          onCustomize={() => {
            setShowBanner(false);
            setShowModal(true);
          }}
        />
      )}
      {showModal && (
        <CookieConsentModal
          currentState={consentState}
          onSave={updateConsent}
          onClose={() => {
            setShowModal(false);
            if (!hasConsented) setShowBanner(true);
          }}
        />
      )}
    </CookieConsentContext.Provider>
  );
}
