import { useEffect } from "react";
import { Navigation } from "@/components/layout/navigation";
import { ArrowUp } from "lucide-react";

interface LegalPageLayoutProps {
  title: string;
  lastUpdated: string;
  metaTitle: string;
  metaDescription: string;
  children: React.ReactNode;
}

export function LegalPageLayout({ title, lastUpdated, metaTitle, metaDescription, children }: LegalPageLayoutProps) {
  useEffect(() => {
    document.title = metaTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", metaDescription);
    } else {
      const meta = document.createElement("meta");
      meta.name = "description";
      meta.content = metaDescription;
      document.head.appendChild(meta);
    }

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute("content", metaTitle);
    } else {
      const meta = document.createElement("meta");
      meta.setAttribute("property", "og:title");
      meta.content = metaTitle;
      document.head.appendChild(meta);
    }

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute("content", metaDescription);
    } else {
      const meta = document.createElement("meta");
      meta.setAttribute("property", "og:description");
      meta.content = metaDescription;
      document.head.appendChild(meta);
    }
  }, [metaTitle, metaDescription]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col" id="top">
      <Navigation />
      <main className="flex-1 max-w-3xl mx-auto px-8 py-12 w-full">
        <h1 className="text-3xl font-bold text-on-surface mb-2">{title}</h1>
        <p className="text-on-surface-variant mb-8">
          Effective Date: {lastUpdated}
        </p>
        <article className="legal-prose text-on-surface/90 space-y-6 text-base leading-relaxed">
          {children}
        </article>
        <div className="mt-12 pt-6 border-t border-border">
          <button
            onClick={scrollToTop}
            className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors text-sm"
          >
            <ArrowUp className="w-4 h-4" />
            Back to top
          </button>
        </div>
      </main>
    </div>
  );
}
