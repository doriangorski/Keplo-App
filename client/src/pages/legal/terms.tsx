import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function TermsOfService() {
  return (
    <LegalPageLayout
      title="Terms of Service"
      lastUpdated="March 23, 2026"
      metaTitle="Terms of Service | Keploscraper"
      metaDescription="Terms of Service for Keploscraper, an Amazon listing analysis tool by Keplo LLC."
    >
      <p>
        Welcome to Keploscraper. These Terms of Service ("Terms") govern your access to and use of the Keploscraper platform, website, and related services (collectively, the "Service") operated by Keplo LLC ("Keplo," "we," "us," or "our").
      </p>
      <p>
        By creating an account or using the Service, you agree to be bound by these Terms. If you do not agree to these Terms, please do not use the Service.
      </p>

      <section>
        <h2 id="description-of-service" className="text-xl font-semibold text-on-surface mt-8 mb-3">1. Description of Service</h2>
        <p>
          Keploscraper is a software-as-a-service (SaaS) platform that allows users to input Amazon Standard Identification Numbers (ASINs) and receive listing analysis reports and design briefs. The Service scrapes publicly available Amazon product data (including images, titles, bullet points, reviews, Best Seller Rank, and related information) and uses artificial intelligence to generate optimization recommendations.
        </p>
        <p className="mt-3">
          The Service relies on third-party data sources, including Amazon.com and affiliated Amazon marketplaces, that Keplo does not own or control. The availability, accuracy, and completeness of this data are subject to change at any time without notice.
        </p>
      </section>

      <section>
        <h2 id="eligibility" className="text-xl font-semibold text-on-surface mt-8 mb-3">2. Eligibility and Account Terms</h2>
        <p>To use the Service, you must:</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>Be at least 18 years old or the legal age of majority in your jurisdiction</li>
          <li>Provide accurate and complete registration information</li>
          <li>Maintain the security and confidentiality of your account credentials</li>
          <li>Accept responsibility for all activity that occurs under your account</li>
        </ul>
        <p className="mt-3">
          Each account is for a single individual. You may not share your login credentials with others or allow multiple people to use a single account. If you need access for a team, please contact us about our team plans.
        </p>
        <p className="mt-3">
          We reserve the right to suspend or terminate any account that violates these Terms, at our sole discretion and without prior notice.
        </p>
      </section>

      <section>
        <h2 id="subscription-payment" className="text-xl font-semibold text-on-surface mt-8 mb-3">3. Subscription and Payment Terms</h2>
        <p>Keploscraper offers paid subscription plans. By selecting a paid plan, you agree to the following:</p>
        <p className="mt-3"><strong>Billing:</strong> Subscriptions are billed on a recurring basis (monthly or annually, depending on your plan selection). Payment is processed through our third-party payment provider, Stripe.</p>
        <p className="mt-3"><strong>Auto-Renewal:</strong> Your subscription will automatically renew at the end of each billing period unless you cancel before the renewal date.</p>
        <p className="mt-3"><strong>Price Changes:</strong> We may change subscription pricing with at least 30 days' notice. Price changes will take effect at the start of your next billing period after the notice.</p>
        <p className="mt-3"><strong>Refunds:</strong> Refund requests are handled on a case-by-case basis. If you are unsatisfied with the Service, please contact support@keplo.com within 14 days of your purchase.</p>
        <p className="mt-3"><strong>Cancellation:</strong> You may cancel your subscription at any time through your account settings. Cancellation takes effect at the end of your current billing period. You will retain access to the Service until that date.</p>
        <p className="mt-3"><strong>Lapsed Subscriptions:</strong> If your subscription lapses, you will lose access to premium features. Your account data will be retained for 90 days, after which it may be deleted.</p>
      </section>

      <section>
        <h2 id="intellectual-property" className="text-xl font-semibold text-on-surface mt-8 mb-3">4. Intellectual Property</h2>
        <p><strong>Our Property:</strong> The Keploscraper platform, including its design, code, algorithms, branding, and all related intellectual property, is owned by Keplo LLC and protected by applicable intellectual property laws.</p>
        <p className="mt-3"><strong>Your Input Data:</strong> You retain ownership of any data you provide to the Service, including the ASINs you submit and any account information.</p>
        <p className="mt-3"><strong>Output Data:</strong> Reports, design briefs, and other materials generated by the Service are licensed to you for your own business use. You may share these materials with your team, designers, and consultants working on your behalf. You may not resell, redistribute, or commercially license the raw output of the Service.</p>
        <p className="mt-3"><strong>Shared Briefs:</strong> When you create a shared brief link (e.g., keploscraper.com/shared-brief/...), that brief becomes accessible to anyone with the link. You are responsible for managing who you share the link with. Keplo is not responsible for any unauthorized access to shared briefs.</p>
      </section>

      <section>
        <h2 id="acceptable-use" className="text-xl font-semibold text-on-surface mt-8 mb-3">5. Acceptable Use</h2>
        <p>
          Your use of the Service is subject to our <a href="/acceptable-use" className="text-primary hover:underline">Acceptable Use Policy</a>. By using the Service, you agree to comply with the Acceptable Use Policy, which is incorporated into these Terms by reference.
        </p>
      </section>

      <section>
        <h2 id="ai-content" className="text-xl font-semibold text-on-surface mt-8 mb-3">6. AI-Generated Content Disclosure</h2>
        <p>The Service uses artificial intelligence (including models from OpenAI and Anthropic) to generate analysis, recommendations, and design briefs. You acknowledge and agree that:</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>AI-generated content is provided as a starting point and should not be treated as definitive professional advice</li>
          <li>AI recommendations may contain errors, inaccuracies, or omissions</li>
          <li>You are responsible for reviewing and verifying all AI-generated content before acting on it</li>
          <li>Keplo does not guarantee any specific business outcomes from following AI-generated recommendations</li>
        </ul>
        <p className="mt-3">All AI-generated content within the Service is labeled accordingly, in compliance with applicable regulations.</p>
      </section>

      <section>
        <h2 id="disclaimer-of-warranties" className="text-xl font-semibold text-on-surface mt-8 mb-3">7. Disclaimer of Warranties</h2>
        <p className="uppercase text-sm">
          THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, OR STATUTORY. TO THE FULLEST EXTENT PERMITTED BY LAW, KEPLO DISCLAIMS ALL WARRANTIES, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
        </p>
        <p className="mt-3">Without limiting the foregoing, Keplo does not warrant that:</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>The Service will be uninterrupted, error-free, or secure</li>
          <li>The data provided through the Service will be accurate, complete, or current</li>
          <li>The results obtained from using the Service will meet your expectations or requirements</li>
          <li>Any errors in the Service will be corrected</li>
        </ul>
      </section>

      <section>
        <h2 id="limitation-of-liability" className="text-xl font-semibold text-on-surface mt-8 mb-3">8. Limitation of Liability</h2>
        <p className="uppercase text-sm">
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL KEPLO LLC, ITS OFFICERS, DIRECTORS, EMPLOYEES, OR AGENTS BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING OUT OF OR RELATED TO YOUR USE OF THE SERVICE.
        </p>
        <p className="uppercase text-sm mt-3">
          KEPLO'S TOTAL AGGREGATE LIABILITY FOR ALL CLAIMS RELATED TO THE SERVICE SHALL NOT EXCEED THE AMOUNT YOU PAID TO KEPLO IN THE TWELVE (12) MONTHS PRECEDING THE EVENT GIVING RISE TO THE CLAIM.
        </p>
        <p className="mt-3">This limitation applies to all causes of action, including breach of contract, tort (including negligence), strict liability, and any other legal theory.</p>
      </section>

      <section>
        <h2 id="indemnification" className="text-xl font-semibold text-on-surface mt-8 mb-3">9. Indemnification</h2>
        <p>You agree to indemnify, defend, and hold harmless Keplo LLC and its officers, directors, employees, and agents from and against any claims, damages, losses, liabilities, costs, and expenses (including reasonable attorneys' fees) arising out of or related to:</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>Your use of the Service</li>
          <li>Your violation of these Terms</li>
          <li>Your violation of any third-party rights, including Amazon's terms of service</li>
          <li>Any content you submit, share, or make available through the Service</li>
        </ul>
      </section>

      <section>
        <h2 id="third-party" className="text-xl font-semibold text-on-surface mt-8 mb-3">10. Third-Party Services and Disclaimers</h2>
        <p>
          Keploscraper is not affiliated with, endorsed by, or sponsored by Amazon.com, Inc. or any of its affiliates. Amazon and all related trademarks are the property of Amazon.com, Inc.
        </p>
        <p className="mt-3">
          The Service may integrate with or contain links to third-party services. Keplo is not responsible for the content, privacy practices, or availability of any third-party services.
        </p>
      </section>

      <section>
        <h2 id="termination" className="text-xl font-semibold text-on-surface mt-8 mb-3">11. Termination</h2>
        <p>Either party may terminate the account relationship at any time:</p>
        <p className="mt-3"><strong>By You:</strong> You may cancel your account at any time through your account settings or by contacting support@keplo.com.</p>
        <p className="mt-3"><strong>By Us:</strong> We may suspend or terminate your account immediately if you violate these Terms, the Acceptable Use Policy, or for any other reason at our sole discretion.</p>
        <p className="mt-3">Upon termination, your right to use the Service ceases immediately. We will retain your data for 90 days after termination, after which it may be permanently deleted. You may request a copy of your data before deletion by contacting support@keplo.com.</p>
      </section>

      <section>
        <h2 id="governing-law" className="text-xl font-semibold text-on-surface mt-8 mb-3">12. Governing Law and Dispute Resolution</h2>
        <p>
          These Terms are governed by and construed in accordance with the laws of the State of Wyoming, United States, without regard to conflict of law principles.
        </p>
        <p className="mt-3">
          Any dispute arising from these Terms or the Service shall first be attempted to be resolved through good-faith negotiation. If negotiation fails, disputes shall be resolved through binding arbitration in accordance with the rules of the American Arbitration Association, conducted in Cheyenne, Wyoming.
        </p>
        <p className="mt-3">
          For users located in the European Union: Nothing in these Terms affects your rights as a consumer under mandatory EU consumer protection laws. You retain the right to bring claims in your home jurisdiction where required by law. You may also use the EU Online Dispute Resolution platform at{" "}
          <a href="https://ec.europa.eu/odr" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://ec.europa.eu/odr</a>.
        </p>
      </section>

      <section>
        <h2 id="data-portability" className="text-xl font-semibold text-on-surface mt-8 mb-3">13. Data Portability and Switching Rights</h2>
        <p>
          In accordance with applicable data portability regulations, you have the right to export your data from Keploscraper in a commonly used, machine-readable format. To request a data export, contact support@keplo.com. We will fulfill export requests within 30 days.
        </p>
      </section>

      <section>
        <h2 id="changes" className="text-xl font-semibold text-on-surface mt-8 mb-3">14. Changes to These Terms</h2>
        <p>We may update these Terms from time to time. When we make material changes, we will:</p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>Notify you by email at the address associated with your account</li>
          <li>Post a notice within the application</li>
          <li>Update the "Effective Date" at the top of this page</li>
        </ul>
        <p className="mt-3">Changes take effect 30 days after notification. Your continued use of the Service after the effective date of any changes constitutes your acceptance of the revised Terms.</p>
      </section>

      <section>
        <h2 id="severability" className="text-xl font-semibold text-on-surface mt-8 mb-3">15. Severability</h2>
        <p>
          If any provision of these Terms is found to be unenforceable or invalid, that provision will be limited or eliminated to the minimum extent necessary, and the remaining provisions will remain in full force and effect.
        </p>
      </section>

      <section>
        <h2 id="entire-agreement" className="text-xl font-semibold text-on-surface mt-8 mb-3">16. Entire Agreement</h2>
        <p>
          These Terms, together with the <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>, <a href="/cookies" className="text-primary hover:underline">Cookie Policy</a>, <a href="/disclaimer" className="text-primary hover:underline">Disclaimer</a>, and <a href="/acceptable-use" className="text-primary hover:underline">Acceptable Use Policy</a>, constitute the entire agreement between you and Keplo LLC regarding your use of the Service.
        </p>
      </section>

      <section>
        <h2 id="contact" className="text-xl font-semibold text-on-surface mt-8 mb-3">17. Contact Information</h2>
        <p>If you have questions about these Terms, please contact us:</p>
        <p className="mt-3">
          Email: <a href="mailto:support@keplo.com" className="text-primary hover:underline">support@keplo.com</a>
        </p>
        <p className="mt-1">Keplo LLC, 1603 Capitol Ave STE 512C, Cheyenne, WY 82001</p>
      </section>
    </LegalPageLayout>
  );
}
