import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ComprehensiveAnalysisDashboard } from "@/components/analysis/comprehensive-analysis-dashboard";
import { Navigation } from "@/components/layout/navigation";
import { useState } from "react";
import { 
  ArrowLeft, 
  AlertCircle,
  Package,
  User,
  Settings
} from "lucide-react";

export default function AdminAnalysis() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data: analysis, isLoading } = useQuery({
    queryKey: [`/api/admin/analyses/${id}`],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-surface-high rounded w-1/3" />
            <div className="grid md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-surface-high rounded" />
              ))}
            </div>
            <div className="h-96 bg-surface-high rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="keplo-card p-8 text-center">
            <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Analysis Not Found</h1>
            <p className="text-on-surface-variant mb-6">
              The analysis you're looking for doesn't exist or you don't have permission to view it.
            </p>
            <Link href="/admin">
              <Button variant="accent">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Admin Panel
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Admin Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Link href="/admin">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Admin Panel
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-keplo-accent" />
                <span className="text-sm font-medium text-keplo-accent">ADMIN VIEW</span>
              </div>
            </div>
          </div>

          {/* Analysis & User Info */}
          <div className="keplo-card p-6 mb-6">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-keplo-accent/20 rounded-lg flex items-center justify-center">
                  <Package className="w-6 h-6 text-keplo-accent" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">
                    Analysis #{analysis.id}
                  </h1>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-on-surface">{analysis.asin}</span>
                    <Badge variant="outline" className="text-xs">
                      {analysis.marketplace || 'US'}
                    </Badge>
                    <Badge 
                      variant={analysis.status === 'completed' ? 'default' : 'secondary'}
                      className={analysis.status === 'completed' ? 'bg-green-600' : ''}
                    >
                      {analysis.status}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* User Info */}
              {analysis.user && (
                <div className="md:ml-auto">
                  <div className="flex items-center gap-3 keplo-card p-3">
                    <User className="w-4 h-4 text-keplo-accent" />
                    <div>
                      <div className="text-sm font-medium text-white">
                        {analysis.user.firstName && analysis.user.lastName 
                          ? `${analysis.user.firstName} ${analysis.user.lastName}`
                          : analysis.user.email
                        }
                      </div>
                      <div className="text-xs text-on-surface-variant">
                        {analysis.user.email}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Analysis Content */}
        {analysis.status === 'completed' ? (
          <ComprehensiveAnalysisDashboard 
            analysis={analysis}
            isAdminView={true}
          />
        ) : (
          <div className="keplo-card p-8 text-center">
            <AlertCircle className="w-16 h-16 text-keplo-accent mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Analysis Not Completed</h2>
            <p className="text-on-surface-variant mb-4">
              This analysis is in "{analysis.status}" status and cannot be viewed yet.
            </p>
            {analysis.errorMessage && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mt-4">
                <p className="text-red-400 text-sm">{analysis.errorMessage}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}