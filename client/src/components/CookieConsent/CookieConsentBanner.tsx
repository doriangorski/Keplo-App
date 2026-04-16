import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface CookieConsentBannerProps {
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onCustomize: () => void;
}

export function CookieConsentBanner({ onAcceptAll, onRejectAll, onCustomize }: CookieConsentBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 transition-transform duration-500 ease-out ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="bg-surface-lowest border-t border-border shadow-lg">
        <div className="max-w-[1200px] mx-auto px-6 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm text-on-surface-variant flex-1">
              We use cookies to improve your experience and analyze site usage. You can customize your preferences or accept all cookies.{" "}
              <Link href="/cookies" className="text-primary hover:underline">
                Learn more
              </Link>
            </p>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 shrink-0">
              <Button variant="outline" size="sm" onClick={onRejectAll}>
                Reject All
              </Button>
              <Button variant="outline" size="sm" onClick={onCustomize}>
                Customize
              </Button>
              <Button size="sm" onClick={onAcceptAll}>
                Accept All
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
