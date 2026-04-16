import { Navigation } from "@/components/layout/navigation";
import { StreamlinedDashboard } from "@/components/dashboard/streamlined-dashboard";
import AnnouncementBanner from "@/components/ui/announcement-banner";

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnnouncementBanner />
        <StreamlinedDashboard />
      </div>
    </div>
  );
}