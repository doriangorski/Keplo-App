import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface Props {
  onNext: (data: any) => void;
  initialData: any;
  isLoading?: boolean;
}

export default function BusinessProfileStep({ onNext, initialData, isLoading }: Props) {
  const [data, setData] = useState({
    businessName: initialData.businessName || '',
    contactName: initialData.contactName || '',
    primaryMarketplace: initialData.primaryMarketplace || 'US',
    businessType: initialData.businessType || '',
    monthlyRevenue: initialData.monthlyRevenue || '',
    productCategories: initialData.productCategories || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext(data);
  };

  const isValid = data.businessName.trim() && data.contactName.trim();

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-semibold mb-2">Business Profile</h3>
        <p className="text-muted-foreground">Tell us about your Amazon business to help us create better images</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <Label htmlFor="businessName" className="text-sm font-medium">
            Business Name *
          </Label>
          <Input
            id="businessName"
            value={data.businessName}
            onChange={(e) => setData({...data, businessName: e.target.value})}
            placeholder="Your business or brand name"
            className="mt-1"
            required
          />
        </div>
        
        <div>
          <Label htmlFor="contactName" className="text-sm font-medium">
            Contact Name *
          </Label>
          <Input
            id="contactName"
            value={data.contactName}
            onChange={(e) => setData({...data, contactName: e.target.value})}
            placeholder="Your full name"
            className="mt-1"
            required
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <Label className="text-sm font-medium">Primary Marketplace</Label>
          <Select value={data.primaryMarketplace} onValueChange={(value) => setData({...data, primaryMarketplace: value})}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="US">🇺🇸 United States</SelectItem>
              <SelectItem value="UK">🇬🇧 United Kingdom</SelectItem>
              <SelectItem value="CA">🇨🇦 Canada</SelectItem>
              <SelectItem value="DE">🇩🇪 Germany</SelectItem>
              <SelectItem value="FR">🇫🇷 France</SelectItem>
              <SelectItem value="IT">🇮🇹 Italy</SelectItem>
              <SelectItem value="ES">🇪🇸 Spain</SelectItem>
              <SelectItem value="JP">🇯🇵 Japan</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Label className="text-sm font-medium">Monthly Revenue Range</Label>
          <Select value={data.monthlyRevenue} onValueChange={(value) => setData({...data, monthlyRevenue: value})}>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Select range (optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="under-10k">Under $10k</SelectItem>
              <SelectItem value="10k-25k">$10k - $25k</SelectItem>
              <SelectItem value="25k-50k">$25k - $50k</SelectItem>
              <SelectItem value="50k-100k">$50k - $100k</SelectItem>
              <SelectItem value="100k-250k">$100k - $250k</SelectItem>
              <SelectItem value="over-250k">Over $250k</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium">Business Type</Label>
        <Select value={data.businessType} onValueChange={(value) => setData({...data, businessType: value})}>
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Select business type (optional)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="private-label">Private Label</SelectItem>
            <SelectItem value="retail-arbitrage">Retail Arbitrage</SelectItem>
            <SelectItem value="wholesale">Wholesale</SelectItem>
            <SelectItem value="dropshipping">Dropshipping</SelectItem>
            <SelectItem value="agency">Agency/Service Provider</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="productCategories" className="text-sm font-medium">
          Product Categories
        </Label>
        <Textarea
          id="productCategories"
          placeholder="e.g., Home & Kitchen, Electronics, Sports & Outdoors, Beauty & Personal Care"
          value={data.productCategories}
          onChange={(e) => setData({...data, productCategories: e.target.value})}
          rows={3}
          className="mt-1"
        />
        <p className="text-sm text-muted-foreground mt-1">
          List the main categories you sell in to help us understand your market
        </p>
      </div>

      <div className="flex justify-end pt-6 border-t">
        <Button 
          type="submit" 
          disabled={!isValid || isLoading}
          className="px-8"
        >
          {isLoading ? 'Saving...' : 'Continue'}
        </Button>
      </div>
    </form>
  );
}