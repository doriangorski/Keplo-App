import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { CheckCircle, Sparkles, Camera, Users } from 'lucide-react';

interface Props {
  onComplete: () => void;
  isLoading?: boolean;
}

export default function CompletionStep({ onComplete, isLoading }: Props) {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        <h3 className="text-2xl font-semibold mb-2">Setup Complete!</h3>
        <p className="text-muted-foreground text-lg">
          Your account is now configured for professional main image creation
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-6 h-6 text-blue-600" />
            </div>
            <h4 className="font-semibold mb-2">AI-Powered Design</h4>
            <p className="text-sm text-muted-foreground">
              Our AI analyzes your products and brand to create compelling main images
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Camera className="w-6 h-6 text-purple-600" />
            </div>
            <h4 className="font-semibold mb-2">Professional Quality</h4>
            <p className="text-sm text-muted-foreground">
              Studio-quality images designed to maximize your Amazon conversions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 text-center">
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-orange-600" />
            </div>
            <h4 className="font-semibold mb-2">Expert Review</h4>
            <p className="text-sm text-muted-foreground">
              Every image is reviewed by our design team before delivery
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <h4 className="font-semibold mb-4">What happens next?</h4>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                <span className="text-green-600 text-sm font-semibold">1</span>
              </div>
              <div>
                <p className="font-medium">Project Creation</p>
                <p className="text-sm text-muted-foreground">Create your first image project in the dashboard</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                <span className="text-green-600 text-sm font-semibold">2</span>
              </div>
              <div>
                <p className="font-medium">Asset Upload</p>
                <p className="text-sm text-muted-foreground">Upload product photos and any brand assets</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                <span className="text-green-600 text-sm font-semibold">3</span>
              </div>
              <div>
                <p className="font-medium">Review & Delivery</p>
                <p className="text-sm text-muted-foreground">Receive your professional images within 3-5 business days</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center pt-6 border-t">
        <Button 
          onClick={onComplete}
          disabled={isLoading}
          size="lg"
          className="px-12"
        >
          {isLoading ? 'Setting up dashboard...' : 'Go to Dashboard'}
        </Button>
      </div>
    </div>
  );
}