import { Navigation } from "@/components/layout/navigation";
import { ChallengeDashboard } from "@/components/challenge/ChallengeDashboard";

export default function ChallengeDashboardPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <ChallengeDashboard />
    </div>
  );
}
