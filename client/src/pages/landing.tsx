import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Navigation } from "@/components/layout/navigation";

import { BarChart, CheckCircle, AlertCircle, Target, Image, Share2, Users, Globe } from "lucide-react";

import logoClearads from "@assets/clearads-color-logo_1_1771260016334_1_1771262504901.png";
import logoEssor from "@assets/ESSOR_Logo-1280x333_1771259955245_1_1771262504902.png";
import logoSuri from "@assets/SURI-Logo-500x362-1_1760961041456_1_1771263133687.png";
import logoAccelclub from "@assets/accelclub_1757333887320_1_1771263133686.png";
import logoSellerSessions from "@assets/images_1_1771263133687.png";
import logoProductPinion from "@assets/103013.534a18306e84ca89012663e6183d8934_1_1771263154518.png";
import logoPG from "@assets/Multimedia_Logos_PG_logo_black-thumb-big_1757333854126_1_1771262504903.png";
import logoFullstar from "@assets/dbfaa0ae6e8e8f7899d702656fb9fc87.w4229.h1593_1757333854125_1_1771262543759.png";
import logoLssogo from "@assets/lssogo_1757328601446_1_1771262504903.png";
import logoGyaLabs from "@assets/LOGO_1757328601446_1_1771262504902.png";
import logoLog2o from "@assets/LOG2O_1757328601446_1_1771262504902.png";
import logoEllaBella from "@assets/LO3GO_1757328601446_1_1771262504902.png";
import logoEttaVita from "@assets/ETTA_VITA_LOGO_1757328601446_1_1771262504902.png";
import logoGroup7 from "@assets/Group_7_1757328601446_1_1771262504902.png";
import logoDudeWipes from "@assets/dude-wipes-logo_1757328601446_1_1771262504902.png";

const partnerLogos: { src: string; style?: React.CSSProperties }[] = [
  { src: logoClearads },
  { src: logoEssor },
  { src: logoSuri },
  { src: logoAccelclub },
  { src: logoSellerSessions },
  { src: logoProductPinion },
  { src: logoPG },
  { src: logoFullstar },
  { src: logoLssogo },
  { src: logoGyaLabs },
  { src: logoLog2o },
  { src: logoEllaBella },
  { src: logoEttaVita },
  { src: logoGroup7 },
  { src: logoDudeWipes },
];

const logoAltText: Record<string, string> = {
  [logoClearads]: "Clear Ads logo",
  [logoEssor]: "Essor logo",
  [logoSuri]: "SURI logo",
  [logoAccelclub]: "Accelclub logo",
  [logoSellerSessions]: "Seller Sessions logo",
  [logoProductPinion]: "ProductPinion logo",
  [logoPG]: "Procter & Gamble logo",
  [logoFullstar]: "Fullstar logo",
  [logoLssogo]: "LSS logo",
  [logoGyaLabs]: "Gya Labs logo",
  [logoLog2o]: "Log2o logo",
  [logoEllaBella]: "Ella Bella logo",
  [logoEttaVita]: "Etta Vita logo",
  [logoGroup7]: "Group 7 logo",
  [logoDudeWipes]: "Dude Wipes logo",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Keplo",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI-powered Amazon listing optimization platform. Analyze products across 11 marketplaces, generate creative briefs, and create AI images to boost CTR and CVR.",
  "url": "https://keplo.com",
  "offers": [
    {
      "@type": "Offer",
      "name": "Pay As You Go",
      "price": "5.90",
      "priceCurrency": "USD",
      "description": "Standard Analysis — 1 credit per analysis, 15 free credits to start"
    },
    {
      "@type": "Offer",
      "name": "Conversion Club",
      "price": "229.00",
      "priceCurrency": "USD",
      "priceSpecification": {
        "@type": "UnitPriceSpecification",
        "billingDuration": "P1M"
      },
      "description": "100 credits per month, unlimited AI image generation, weekly expert sessions, exclusive community"
    }
  ],
  "brand": {
    "@type": "Organization",
    "name": "Keplo LLC",
    "url": "https://keplo.com"
  },
  "featureList": [
    "7-Section Product Analysis",
    "AI Image Generation",
    "Creative Design Briefs",
    "11 Amazon Marketplaces",
    "Team Collaboration",
    "Share & Export Reports"
  ]
};

