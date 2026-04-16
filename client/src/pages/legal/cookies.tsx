import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function CookiePolicy() {
  return (
    <LegalPageLayout
      title="Cookie Policy"
      lastUpdated="March 23, 2026"
      metaTitle="Cookie Policy | Keploscraper"
      metaDescription="Cookie Policy for Keploscraper. Learn about the cookies we use and how to manage your preferences."
    >
      <p>
        This Cookie Policy explains how Keplo LLC ("Keplo," "we," "us," or "our") uses cookies and similar tracking technologies on the Keploscraper platform (the "Service"). This policy should be read alongside our <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>.
      </p>

      <section>
        <h2 id="what-are-cookies" className="text-xl font-semibold text-on-surface mt-8 mb-3">1. What Are Cookies?</h2>
        <p>
          Cookies are small text files that are stored on your device (computer, tablet, or mobile phone) when you visit a website. They help the website remember your preferences and understand how you use the site. Cookies can be "persistent" (remaining on your device until they expire or you delete them) or "session" cookies (deleted when you close your browser).
        </p>
      </section>

      <section>
        <h2 id="types-of-cookies" className="text-xl font-semibold text-on-surface mt-8 mb-3">2. Types of Cookies We Use</h2>

        <h3 id="essential-cookies" className="text-lg font-medium text-on-surface mt-5 mb-2">a) Strictly Necessary Cookies</h3>
        <p>These cookies are essential for the Service to function properly. They enable core features such as authentication, session management, and security protections. These cookies cannot be disabled without breaking the Service.</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>Authentication and session tokens</li>
          <li>Security cookies (CSRF protection)</li>
          <li>Cookie consent preferences</li>
        </ul>
        <p className="mt-2 text-sm text-on-surface-variant">Legal basis: These cookies do not require consent as they are strictly necessary for the operation of the Service.</p>

        <h3 id="analytics-cookies" className="text-lg font-medium text-on-surface mt-5 mb-2">b) Analytics Cookies</h3>
        <p>These cookies help us understand how visitors use the Service, which pages are visited most, and how users navigate through the platform. This information helps us improve the user experience.</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>Page views and navigation patterns</li>
          <li>Feature usage tracking</li>
          <li>Performance and error monitoring</li>
        </ul>
        <p className="mt-2 text-sm text-on-surface-variant">Legal basis: Consent. These cookies are only set after you provide your consent through our cookie consent banner.</p>

        <h3 id="functional-cookies" className="text-lg font-medium text-on-surface mt-5 mb-2">c) Functional Cookies</h3>
        <p>These cookies remember your preferences and settings to provide a more personalized experience.</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>Language and display preferences</li>
          <li>Previously entered form data</li>
          <li>User interface customizations</li>
        </ul>
        <p className="mt-2 text-sm text-on-surface-variant">Legal basis: Consent. These cookies are only set after you provide your consent.</p>

        <h3 id="marketing-cookies" className="text-lg font-medium text-on-surface mt-5 mb-2">d) Marketing Cookies</h3>
        <p>We do not currently use marketing or advertising cookies. If this changes in the future, we will update this policy and request your consent before setting any marketing cookies.</p>
      </section>

      <section>
        <h2 id="third-party-cookies" className="text-xl font-semibold text-on-surface mt-8 mb-3">3. Third-Party Cookies</h2>
        <p>Some cookies on our Service are set by third-party services we use. These include:</p>
        <p className="mt-3"><strong>Stripe:</strong> Our payment processor may set cookies for fraud prevention and payment processing. See Stripe's Cookie Policy at stripe.com/cookies-policy/legal.</p>
        <p className="mt-3"><strong>Analytics providers:</strong> If we use analytics services, they may set cookies to collect usage data. We will list specific providers and links to their privacy policies here.</p>
        <p className="mt-3">We do not control third-party cookies. Please refer to each third party's own cookie and privacy policies for more information.</p>
      </section>

      <section>
        <h2 id="manage-cookies" className="text-xl font-semibold text-on-surface mt-8 mb-3">4. How to Manage Cookies</h2>

        <h3 id="manage-via-banner" className="text-lg font-medium text-on-surface mt-5 mb-2">a) Through Our Cookie Consent Banner</h3>
        <p>When you first visit the Service, you will see a cookie consent banner. You can accept all cookies, reject non-essential cookies, or customize your preferences by category. You can change your cookie preferences at any time by clicking the "Cookie Settings" link in the footer of any page.</p>

        <h3 id="manage-via-browser" className="text-lg font-medium text-on-surface mt-5 mb-2">b) Through Your Browser</h3>
        <p>Most web browsers allow you to manage cookies through their settings. You can typically:</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>View what cookies are stored on your device</li>
          <li>Delete individual cookies or all cookies</li>
          <li>Block cookies from specific or all websites</li>
          <li>Set your browser to notify you when a cookie is being set</li>
        </ul>
        <p className="mt-3">Please note that blocking or deleting essential cookies may prevent the Service from functioning properly.</p>
      </section>

      <section>
        <h2 id="updates" className="text-xl font-semibold text-on-surface mt-8 mb-3">5. Updates to This Cookie Policy</h2>
        <p>We may update this Cookie Policy from time to time to reflect changes in our practices or applicable laws. We will post the updated policy on this page and update the "Effective Date." Material changes will be communicated through the cookie consent banner or via email.</p>
      </section>

      <section>
        <h2 id="contact" className="text-xl font-semibold text-on-surface mt-8 mb-3">6. Contact Us</h2>
        <p>If you have questions about our use of cookies, please contact us:</p>
        <p className="mt-3">Email: <a href="mailto:support@keplo.com" className="text-primary hover:underline">support@keplo.com</a></p>
        <p className="mt-1">Keplo LLC, 1603 Capitol Ave STE 512C, Cheyenne, WY 82001</p>
      </section>
    </LegalPageLayout>
  );
}
