import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import BusinessProfileStep from './onboarding/BusinessProfileStep';
import BrandGuidelinesStep from './onboarding/BrandGuidelinesStep';
import ProductSetupStep from './onboarding/ProductSetupStep';
import CreativePreferencesStep from './onboarding/CreativePreferencesStep';
import CompletionStep from './onboarding/CompletionStep';

const STEPS = [
  { id: 1, title: 'Business Profile', component: BusinessProfileStep },
  { id: 2, title: 'Brand Guidelines', component: BrandGuidelinesStep },
  { id: 3, title: 'Product Setup', component: ProductSetupStep },
  { id: 4, title: 'Creative Preferences', component: CreativePreferencesStep },
  { id: 5, title: 'Complete Setup', component: CompletionStep },
];

export default function OnboardingWizard() {
  const [currentStepData, setCurrentStepData] = useState({});
  const queryClient = useQueryClient();

  const { data: progress, isLoading } = useQuery({
    queryKey: ['onboardingProgress'],
    queryFn: async () => {
      const response = await fetch('/api/onboarding/progress');
      if (!response.ok) {
        throw new Error('Failed to fetch progress');
      }
      return response.json();
    },
  });

  const updateStepMutation = useMutation({
    mutationFn: async ({ stepNumber, data }: { stepNumber: number; data: any }) => {
      const response = await fetch(`/api/onboarding/step/${stepNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error('Failed to update step');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboardingProgress'] });
    },
  });

  const completeOnboardingMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/onboarding/complete', { method: 'POST' });
      if (!response.ok) {
        throw new Error('Failed to complete onboarding');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboardingProgress'] });
      // Redirect to dashboard
      window.location.href = '/images';
    },
  });

  const handleNextStep = (stepNumber: number, data: any) => {
    updateStepMutation.mutate({ stepNumber, data });
  };

  const handleComplete = () => {
    completeOnboardingMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (progress?.isCompleted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-green-600 mb-4">Setup Complete!</h2>
            <p className="text-muted-foreground mb-6">Your account is ready for image projects.</p>
            <Button onClick={() => window.location.href = '/images'} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentStep = progress?.currentStep || 1;
  const completedSteps = progress?.completedSteps || [];
  const progressPercentage = (completedSteps.length / STEPS.length) * 100;

  const CurrentStepComponent = STEPS.find(step => step.id === currentStep)?.component;

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-2xl font-bold">Main Images Setup</CardTitle>
            <div className="space-y-3">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Step {currentStep} of {STEPS.length}</span>
                <span>{Math.round(progressPercentage)}% Complete</span>
              </div>
              <Progress value={progressPercentage} className="w-full" />
              <div className="flex justify-center space-x-4">
                {STEPS.map((step, index) => (
                  <div key={step.id} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      completedSteps.includes(step.id) 
                        ? 'bg-green-600 text-white' 
                        : step.id === currentStep 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-surface-bright text-muted-foreground'
                    }`}>
                      {completedSteps.includes(step.id) ? '✓' : step.id}
                    </div>
                    {index < STEPS.length - 1 && (
                      <div className={`w-8 h-0.5 mx-2 ${
                        completedSteps.includes(step.id) ? 'bg-green-600' : 'bg-surface-bright'
                      }`} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-8">
            {CurrentStepComponent && (
              <CurrentStepComponent
                onNext={(data: any) => handleNextStep(currentStep, data)}
                onComplete={handleComplete}
                initialData={getStepData(progress, currentStep)}
                isLastStep={currentStep === STEPS.length}
                isLoading={updateStepMutation.isPending || completeOnboardingMutation.isPending}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function getStepData(progress: any, stepNumber: number) {
  if (!progress) return {};
  
  switch (stepNumber) {
    case 1: return progress.businessProfile || {};
    case 2: return progress.brandGuidelines || {};
    case 4: return progress.creativePreferences || {};
    default: return {};
  }
}