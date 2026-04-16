import { ImageOptimizationDashboard } from '@/components/image-optimization/image-optimization-dashboard';
import { Navigation } from '@/components/layout/navigation';

export default function ImageOptimizationDashboardPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <ImageOptimizationDashboard />
      </div>
    </div>
  );
}