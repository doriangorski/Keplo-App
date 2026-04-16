import { useEffect } from "react";
import { useLocation } from "wouter";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Keplo — AI-Powered Amazon Listing Optimization",
  "/pricing": "Pricing | Keplo",
  "/demo": "Live Demo | Keplo",
  "/demo-analysis": "Demo Analysis | Keplo",
  "/terms": "Terms of Service | Keplo",
  "/privacy": "Privacy Policy | Keplo",
  "/cookies": "Cookie Policy | Keplo",
  "/disclaimer": "Disclaimer | Keplo",
  "/acceptable-use": "Acceptable Use Policy | Keplo",
  "/account-choice": "Choose Account | Keplo",
  "/briefs": "Design Briefs | Keplo",
  "/settings": "Settings | Keplo",
  "/user-settings": "Settings | Keplo",
  "/buy-tokens": "Buy Credits | Keplo",
  "/checkout": "Checkout | Keplo",
  "/checkout-debug": "Checkout Debug | Keplo",
  "/checkout-success": "Checkout Success | Keplo",
  "/payment-success": "Payment Successful | Keplo",
  "/payment-history": "Payment History | Keplo",
  "/images": "Image Dashboard | Keplo",
  "/images/onboarding": "Image Onboarding | Keplo",
  "/polls": "Polls | Keplo",
  "/team": "Team Management | Keplo",
  "/challenge": "Challenge | Keplo",
  "/challenge/join": "Join Challenge | Keplo",
  "/challenge/verify": "Verify Challenge | Keplo",
  "/challenge/setup": "Challenge Setup | Keplo",
  "/challenge/dashboard": "Challenge Dashboard | Keplo",
  "/product-development": "Product Development | Keplo",
  "/product-analysis": "Product Analysis | Keplo",
  "/image-optimization": "Image Optimization | Keplo",
  "/designer": "Designer Portal | Keplo",
  "/zapier-help": "Zapier Help | Keplo",
  "/admin": "Admin | Keplo",
  "/forum/new": "New Forum Post | Keplo",
  "/cc/dashboard": "Conversion Club | Keplo",
  "/cc/submit": "Submit to CC | Keplo",
  "/cc/reports": "CC Reports | Keplo",
  "/cc/community": "Community | Keplo",
  "/cc/community/new": "New Community Post | Keplo",
  "/cc/community/members": "Community Members | Keplo",
  "/cc/resources": "Resources | Keplo",
  "/cc/news": "News | Keplo",
  "/cc/settings": "CC Settings | Keplo",
};

const PATTERN_TITLES: [RegExp, string][] = [
  [/^\/analysis\//, "Analysis | Keplo"],
  [/^\/design-brief\//, "Design Brief | Keplo"],
  [/^\/design-briefs\//, "Design Brief | Keplo"],
  [/^\/brief\//, "Design Brief | Keplo"],
  [/^\/shared-brief\//, "Shared Brief | Keplo"],
  [/^\/shared-analysis\//, "Shared Analysis | Keplo"],
  [/^\/shared-product-analysis\//, "Shared Product Analysis | Keplo"],
  [/^\/shared\//, "Shared Analysis | Keplo"],
  [/^\/image-optimization\//, "Image Optimization | Keplo"],
  [/^\/main-image-optimiser\//, "Main Image Optimiser | Keplo"],
  [/^\/polls\//, "Poll | Keplo"],
  [/^\/forum\/post\//, "Forum Post | Keplo"],
  [/^\/cc\/community\/post\//, "Community Post | Keplo"],
  [/^\/cc\/community\/members\//, "Member Profile | Keplo"],
  [/^\/cc\/reports\//, "CC Report | Keplo"],
  [/^\/product-analysis\//, "Product Analysis | Keplo"],
  [/^\/enhanced-analysis\//, "Enhanced Analysis | Keplo"],
  [/^\/admin\//, "Admin | Keplo"],
];

const CANONICAL_BASE = "https://keplo.com";

export function usePageTitle(isAuthenticated?: boolean) {
  const [location] = useLocation();

  useEffect(() => {
    if (location === "/" && isAuthenticated) {
      document.title = "Dashboard | Keplo";
    } else if (ROUTE_TITLES[location]) {
      document.title = ROUTE_TITLES[location];
    } else {
      let matched = false;
      for (const [pattern, title] of PATTERN_TITLES) {
        if (pattern.test(location)) {
          document.title = title;
          matched = true;
          break;
        }
      }
      if (!matched) {
        document.title = "Keplo — AI-Powered Amazon Listing Optimization";
      }
    }

    let canonical = document.querySelector<HTMLLinkElement>("link[rel='canonical']");
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = `${CANONICAL_BASE}${location === "/" ? "/" : location}`;
  }, [location, isAuthenticated]);
}
