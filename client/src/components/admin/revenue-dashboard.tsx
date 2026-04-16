import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  DollarSign, 
  TrendingUp, 
  Calendar, 
  Users, 
  CreditCard,
  Target
} from "lucide-react";

interface RevenueDashboardProps {
  analytics: any;
}

export function RevenueDashboard({ analytics }: RevenueDashboardProps) {
  if (!analytics) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <DollarSign className="w-12 h-12 text-on-surface-variant mx-auto mb-4" />
            <h3 className="text-lg font-medium text-on-surface mb-2">Loading Analytics</h3>
            <p className="text-muted-foreground">Revenue data is being loaded...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { revenueData } = analytics;
  
  // Calculate growth percentages (mock data for demo)
  const todayGrowth = 12;
  const weekGrowth = 8;
  const monthGrowth = 23;

  // Calculate month progress
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const dayOfMonth = today.getDate();
  const monthProgress = (dayOfMonth / daysInMonth) * 100;

  return (
    <div className="space-y-6">
      {/* Revenue Overview Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold text-on-surface">
                  ${revenueData.total.toLocaleString()}
                </p>
              </div>
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-green-600" />
              </div>
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">All time</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Today</p>
                <p className="text-2xl font-bold text-on-surface">
                  ${revenueData.today.toLocaleString()}
                </p>
              </div>
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-4 h-4 text-blue-600" />
              </div>
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">+{todayGrowth}% vs yesterday</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">This Week</p>
                <p className="text-2xl font-bold text-on-surface">
                  ${revenueData.thisWeek.toLocaleString()}
                </p>
              </div>
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                <Target className="w-4 h-4 text-purple-600" />
              </div>
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">+{weekGrowth}% vs last week</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">This Month</p>
                <p className="text-2xl font-bold text-on-surface">
                  ${revenueData.thisMonth.toLocaleString()}
                </p>
              </div>
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                <CreditCard className="w-4 h-4 text-orange-600" />
              </div>
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">+{monthGrowth}% vs last month</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Breakdown */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Progress */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-muted-foreground">Month Progress</span>
                  <span className="text-sm text-on-surface">{Math.round(monthProgress)}%</span>
                </div>
                <Progress value={monthProgress} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">
                  Day {dayOfMonth} of {daysInMonth}
                </p>
              </div>

              <div className="pt-4 border-t">
                <h4 className="font-medium text-on-surface mb-3">Revenue Breakdown</h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Token Sales</span>
                    <span className="text-sm font-medium">${revenueData.thisMonth.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Subscription Revenue</span>
                    <span className="text-sm font-medium">$0</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Other</span>
                    <span className="text-sm font-medium">$0</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Key Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-surface-lowest rounded-lg">
                <div>
                  <p className="text-sm font-medium text-on-surface">Average Order Value</p>
                  <p className="text-xs text-muted-foreground">Per token purchase</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-on-surface">$185</p>
                  <Badge variant="outline" className="text-green-600">
                    +15%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-surface-lowest rounded-lg">
                <div>
                  <p className="text-sm font-medium text-on-surface">Conversion Rate</p>
                  <p className="text-xs text-muted-foreground">Visitors to customers</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-on-surface">8.5%</p>
                  <Badge variant="outline" className="text-green-600">
                    +2.1%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-surface-lowest rounded-lg">
                <div>
                  <p className="text-sm font-medium text-on-surface">Customer Lifetime Value</p>
                  <p className="text-xs text-muted-foreground">Estimated value</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-on-surface">$425</p>
                  <Badge variant="outline" className="text-green-600">
                    +8%
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-surface-lowest rounded-lg">
                <div>
                  <p className="text-sm font-medium text-on-surface">Active Users</p>
                  <p className="text-xs text-muted-foreground">Last 30 days</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-on-surface">{analytics.totalUsers}</p>
                  <Badge variant="outline" className="text-blue-600">
                    Total
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Goals */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue Goals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-muted-foreground">Monthly Goal</span>
                <span className="text-sm text-on-surface">$10,000</span>
              </div>
              <Progress value={(revenueData.thisMonth / 10000) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">
                ${revenueData.thisMonth.toLocaleString()} of $10,000
              </p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-muted-foreground">Quarterly Goal</span>
                <span className="text-sm text-on-surface">$25,000</span>
              </div>
              <Progress value={(revenueData.thisMonth / 25000) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">
                ${revenueData.thisMonth.toLocaleString()} of $25,000
              </p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-muted-foreground">Annual Goal</span>
                <span className="text-sm text-on-surface">$100,000</span>
              </div>
              <Progress value={(revenueData.total / 100000) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">
                ${revenueData.total.toLocaleString()} of $100,000
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
