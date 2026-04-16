import type { Request, Response } from 'express';
import { 
  getOnboardingProgress, 
  updateOnboardingProgress, 
  completeOnboarding,
  saveBrandAsset,
  saveSubscriberProduct 
} from '../db/onboarding';
import { getUserImageSubscription } from '../db/imageSubscriptions';

// Get onboarding progress
export async function getOnboardingProgressRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if user has subscription
    const subscription = await getUserImageSubscription(req.user.id);
    if (!subscription) {
      return res.status(403).json({ error: 'Active subscription required' });
    }

    const progress = await getOnboardingProgress(req.user.id);
    res.json(progress);
  } catch (error) {
    console.error('Error fetching onboarding progress:', error);
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
}

// Update onboarding step
export async function updateOnboardingStepRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const stepNumber = parseInt(req.params.stepNumber);
    const stepData = req.body;
    
    const currentProgress = await getOnboardingProgress(req.user.id);
    const completedSteps = [...(currentProgress.completedSteps || [])];
    
    if (!completedSteps.includes(stepNumber)) {
      completedSteps.push(stepNumber);
    }

    const updateData: any = {
      currentStep: Math.max(stepNumber + 1, currentProgress.currentStep || 1),
      completedSteps,
    };

    // Save step-specific data
    switch (stepNumber) {
      case 1: // Business Profile
        updateData.businessProfile = stepData;
        break;
      case 2: // Brand Guidelines
        updateData.brandGuidelines = stepData;
        break;
      case 4: // Creative Preferences
        updateData.creativePreferences = stepData;
        break;
    }

    const updated = await updateOnboardingProgress(req.user.id, updateData);
    res.json(updated);
  } catch (error) {
    console.error('Error updating onboarding step:', error);
    res.status(500).json({ error: 'Failed to update step' });
  }
}

// Complete onboarding
export async function completeOnboardingRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const completed = await completeOnboarding(req.user.id);
    res.json({ message: 'Onboarding completed successfully', progress: completed });
  } catch (error) {
    console.error('Error completing onboarding:', error);
    res.status(500).json({ error: 'Failed to complete onboarding' });
  }
}

// Save product information
export async function saveProductRoute(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const product = await saveSubscriberProduct(req.user.id, req.body);
    res.json(product);
  } catch (error) {
    console.error('Error saving product:', error);
    res.status(500).json({ error: 'Failed to save product' });
  }
}