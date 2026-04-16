import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Camera, Package, Clock, CheckCircle, Crown, Plus } from "lucide-react";
import SubscriptionPlans from '@/components/SubscriptionPlans';
import OnboardingWizard from '@/components/OnboardingWizard';
import ProjectCard from '@/components/ProjectCard';
import NewProjectModal from '@/components/NewProjectModal';
import { useToast } from "@/hooks/use-toast";

interface Subscription {
  id: number;
  planType: string;
  status: string;
  currentPeriodEnd: string;
  monthlyPrice: number;
  productsIncluded: number;
  imagesPerMonth: number;
}

export default function ImageDashboard() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: subscriptionData, isLoading } = useQuery({
    queryKey: ['imageSubscription'],
    queryFn: async () => {
      const response = await fetch('/api/images/subscription', {
        credentials: 'include'
      });
      if (!response.ok) {
        if (response.status === 401) {
          return { hasSubscription: false };
        }
        throw new Error('Failed to fetch subscription');
      }
      return response.json();
    },
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const response = await fetch('/api/auth/user');
      if (!response.ok) throw new Error('Failed to fetch user');
      return response.json();
    },
  });

  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await fetch('/api/projects', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch projects');
      return response.json();
    },
    enabled: !!subscriptionData?.hasSubscription && !!user?.imageOnboardingCompleted,
  });

  const handleSelectPlan = async (planId: string) => {
    setLoading(true);
    try {
      const response = await fetch('/api/images/subscription/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planType: planId }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create subscription');
      }
      
      if (data.clientSecret) {
        // For now, show success message - Step 3 will implement full checkout
        toast({
          title: "Subscription Created",
          description: "Redirecting to payment...",
        });
        
        // Redirect to existing checkout system with image subscription context
        window.location.href = `/checkout?subscription=true&client_secret=${data.clientSecret}`;
      }
    } catch (error) {
      console.error('Error creating subscription:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create subscription",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? It will remain active until the end of your billing period.')) {
      return;
    }

    try {
      const response = await fetch('/api/images/subscription/cancel', {
        method: 'POST',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to cancel subscription');
      }
      
      toast({
        title: "Subscription Cancelled",
        description: "Your subscription will remain active until the end of your billing period.",
      });
      
      // Refresh subscription data
      queryClient.invalidateQueries({ queryKey: ['imageSubscription'] });
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      toast({
        title: "Error",
        description: "Failed to cancel subscription",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-surface-base to-surface-low p-6 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-keplo-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!subscriptionData?.hasSubscription) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-surface-base to-surface-low p-6">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-2">
              <Camera className="h-8 w-8 text-keplo-accent" />
              <h1 className="text-3xl font-bold text-white">Professional Amazon Main Images</h1>
            </div>
            <p className="text-lg text-on-surface-variant max-w-3xl mx-auto">
              Get professionally designed main image variations delivered monthly. 
              Our expert designers create high-converting Amazon main images that comply with all marketplace requirements.
            </p>
          </div>
          
          <SubscriptionPlans onSelectPlan={handleSelectPlan} loading={loading} />
          
          <div className="text-center space-y-4 pt-8">
            <h3 className="text-xl font-semibold text-white">What You Get</h3>
            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <div className="text-center space-y-2">
                <Crown className="h-12 w-12 text-keplo-accent mx-auto" />
                <h4 className="font-semibold text-white">Professional Design</h4>
                <p className="text-sm text-on-surface-variant">Expert designers with Amazon marketplace expertise</p>
              </div>
              <div className="text-center space-y-2">
                <Package className="h-12 w-12 text-blue-400 mx-auto" />
                <h4 className="font-semibold text-white">Multiple Variations</h4>
                <p className="text-sm text-on-surface-variant">Get different angles and styles to test performance</p>
              </div>
              <div className="text-center space-y-2">
                <CheckCircle className="h-12 w-12 text-green-400 mx-auto" />
                <h4 className="font-semibold text-white">Marketplace Compliant</h4>
                <p className="text-sm text-on-surface-variant">All images meet Amazon's strict requirements</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Has subscription but onboarding not complete
  if (!user?.imageOnboardingCompleted) {
    return <OnboardingWizard />;
  }

  const subscription = subscriptionData.subscription as Subscription;

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface-base to-surface-low p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Main Images Dashboard</h1>
            <p className="text-on-surface-variant mt-2">Professional Amazon listing image service</p>
          </div>
          <Badge variant="secondary" className="text-sm">
            Active Subscription
          </Badge>
        </div>

        {/* Subscription Info */}
        <Card className="bg-surface-high/50">
          <CardHeader>
            <CardTitle className="text-xl text-white flex items-center gap-2">
              <Crown className="h-5 w-5 text-keplo-accent" />
              Your Subscription
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-on-surface-variant">Plan</p>
                <p className="text-lg font-semibold text-white capitalize">{subscription.planType}</p>
              </div>
              <div>
                <p className="text-sm text-on-surface-variant">Monthly Price</p>
                <p className="text-lg font-semibold text-white">${(subscription.monthlyPrice / 100).toFixed(0)}</p>
              </div>
              <div>
                <p className="text-sm text-on-surface-variant">Status</p>
                <Badge variant={subscription.status === 'active' ? 'default' : 'secondary'}>
                  {subscription.status}
                </Badge>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-on-surface-variant">Products Included</p>
                <p className="text-lg font-semibold text-white">{subscription.productsIncluded}</p>
              </div>
              <div>
                <p className="text-sm text-on-surface-variant">Images Per Month</p>
                <p className="text-lg font-semibold text-white">{subscription.imagesPerMonth}</p>
              </div>
            </div>
            <div className="pt-4 border-t">
              <Button 
                variant="outline" 
                onClick={handleCancelSubscription}
                className="text-red-400 border-red-400 hover:bg-red-400 hover:text-white"
              >
                Cancel Subscription
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-surface-high/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-on-surface">Active Projects</CardTitle>
              <Package className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {projects.filter((p: any) => ['awaiting_assets', 'brief_creation', 'in_design', 'client_review'].includes(p.status)).length}
              </div>
              <p className="text-xs text-on-surface-variant">Projects in progress</p>
            </CardContent>
          </Card>

          <Card className="bg-surface-high/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-on-surface">Images Delivered</CardTitle>
              <Camera className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {projects.reduce((total: number, p: any) => total + p.imagesDelivered, 0)}
              </div>
              <p className="text-xs text-on-surface-variant">This month</p>
            </CardContent>
          </Card>

          <Card className="bg-surface-high/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-on-surface">Pending Reviews</CardTitle>
              <Clock className="h-4 w-4 text-keplo-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {projects.filter((p: any) => p.status === 'client_review').length}
              </div>
              <p className="text-xs text-on-surface-variant">Awaiting feedback</p>
            </CardContent>
          </Card>

          <Card className="bg-surface-high/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-on-surface">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {projects.filter((p: any) => p.status === 'delivered').length}
              </div>
              <p className="text-xs text-on-surface-variant">All time</p>
            </CardContent>
          </Card>
        </div>

        {/* Projects Section */}
        <Card className="bg-surface-high/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-xl text-white">Your Projects</CardTitle>
              <p className="text-on-surface-variant">Manage your monthly image projects</p>
            </div>
            <NewProjectModal />
          </CardHeader>
          <CardContent>
            {projectsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-keplo-accent border-t-transparent rounded-full" />
              </div>
            ) : projects.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {projects.map((project: any) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onViewProject={(id) => {
                      // TODO: Navigate to project details page
                      console.log('View project:', id);
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-white mb-2">No projects yet</h3>
                <p className="text-on-surface-variant mb-6">Create your first project to get started with professional main images</p>
                <NewProjectModal 
                  trigger={
                    <Button variant="accent">
                      <Plus className="w-4 h-4 mr-2" />
                      Create First Project
                    </Button>
                  }
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}