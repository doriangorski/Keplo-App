import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Check } from 'lucide-react';

interface Plan {
  id: 'starter' | 'growth' | 'scale';
  name: string;
  price: number;
  products: number;
  images: number;
  features: string[];
  popular?: boolean;
}

const plans: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 397,
    products: 1,
    images: 2,
    features: ['Professional design', 'AI competitor analysis', '1 revision included', 'Email support'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 697,
    products: 3,
    images: 6,
    features: ['Everything in Starter', 'Priority support', 'Faster turnaround', 'Performance tracking'],
    popular: true,
  },
  {
    id: 'scale',
    name: 'Scale',
    price: 1297,
    products: 10,
    images: 20,
    features: ['Everything in Growth', 'Dedicated support', '3-5 day turnaround', 'Phone consultations'],
  },
];

interface Props {
  onSelectPlan: (planId: string) => void;
  loading?: boolean;
}

export default function SubscriptionPlans({ onSelectPlan, loading }: Props) {
  return (
    <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
      {plans.map((plan) => (
        <Card key={plan.id} className={`relative bg-surface-high/50 ${plan.popular ? 'ring-2 ring-keplo-accent' : ''}`}>
          {plan.popular && (
            <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-keplo-accent text-surface-base">
              Most Popular
            </Badge>
          )}
          
          <CardHeader className="text-center">
            <CardTitle className="text-xl text-white">{plan.name}</CardTitle>
            <div className="text-3xl font-bold text-white">
              ${plan.price}
              <span className="text-sm font-normal text-on-surface-variant">/month</span>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            <div className="text-center text-sm text-on-surface">
              <div>{plan.products} product{plan.products > 1 ? 's' : ''}</div>
              <div>{plan.images} images per month</div>
            </div>
            
            <ul className="space-y-2 text-sm">
              {plan.features.map((feature, index) => (
                <li key={index} className="flex items-center text-on-surface">
                  <Check className="w-4 h-4 text-green-400 mr-2 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            
            <Button 
              className={`w-full h-12 font-semibold ${
                !plan.popular ? 'bg-surface-bright hover:bg-surface-high text-white' : ''
              }`}
              onClick={() => onSelectPlan(plan.id)}
              disabled={loading}
              variant={plan.popular ? "accent" : "outline"}
            >
              {loading ? 'Processing...' : 'Get Started'}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}