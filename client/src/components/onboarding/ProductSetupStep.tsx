import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Plus, Trash2 } from 'lucide-react';

interface Props {
  onNext: (data: any) => void;
  initialData: any;
  isLoading?: boolean;
}

interface Product {
  productName: string;
  asin: string;
  marketplace: string;
  category: string;
  sellingPoints: string[];
  targetAudience: string;
  competitors: string[];
}

export default function ProductSetupStep({ onNext, initialData, isLoading }: Props) {
  const [products, setProducts] = useState<Product[]>(
    initialData.products || [{
      productName: '',
      asin: '',
      marketplace: 'US',
      category: '',
      sellingPoints: [''],
      targetAudience: '',
      competitors: [''],
    }]
  );

  const addProduct = () => {
    setProducts([...products, {
      productName: '',
      asin: '',
      marketplace: 'US',
      category: '',
      sellingPoints: [''],
      targetAudience: '',
      competitors: [''],
    }]);
  };

  const removeProduct = (index: number) => {
    if (products.length > 1) {
      setProducts(products.filter((_, i) => i !== index));
    }
  };

  const updateProduct = (index: number, field: keyof Product, value: any) => {
    const updated = [...products];
    updated[index] = { ...updated[index], [field]: value };
    setProducts(updated);
  };

  const addArrayItem = (productIndex: number, field: 'sellingPoints' | 'competitors') => {
    const updated = [...products];
    updated[productIndex][field].push('');
    setProducts(updated);
  };

  const updateArrayItem = (productIndex: number, field: 'sellingPoints' | 'competitors', itemIndex: number, value: string) => {
    const updated = [...products];
    updated[productIndex][field][itemIndex] = value;
    setProducts(updated);
  };

  const removeArrayItem = (productIndex: number, field: 'sellingPoints' | 'competitors', itemIndex: number) => {
    const updated = [...products];
    if (updated[productIndex][field].length > 1) {
      updated[productIndex][field].splice(itemIndex, 1);
      setProducts(updated);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext({ products });
  };

  const isValid = products.some(p => p.productName.trim() && p.asin.trim());

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-semibold mb-2">Product Setup</h3>
        <p className="text-muted-foreground">Add the products you'd like professional main images for</p>
      </div>

      {products.map((product, productIndex) => (
        <Card key={productIndex}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-lg">
              Product {productIndex + 1}
            </CardTitle>
            {products.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeProduct(productIndex)}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Product Name *</Label>
                <Input
                  value={product.productName}
                  onChange={(e) => updateProduct(productIndex, 'productName', e.target.value)}
                  placeholder="Full product name"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">ASIN *</Label>
                <Input
                  value={product.asin}
                  onChange={(e) => updateProduct(productIndex, 'asin', e.target.value)}
                  placeholder="Amazon ASIN"
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Marketplace</Label>
                <Select 
                  value={product.marketplace} 
                  onValueChange={(value) => updateProduct(productIndex, 'marketplace', value)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="US">🇺🇸 United States</SelectItem>
                    <SelectItem value="UK">🇬🇧 United Kingdom</SelectItem>
                    <SelectItem value="CA">🇨🇦 Canada</SelectItem>
                    <SelectItem value="DE">🇩🇪 Germany</SelectItem>
                    <SelectItem value="FR">🇫🇷 France</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Category</Label>
                <Input
                  value={product.category}
                  onChange={(e) => updateProduct(productIndex, 'category', e.target.value)}
                  placeholder="e.g., Home & Kitchen"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Key Selling Points</Label>
              <div className="space-y-2 mt-1">
                {product.sellingPoints.map((point, pointIndex) => (
                  <div key={pointIndex} className="flex gap-2">
                    <Input
                      value={point}
                      onChange={(e) => updateArrayItem(productIndex, 'sellingPoints', pointIndex, e.target.value)}
                      placeholder="e.g., Durable stainless steel construction"
                    />
                    {product.sellingPoints.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeArrayItem(productIndex, 'sellingPoints', pointIndex)}
                        className="text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addArrayItem(productIndex, 'sellingPoints')}
                  className="w-full"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Selling Point
                </Button>
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Target Audience</Label>
              <Textarea
                value={product.targetAudience}
                onChange={(e) => updateProduct(productIndex, 'targetAudience', e.target.value)}
                placeholder="Describe your ideal customer for this product"
                rows={2}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-sm font-medium">Main Competitors</Label>
              <div className="space-y-2 mt-1">
                {product.competitors.map((competitor, compIndex) => (
                  <div key={compIndex} className="flex gap-2">
                    <Input
                      value={competitor}
                      onChange={(e) => updateArrayItem(productIndex, 'competitors', compIndex, e.target.value)}
                      placeholder="Competitor brand or product name"
                    />
                    {product.competitors.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeArrayItem(productIndex, 'competitors', compIndex)}
                        className="text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addArrayItem(productIndex, 'competitors')}
                  className="w-full"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Competitor
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={addProduct}
        className="w-full"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add Another Product
      </Button>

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