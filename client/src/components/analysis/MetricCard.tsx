import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
  variant?: 'default' | 'positive' | 'negative' | 'warning';
  onClick?: () => void;
  actionLabel?: string;
  className?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  trend,
  trendValue,
  variant = 'default',
  onClick,
  actionLabel,
  className = ""
}: MetricCardProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'positive':
        return 'border-green-400/30 bg-green-400/10';
      case 'negative':
        return 'border-red-400/30 bg-red-400/10';
      case 'warning':
        return 'border-keplo-accent/30 bg-keplo-accent/10';
      default:
        return 'border-surface-bright/30 bg-gradient-to-br from-black/40 to-gray-900/40';
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      case 'stable':
        return <Minus className="w-4 h-4 text-muted-foreground" />;
      default:
        return null;
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      case 'stable':
        return 'text-muted-foreground';
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <Card className={`${getVariantStyles()} rounded-xl backdrop-blur-sm ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} ${className}`} onClick={onClick}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-on-surface-variant">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-white">
              {value}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            )}
            {trend && trendValue && (
              <div className={`flex items-center gap-1 mt-2 text-sm ${getTrendColor()}`}>
                {getTrendIcon()}
                <span className="font-medium">{trendValue}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {actionLabel && onClick && (
              <Button variant="ghost" size="sm" className="text-xs">
                {actionLabel}
              </Button>
            )}
            <BarChart3 className="w-5 h-5 text-on-surface-variant" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}