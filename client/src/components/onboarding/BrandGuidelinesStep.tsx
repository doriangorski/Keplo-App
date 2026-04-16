import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Card, CardContent } from '../ui/card';

interface Props {
  onNext: (data: any) => void;
  initialData: any;
  isLoading?: boolean;
}

export default function BrandGuidelinesStep({ onNext, initialData, isLoading }: Props) {
  const [data, setData] = useState({
    brandColors: initialData.brandColors || '',
    logoDescription: initialData.logoDescription || '',
    brandPersonality: initialData.brandPersonality || '',
    designStyle: initialData.designStyle || '',
    competitorBrands: initialData.competitorBrands || '',
    avoidElements: initialData.avoidElements || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-semibold mb-2">Brand Guidelines</h3>
        <p className="text-muted-foreground">Help us understand your brand's visual identity and style preferences</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <h4 className="font-semibold mb-4">Visual Identity</h4>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="brandColors" className="text-sm font-medium">
                Brand Colors
              </Label>
              <Input
                id="brandColors"
                value={data.brandColors}
                onChange={(e) => setData({...data, brandColors: e.target.value})}
                placeholder="e.g., Navy blue (#1a365d), Gold (#f6e05e), White"
                className="mt-1"
              />
              <p className="text-sm text-muted-foreground mt-1">
                List your primary brand colors with hex codes if available
              </p>
            </div>

            <div>
              <Label htmlFor="logoDescription" className="text-sm font-medium">
                Logo Description
              </Label>
              <Textarea
                id="logoDescription"
                value={data.logoDescription}
                onChange={(e) => setData({...data, logoDescription: e.target.value})}
                placeholder="Describe your logo style, colors, and any text or symbols it contains"
                rows={3}
                className="mt-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h4 className="font-semibold mb-4">Brand Personality</h4>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="brandPersonality" className="text-sm font-medium">
                Brand Personality & Voice
              </Label>
              <Textarea
                id="brandPersonality"
                value={data.brandPersonality}
                onChange={(e) => setData({...data, brandPersonality: e.target.value})}
                placeholder="e.g., Professional yet approachable, Premium and luxurious, Fun and energetic, Minimalist and clean"
                rows={3}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="designStyle" className="text-sm font-medium">
                Preferred Design Style
              </Label>
              <Textarea
                id="designStyle"
                value={data.designStyle}
                onChange={(e) => setData({...data, designStyle: e.target.value})}
                placeholder="e.g., Modern and clean, Bold and eye-catching, Elegant and sophisticated, Simple and minimalist"
                rows={3}
                className="mt-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h4 className="font-semibold mb-4">Competitive Landscape</h4>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="competitorBrands" className="text-sm font-medium">
                Competitor Brands You Admire
              </Label>
              <Textarea
                id="competitorBrands"
                value={data.competitorBrands}
                onChange={(e) => setData({...data, competitorBrands: e.target.value})}
                placeholder="List brands in your space that have great visual design that you'd like to emulate"
                rows={3}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="avoidElements" className="text-sm font-medium">
                Elements to Avoid
              </Label>
              <Textarea
                id="avoidElements"
                value={data.avoidElements}
                onChange={(e) => setData({...data, avoidElements: e.target.value})}
                placeholder="e.g., Bright neon colors, Cluttered layouts, Comic fonts, Overly busy backgrounds"
                rows={3}
                className="mt-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end pt-6 border-t">
        <Button 
          type="submit" 
          disabled={isLoading}
          className="px-8"
        >
          {isLoading ? 'Saving...' : 'Continue'}
        </Button>
      </div>
    </form>
  );
}