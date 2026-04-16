import { useState } from 'react';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Checkbox } from '../ui/checkbox';

interface Props {
  onNext: (data: any) => void;
  initialData: any;
  isLoading?: boolean;
}

export default function CreativePreferencesStep({ onNext, initialData, isLoading }: Props) {
  const [data, setData] = useState({
    imageStyles: initialData.imageStyles || [],
    photographyTypes: initialData.photographyTypes || [],
    backgroundPreferences: initialData.backgroundPreferences || [],
    specialRequests: initialData.specialRequests || '',
    inspirationNotes: initialData.inspirationNotes || '',
  });

  const imageStyleOptions = [
    { id: 'lifestyle', label: 'Lifestyle (product in use)' },
    { id: 'minimal', label: 'Minimal & Clean' },
    { id: 'premium', label: 'Premium & Luxurious' },
    { id: 'bright', label: 'Bright & Energetic' },
    { id: 'professional', label: 'Professional & Corporate' },
    { id: 'creative', label: 'Creative & Artistic' },
  ];

  const photographyTypeOptions = [
    { id: 'product-only', label: 'Product Only' },
    { id: 'with-props', label: 'Product with Props' },
    { id: 'scale-reference', label: 'Size/Scale Reference' },
    { id: 'angle-variety', label: 'Multiple Angles' },
    { id: 'detail-shots', label: 'Detail Close-ups' },
    { id: 'packaging', label: 'Include Packaging' },
  ];

  const backgroundOptions = [
    { id: 'white', label: 'Pure White' },
    { id: 'light-neutral', label: 'Light Neutral Colors' },
    { id: 'textured', label: 'Textured Surfaces' },
    { id: 'gradient', label: 'Subtle Gradients' },
    { id: 'branded', label: 'Brand Color Backgrounds' },
    { id: 'contextual', label: 'Contextual Environments' },
  ];

  const handleArrayChange = (field: string, value: string, checked: boolean) => {
    setData(prev => ({
      ...prev,
      [field]: checked 
        ? [...prev[field as keyof typeof prev] as string[], value]
        : (prev[field as keyof typeof prev] as string[]).filter(item => item !== value)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-semibold mb-2">Creative Preferences</h3>
        <p className="text-muted-foreground">Help us understand your visual preferences for your main images</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Image Styles</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            {imageStyleOptions.map((option) => (
              <div key={option.id} className="flex items-center space-x-2">
                <Checkbox
                  id={option.id}
                  checked={data.imageStyles.includes(option.id)}
                  onCheckedChange={(checked) => handleArrayChange('imageStyles', option.id, checked as boolean)}
                />
                <Label htmlFor={option.id} className="text-sm font-normal">
                  {option.label}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Photography Types</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            {photographyTypeOptions.map((option) => (
              <div key={option.id} className="flex items-center space-x-2">
                <Checkbox
                  id={option.id}
                  checked={data.photographyTypes.includes(option.id)}
                  onCheckedChange={(checked) => handleArrayChange('photographyTypes', option.id, checked as boolean)}
                />
                <Label htmlFor={option.id} className="text-sm font-normal">
                  {option.label}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Background Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            {backgroundOptions.map((option) => (
              <div key={option.id} className="flex items-center space-x-2">
                <Checkbox
                  id={option.id}
                  checked={data.backgroundPreferences.includes(option.id)}
                  onCheckedChange={(checked) => handleArrayChange('backgroundPreferences', option.id, checked as boolean)}
                />
                <Label htmlFor={option.id} className="text-sm font-normal">
                  {option.label}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Additional Requirements</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="specialRequests" className="text-sm font-medium">
              Special Requests or Requirements
            </Label>
            <Textarea
              id="specialRequests"
              value={data.specialRequests}
              onChange={(e) => setData({...data, specialRequests: e.target.value})}
              placeholder="Any specific requirements, compliance needs, or special considerations"
              rows={3}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="inspirationNotes" className="text-sm font-medium">
              Inspiration & Reference Notes
            </Label>
            <Textarea
              id="inspirationNotes"
              value={data.inspirationNotes}
              onChange={(e) => setData({...data, inspirationNotes: e.target.value})}
              placeholder="Describe any specific inspiration, reference images, or visual direction you have in mind"
              rows={3}
              className="mt-1"
            />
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