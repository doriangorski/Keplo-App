import { useState, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { ConversionClubOnlyModal } from "@/components/ui/conversion-club-only-modal";
import { AccountProvider } from "@/contexts/AccountContext";
import { CookieConsentProvider } from "@/components/CookieConsent/CookieConsentProvider";
import { ThemeProvider, ForceDarkMode } from "@/contexts/ThemeContext";
import Landing from "@/pages/landing";
import AccountChoice from "@/pages/account-choice";
import Pricing from "@/pages/pricing";
import Dashboard from "@/pages/dashboard";
import Admin from "@/pages/admin";
import AdminErrorReports from "@/pages/admin-error-reports";
import AdminN8NWorkflow from "@/pages/admin-n8n-workflow";
import AdminAnalysis from "@/pages/admin-analysis";
import Analysis from "@/pages/analysis";
import SharedAnalysis from "@/pages/shared-analysis";
import { DesignBriefPage } from "@/pages/DesignBriefPage";
import { SharedBriefPage } from "@/pages/SharedBriefPage";
import { SharedProductAnalysisPage } from "@/pages/SharedProductAnalysisPage";
import DesignBriefsPage from "@/pages/DesignBriefsPage";
import { ImageOptimizationPage } from "@/pages/ImageOptimizationPage";
import ImageOptimizationDashboard from "@/pages/ImageOptimizationDashboard";
import Checkout from "@/pages/checkout";
import BuyTokens from "@/pages/buy-tokens";
import CheckoutSuccess from "@/pages/checkout-success";
import PaymentHistory from "@/pages/payment-history";
import UserSettings from "@/pages/UserSettings";
import ImageDashboard from "@/pages/ImageDashboard";
import ImageOnboarding from "@/pages/ImageOnboarding";
import ProjectDetail from "@/pages/ProjectDetail";
import DesignerPortal from "@/pages/DesignerPortal";
import ProductDevelopmentPage from "@/pages/product-development";
import ProductAnalysisPage from "@/pages/ProductAnalysisPage";
import { EnhancedProductAnalysisPage } from "@/pages/EnhancedProductAnalysisPage";
import PaymentSuccessPage from "@/pages/PaymentSuccessPage";
import CheckoutDebug from "@/pages/checkout-debug";
import PublicDemoPage from "@/pages/public-demo";
import PublicAnalysisDemo from "@/pages/public-analysis-demo";
import MainImageOptimiserDashboard from "@/pages/MainImageOptimiserDashboard";
import ZapierUserHelp from "@/pages/ZapierUserHelp";
import { SessionInit } from "@/pages/SessionInit";
import PollsDashboard from "@/pages/polls-dashboard";
import PollDetail from "@/pages/poll-detail";
import AdminPolls from "@/pages/admin/admin-polls";
import ForumPost from "@/pages/forum-post";
import ForumNew from "@/pages/forum-new";
import CcCommunity from "@/pages/cc-community";
import CcCommunityPost from "@/pages/cc-community-post";
import CcCommunityNew from "@/pages/cc-community-new";
import CcCommunityMembers from "@/pages/cc-community-members";
import CcMemberProfile from "@/pages/cc-member-profile";
import ChallengeLanding from "@/pages/ChallengeLanding";
import ChallengeJoin from "@/pages/ChallengeJoin";
import ChallengeVerify from "@/pages/ChallengeVerify";
import ChallengeSetup from "@/pages/ChallengeSetup";
import ChallengeDashboardPage from "@/pages/ChallengeDashboardPage";
import TeamManagement from "@/pages/TeamManagement";
import AcceptInvitation from "@/pages/AcceptInvitation";
import CcDashboard from "@/pages/cc-dashboard";
import CcSubmit from "@/pages/cc-submit";
import CcReports from "@/pages/cc-reports";
import CcReportDetail from "@/pages/cc-report-detail";
import TermsOfService from "@/pages/legal/terms";
import PrivacyPolicy from "@/pages/legal/privacy";
import CookiePolicy from "@/pages/legal/cookies";
import DisclaimerPage from "@/pages/legal/disclaimer";
import AcceptableUsePolicy from "@/pages/legal/acceptable-use";
import CcResources from "@/pages/cc/CcResources";
import CcNews from "@/pages/cc/CcNews";
import CcSettings from "@/pages/cc/CcSettings";

import { Footer } from "@/components/Footer";

import NotFound from "@/pages/not-found";

function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const hideGlobalFooter = location.startsWith('/shared-brief');

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">{children}</div>
      {!hideGlobalFooter && <Footer />}
    </div>
  );
}

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [location] = useLocation();
  const [showMembershipModal, setShowMembershipModal] = useState(false);
  usePageTitle(isAuthenticated);

  const publicRoutes = ['/demo', '/demo-analysis', '/shared', '/shared-brief', '/shared-analysis', '/shared-product-analysis', '/account-choice', '/pricing', '/designer', '/zapier-help', '/session-init', '/challenge', '/team/accept', '/design-brief', '/design-briefs', '/brief', '/terms', '/privacy', '/cookies', '/disclaimer', '/acceptable-use'];
  const isPublicRoute = publicRoutes.some(route => location.startsWith(route));

  const [, setLoc] = useLocation();

  useEffect(() => {
    // Membership modal disabled - all users can access the platform
    setShowMembershipModal(false);
  }, [isAuthenticated, user, isPublicRoute]);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      const pendingInvitation = localStorage.getItem("pendingInvitation");
      if (pendingInvitation) {
        localStorage.removeItem("pendingInvitation");
        setLoc(`/team/accept/${pendingInvitation}`);
      }
    }
  }, [isAuthenticated, isLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <AppLayout>
      <ConversionClubOnlyModal isOpen={showMembershipModal} />
      <Switch>
      {/* Public routes - no authentication required */}
      <Route path="/demo">{() => <ForceDarkMode><PublicDemoPage /></ForceDarkMode>}</Route>
      <Route path="/demo-analysis">{() => <ForceDarkMode><PublicAnalysisDemo /></ForceDarkMode>}</Route>
      <Route path="/shared/:shareId" component={SharedAnalysis} />
      <Route path="/shared-brief/:shareId" component={SharedBriefPage} />
      <Route path="/shared-analysis/:id" component={SharedAnalysis} />
      <Route path="/shared-product-analysis/:shareId" component={SharedProductAnalysisPage} />
      <Route path="/account-choice">{() => <ForceDarkMode><AccountChoice /></ForceDarkMode>}</Route>
      <Route path="/pricing">{() => <ForceDarkMode><Pricing /></ForceDarkMode>}</Route>
      <Route path="/designer" component={DesignerPortal} />
      <Route path="/zapier-help" component={ZapierUserHelp} />
      <Route path="/session-init" component={SessionInit} />
      <Route path="/challenge">{() => <ForceDarkMode><ChallengeLanding /></ForceDarkMode>}</Route>
      <Route path="/challenge/join">{() => <ForceDarkMode><ChallengeJoin /></ForceDarkMode>}</Route>
      <Route path="/challenge/verify">{() => <ForceDarkMode><ChallengeVerify /></ForceDarkMode>}</Route>
      <Route path="/challenge/setup">{() => <ForceDarkMode><ChallengeSetup /></ForceDarkMode>}</Route>
      <Route path="/team/accept/:invitationId" component={AcceptInvitation} />
      <Route path="/terms">{() => <ForceDarkMode><TermsOfService /></ForceDarkMode>}</Route>
      <Route path="/privacy">{() => <ForceDarkMode><PrivacyPolicy /></ForceDarkMode>}</Route>
      <Route path="/cookies">{() => <ForceDarkMode><CookiePolicy /></ForceDarkMode>}</Route>
      <Route path="/disclaimer">{() => <ForceDarkMode><DisclaimerPage /></ForceDarkMode>}</Route>
      <Route path="/acceptable-use">{() => <ForceDarkMode><AcceptableUsePolicy /></ForceDarkMode>}</Route>
      <Route path="/design-brief/:id" component={DesignBriefPage} />
      <Route path="/design-briefs/:id" component={DesignBriefPage} />
      <Route path="/brief/:id" component={DesignBriefPage} />

      {!isAuthenticated ? (
        <Route path="/">
          <ForceDarkMode><Landing /></ForceDarkMode>
        </Route>
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/polls" component={PollsDashboard} />
          <Route path="/polls/:id" component={PollDetail} />
          <Route path="/forum/post/:id" component={ForumPost} />
          <Route path="/forum/new" component={ForumNew} />
          {(user as any)?.isAdmin && <Route path="/cc/community" component={CcCommunity} />}
          {(user as any)?.isAdmin && <Route path="/cc/community/new" component={CcCommunityNew} />}
          {(user as any)?.isAdmin && <Route path="/cc/community/post/:id" component={CcCommunityPost} />}
          {(user as any)?.isAdmin && <Route path="/cc/community/members" component={CcCommunityMembers} />}
          {(user as any)?.isAdmin && <Route path="/cc/community/members/:id" component={CcMemberProfile} />}
          <Route path="/analysis/:id" component={Analysis} />
          <Route path="/briefs" component={DesignBriefsPage} />
          <Route path="/image-optimization" component={ImageOptimizationDashboard} />
          <Route path="/image-optimization/:id" component={ImageOptimizationPage} />
          <Route path="/main-image-optimiser/:id" component={MainImageOptimiserDashboard} />
          <Route path="/buy-tokens" component={BuyTokens} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/checkout-debug" component={CheckoutDebug} />
          <Route path="/checkout-success" component={CheckoutSuccess} />
          <Route path="/payment-success" component={PaymentSuccessPage} />
          <Route path="/payment-history" component={PaymentHistory} />
          <Route path="/settings" component={UserSettings} />
          <Route path="/user-settings" component={UserSettings} />
          <Route path="/images" component={ImageDashboard} />
          <Route path="/images/onboarding" component={ImageOnboarding} />
          <Route path="/projects/:id" component={ProjectDetail} />
          <Route path="/product-development" component={ProductDevelopmentPage} />
          <Route path="/product-analysis" component={ProductAnalysisPage} />
          <Route path="/product-analysis/:asin" component={ProductAnalysisPage} />
          <Route path="/enhanced-analysis/:asin?" component={EnhancedProductAnalysisPage} />
          <Route path="/challenge/dashboard" component={ChallengeDashboardPage} />
          <Route path="/team" component={TeamManagement} />
          {(user as any)?.isAdmin && <Route path="/cc/dashboard" component={CcDashboard} />}
          {(user as any)?.isAdmin && <Route path="/cc/submit" component={CcSubmit} />}
          {(user as any)?.isAdmin && <Route path="/cc/reports/:id" component={CcReportDetail} />}
          {(user as any)?.isAdmin && <Route path="/cc/reports" component={CcReports} />}
          {(user as any)?.isAdmin && <Route path="/cc/resources" component={CcResources} />}
          {(user as any)?.isAdmin && <Route path="/cc/news" component={CcNews} />}
          {(user as any)?.isAdmin && <Route path="/cc/settings" component={CcSettings} />}
          {(user as any)?.isAdmin && <Route path="/admin" component={Admin} />}
          {(user as any)?.isAdmin && <Route path="/admin/analysis/:id" component={AdminAnalysis} />}
          {(user as any)?.isAdmin && <Route path="/admin/error-reports" component={AdminErrorReports} />}
          {(user as any)?.isAdmin && <Route path="/admin/n8n-workflow" component={AdminN8NWorkflow} />}
          {(user as any)?.isAdmin && <Route path="/admin/polls" component={AdminPolls} />}
        </>
      )}
      <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AccountProvider>
          <CookieConsentProvider>
            <TooltipProvider>
              <Toaster />
              <Router />
            </TooltipProvider>
          </CookieConsentProvider>
        </AccountProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
