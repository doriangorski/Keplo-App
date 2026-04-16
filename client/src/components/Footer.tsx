import { Link } from "wouter";
import keploLogo from "@assets/Profile Picture Circle_1750447992040.png";
import keploLogoLight from "@assets/Profile_Picture_Circle_1775555388018.png";
import { useCookieConsent } from "@/components/CookieConsent/useCookieConsent";
import { useTheme } from "@/contexts/ThemeContext";

export function Footer() {
  const { openSettings } = useCookieConsent();
  const { theme } = useTheme();

  return (
    <footer className="bg-surface-lowest border-t border-border py-12 md:py-16">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center mb-3">
              <img src={theme === 'dark' ? keploLogo : keploLogoLight} alt="Keplo Logo" className="w-7 h-7" />
              <span className="ml-2 text-lg font-bold text-on-surface">Keploscraper</span>
            </div>
            <p className="text-on-surface-variant text-sm">
              Amazon listing analysis and optimization tool.
            </p>
          </div>

          <div>
            <h3 className="text-on-surface font-semibold mb-4 text-xs tracking-[0.15em] uppercase">Legal</h3>
            <ul className="space-y-2 text-on-surface-variant text-sm">
              <li><Link href="/terms" className="hover:text-on-surface transition-colors">Terms of Service</Link></li>
              <li><Link href="/privacy" className="hover:text-on-surface transition-colors">Privacy Policy</Link></li>
              <li><Link href="/cookies" className="hover:text-on-surface transition-colors">Cookie Policy</Link></li>
              <li><Link href="/disclaimer" className="hover:text-on-surface transition-colors">Disclaimer</Link></li>
              <li><Link href="/acceptable-use" className="hover:text-on-surface transition-colors">Acceptable Use Policy</Link></li>
              <li>
                <button
                  onClick={openSettings}
                  className="hover:text-on-surface transition-colors text-left"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-on-surface font-semibold mb-4 text-xs tracking-[0.15em] uppercase">Support</h3>
            <ul className="space-y-2 text-on-surface-variant text-sm">
              <li><a href="mailto:support@keplo.com" className="hover:text-on-surface transition-colors">support@keplo.com</a></li>
              <li><Link href="/pricing" className="hover:text-on-surface transition-colors">Pricing</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border text-center text-on-surface-variant text-sm">
          © 2026 Keplo LLC. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