export default function Landing() {
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    const message = urlParams.get('message');
    
    if (error && message) {
      setAuthError(decodeURIComponent(message));
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  return (
    <div className="min-h-screen bg-surface-lowest text-on-surface overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navigation />
      {authError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[calc(100%-2rem)] bg-red-950/90 backdrop-blur border border-red-500/30 p-4 rounded-lg shadow-lg">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-red-300 font-medium">Authentication Error</p>
              <p className="text-red-400 text-sm">{authError}</p>
            </div>
            <Button 
              variant="ghost"
              size="sm"
              onClick={() => setAuthError(null)} 
              className="text-red-400 hover:text-red-300 h-auto px-2 py-1 flex-shrink-0"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}
      {/* Hero Section — Asymmetric 7/5 Grid */}
      <section className="relative pt-16 pb-12 md:pt-24 md:pb-24 px-4 sm:px-12 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-gradient-to-b from-keplo-accent/[0.07] to-transparent -z-10"></div>
        <div className="max-w-[1400px] mx-auto text-center">
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full border border-keplo-accent/20 bg-keplo-accent/5 text-keplo-accent text-[10px] font-bold tracking-[0.2em] uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-keplo-accent animate-pulse"></span>
              AI-Powered Optimization
            </div>
            <h1 className="text-3xl sm:text-5xl md:text-8xl font-bold tracking-[-0.04em] leading-[0.95] text-on-surface">
              Boost Your <br/>
              <span className="text-keplo-accent italic">CTR & CVR</span>
            </h1>
            
            <p className="text-on-surface-variant text-base sm:text-xl md:text-2xl max-w-xl mx-auto leading-relaxed font-light">Optimize your Amazon listings today with AI-powered insights and images.</p>
            
            <div className="flex flex-col sm:flex-row gap-6 pt-4 justify-center">
              <Button 
                size="lg" 
                variant="accent"
                className="font-bold px-8 sm:px-12 py-4 sm:py-5 text-xs sm:text-sm tracking-wider sm:tracking-widest uppercase"
                onClick={() => window.open('https://keplo.com', '_blank')}
                data-testid="button-join-conversion-club-hero"
              >
                Join the Conversion Club →
              </Button>
              
              <Button 
                variant="outline" 
                size="lg" 
                className="px-8 sm:px-12 py-4 sm:py-5 text-xs sm:text-sm font-bold tracking-wider sm:tracking-widest uppercase border-on-surface/10 hover:border-on-surface/20"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-free-trial"
              >
                Start Free Trial
              </Button>
            </div>
            
            <p className="text-on-surface-variant/60 text-xs tracking-[0.15em] uppercase font-medium pt-2">15 free credits • AI image generation • Expert community</p>
          </div>

          <div className="mt-16 md:mt-24 rounded-xl overflow-hidden shadow-2xl">
            <div style={{position:'relative', width:'100%', height:'0px', paddingBottom:'56.250%'}}>
              <iframe 
                allow="fullscreen;autoplay" 
                allowFullScreen 
                height="100%" 
                src="https://streamable.com/e/bphzvx?autoplay=1&muted=1" 
                width="100%" 
                style={{border:'none', width:'100%', height:'100%', position:'absolute', left:'0px', top:'0px', overflow:'hidden'}}
              />
            </div>
          </div>
        </div>
      </section>
      {/* Logo Marquee */}
      <div className="py-12 bg-surface-lowest overflow-hidden">
        <p className="text-center text-on-surface-variant/40 text-[10px] uppercase tracking-[0.3em] font-bold mb-8">Trusted by leading brands</p>
        <div className="logo-marquee-wrapper">
          <div className="logo-marquee">
            {[...partnerLogos, ...partnerLogos].map((logo, i) => (
              <img
                key={i}
                src={logo.src}
                alt={logoAltText[logo.src] || "Partner logo"}
                className="logo-marquee-item"
                style={logo.style}
              />
            ))}
          </div>
        </div>
      </div>
      {/* What's Inside — Bento Grid */}
      <section id="features" className="py-16 md:py-40 px-4 sm:px-12 bg-surface-lowest">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-16 md:mb-24">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">
              What's Inside <span className="text-keplo-accent">Keplo</span>
            </h2>
            <p className="text-keplo-accent font-bold text-xs tracking-[0.3em] uppercase">
              Everything you need to analyze, optimize, and convert -- in one platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: BarChart, title: '7-Section Analysis', desc: 'Reviews, demographics, priority actions, content plans, and competitive intelligence in one report.' },
              { icon: Image, title: 'AI Image Generation', desc: 'Generate hero, listing, and A+ content images powered by your product research and buyer insights.' },
              { icon: Target, title: 'Creative Briefs', desc: 'AI-generated design directions for every listing image, ready to hand off to your team or designer.' },
              { icon: Globe, title: '11 Marketplaces', desc: 'Analyze products across US, UK, DE, FR, IT, ES, CA, JP, MX, IN, and AU.' },
              { icon: Users, title: 'Team Collaboration', desc: 'Invite team members, share analyses, and organize projects in color-coded folders.' },
              { icon: Share2, title: 'Share & Export', desc: 'Generate public links for any report or brief and share instantly with clients or teammates.' },
            ].map((feature, i) => (
              <div key={i} className="bg-surface-base rounded-xl p-5 sm:p-8 group hover:bg-surface-low transition-all duration-300">
                <feature.icon className="w-8 h-8 mb-6 text-keplo-accent" />
                <h3 className="text-lg font-bold mb-3 text-on-surface">{feature.title}</h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* How It Works — Editorial Steps */}
      <section id="how-it-works" className="py-16 md:py-40 px-4 sm:px-12 bg-surface-base">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-16 md:mb-24">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">
              How It <span className="text-keplo-accent">Works</span>
            </h2>
            <p className="text-keplo-accent font-bold text-xs tracking-[0.3em] uppercase">
              From ASIN to actionable insights in minutes.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
            <div className="space-y-6 group">
              <div className="w-14 h-14 rounded-xl bg-keplo-accent/10 flex items-center justify-center group-hover:bg-keplo-accent/20 transition-colors">
                <span className="text-xl font-bold text-keplo-accent">1</span>
              </div>
              <h3 className="text-xl font-bold text-on-surface">Submit ASIN</h3>
              <p className="text-on-surface-variant leading-relaxed">Enter any Amazon product ASIN or URL from 11 supported marketplaces.</p>
            </div>
            
            <div className="space-y-6 group">
              <div className="w-14 h-14 rounded-xl bg-keplo-accent/10 flex items-center justify-center group-hover:bg-keplo-accent/20 transition-colors">
                <span className="text-xl font-bold text-keplo-accent">2</span>
              </div>
              <h3 className="text-xl font-bold text-on-surface">AI Analysis</h3>
              <p className="text-on-surface-variant leading-relaxed">Our AI processes 100+ reviews, competitor data, and customer sentiment.</p>
            </div>
            
            <div className="space-y-6 group">
              <div className="w-14 h-14 rounded-xl bg-keplo-accent/10 flex items-center justify-center group-hover:bg-keplo-accent/20 transition-colors">
                <span className="text-xl font-bold text-keplo-accent">3</span>
              </div>
              <h3 className="text-xl font-bold text-on-surface">Get Your Report</h3>
              <p className="text-on-surface-variant leading-relaxed">Receive a 7-section report with priority actions, content strategies, and demographics.</p>
            </div>
            
            <div className="space-y-6 group">
              <div className="w-14 h-14 rounded-xl bg-keplo-accent/10 flex items-center justify-center group-hover:bg-keplo-accent/20 transition-colors">
                <span className="text-xl font-bold text-keplo-accent">4</span>
              </div>
              <h3 className="text-xl font-bold text-on-surface">Create Briefs</h3>
              <p className="text-on-surface-variant leading-relaxed">Turn insights into design briefs with AI-generated images for your team.</p>
            </div>
          </div>
        </div>
      </section>
      {/* Pricing Section */}
      <section id="pricing" className="py-16 md:py-40 px-4 sm:px-12 bg-surface-lowest">
        <div className="max-w-[1400px] mx-auto">
          <div className="text-center mb-16 md:mb-24">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">
              Choose Your <span className="text-keplo-accent">Plan</span>
            </h2>
            <p className="text-base sm:text-xl text-on-surface-variant max-w-3xl mx-auto leading-relaxed font-light">
              Get started with 15 free credits, or join the Conversion Club for the ultimate Amazon optimization experience.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 max-w-[1000px] mx-auto">
            {/* Regular Users */}
            <div className="bg-surface-base rounded-2xl p-5 sm:p-8 md:p-10 hover:bg-surface-low transition-all duration-300">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-on-surface mb-2">Pay As You Go</h3>
                <p className="text-on-surface-variant">For individual sellers</p>
              </div>
              
              <div className="text-center mb-8">
                <div className="text-2xl sm:text-4xl font-bold text-on-surface mb-1">15 Free Credits</div>
                <p className="text-on-surface-variant">to get started</p>
              </div>
              
              <div className="space-y-5 mb-10">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">Standard Analysis: <span className="text-on-surface font-medium">$5.90</span> (1 credit)</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">Extended Analysis: <span className="text-on-surface font-medium">$29.50</span> (5 credits)</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">Creative Brief: <span className="text-on-surface font-medium">$59</span> (10 credits)</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">AI-generated images included</p>
                </div>
              </div>
              
              <Button 
                size="lg" 
                variant="accent"
                className="w-full py-5 text-sm font-bold tracking-widest uppercase"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-get-started-pricing"
              >
                Get Started Free
              </Button>
            </div>
            
            {/* Conversion Club */}
            <div className="bg-gradient-to-b from-keplo-accent/10 to-surface-low rounded-2xl p-5 sm:p-8 md:p-10 relative">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <span className="bg-keplo-accent text-[#131313] text-[10px] font-bold px-5 py-1.5 rounded-full tracking-[0.15em] uppercase">Best Value</span>
              </div>
              
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-keplo-accent mb-2">Conversion Club</h3>
                <p className="text-on-surface-variant">For serious Amazon sellers</p>
              </div>
              
              <div className="text-center mb-8">
                <div className="text-2xl sm:text-4xl font-bold text-on-surface mb-1">100 Credits/month</div>
                <p className="text-on-surface-variant">included with membership</p>
              </div>
              
              <div className="space-y-5 mb-10">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">100 credits <span className="text-on-surface font-medium">every month</span></p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">Unlimited AI image generation</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">Weekly live expert sessions</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-keplo-accent flex-shrink-0 mt-0.5" />
                  <p className="text-on-surface">Exclusive seller community access</p>
                </div>
              </div>
              
              <Button 
                size="lg" 
                variant="accent"
                className="w-full py-5 text-sm font-bold tracking-widest uppercase"
                onClick={() => window.open('https://keplo.com', '_blank')}
                data-testid="button-join-conversion-club-pricing"
              >
                Join the Conversion Club
              </Button>
            </div>
          </div>
        </div>
      </section>
      {/* CTA Section — Editorial Container */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-12 py-16 md:py-40">
        <div className="bg-surface-base rounded-[2rem] p-6 sm:p-12 md:p-24 lg:p-32 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-full h-full opacity-20 bg-[radial-gradient(circle_at_top_right,rgba(240,192,64,0.15),transparent_60%)]"></div>
          <h2 className="text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-bold mb-8 md:mb-12 relative z-10 leading-tight tracking-[-0.04em]">
            Ready to Boost Your <br/><span className="text-keplo-accent italic">Amazon Sales</span>?
          </h2>
          <p className="text-on-surface-variant text-base sm:text-xl md:text-2xl max-w-2xl mx-auto mb-8 sm:mb-12 md:mb-16 relative z-10 leading-relaxed font-light">
            Get started with 15 free credits or join the Conversion Club for full access.
          </p>
          <div className="flex flex-col sm:flex-row gap-6 md:gap-8 justify-center relative z-10">
            <Button 
              size="lg" 
              variant="accent"
              className="px-8 sm:px-12 md:px-16 py-4 sm:py-5 md:py-6 text-xs sm:text-sm font-bold tracking-wider sm:tracking-widest uppercase shadow-[0_0_20px_rgba(240,192,64,0.2)]"
              onClick={() => window.open('https://keplo.com', '_blank')}
              data-testid="button-join-conversion-club-cta"
            >
              Join the Conversion Club
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="px-8 sm:px-12 md:px-16 py-4 sm:py-5 md:py-6 text-xs sm:text-sm font-bold tracking-wider sm:tracking-widest uppercase border-on-surface/10 hover:bg-on-surface/5"
              onClick={() => window.location.href = '/api/login'}
              data-testid="button-free-trial-cta"
            >
              Start Free Trial
            </Button>
          </div>
        </div>
      </section>
      
    </div>
  );
}
