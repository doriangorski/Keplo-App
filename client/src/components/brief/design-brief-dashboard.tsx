import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ShareButton } from '@/components/ui/share-button';
import { 
  Upload, 
  Wand2, 
  MessageSquare, 
  Plus, 
  Trash2, 
  Image as ImageIcon,
  FileText,
  Sparkles,
  Eye,
  Copy,
  Share2,
  ChevronDown,
  ChevronRight,
  Lightbulb
} from 'lucide-react';
import { SummarySection, SummaryData } from '@/components/analysis/SummarySection';
import { apiRequest } from '@/lib/queryClient';

interface BriefElement {
  id: number;
  elementType: string;
  elementIndex: number;
  title: string;
  description: string;
  uploadedImageUrl?: string;
  aiImageDirection: string;
  textOverlay?: string;
}

interface ElementFeedback {
  id: number;
  elementId: number;
  feedbackText: string;
  status: 'pending' | 'processing' | 'completed';
  createdAt: string;
}

type BriefFeedback = ElementFeedback;

interface DesignBrief {
  id: number;
  title: string;
  summary: string;
  productTitle: string;
  productImageUrl?: string;
  asin: string;
  shareId?: string;
  isShared: boolean;
}

interface DesignBriefDashboardProps {
  briefId: number;
  isSharedView?: boolean;
}

export function DesignBriefDashboard({ briefId, isSharedView = false }: DesignBriefDashboardProps) {
  const [brief, setBrief] = useState<DesignBrief | null>(null);
  const [elements, setElements] = useState<BriefElement[]>([]);
  const [loading, setLoading] = useState(true);
  const [regeneratingElements, setRegeneratingElements] = useState<Set<number>>(new Set());
  const [revisingElements, setRevisingElements] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<ElementFeedback[]>([]);
  const [newFeedback, setNewFeedback] = useState('');
  const [selectedElementId, setSelectedElementId] = useState<number | null>(null);
  const [analysisSummary, setAnalysisSummary] = useState<SummaryData | null>(null);
  const [insightsExpanded, setInsightsExpanded] = useState(false);
  const { toast } = useToast();

  // Fetch feedback data
  useEffect(() => {
    if (brief && !isSharedView) {
      fetchFeedback();
    }
  }, [brief, isSharedView]);

  const fetchFeedback = async () => {
    try {
      const response = await fetch(`/api/design-briefs/${briefId}/feedback`, {
        credentials: 'include'
      });
      if (response.ok) {
        const feedbackData = await response.json();
        setFeedback(feedbackData);
      }
    } catch (error) {
      console.error('Failed to fetch feedback:', error);
    }
  };

  useEffect(() => {
    fetchBriefData();
  }, [briefId]);

  const fetchBriefData = async () => {
    try {
      const endpoint = isSharedView 
        ? `/api/shared-brief/${briefId}` 
        : `/api/design-briefs/${briefId}`;
      
      console.log(`Fetching brief data from: ${endpoint}`);
      const response = await fetch(endpoint, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to fetch brief data');
      }

      const data = await response.json();
      setBrief(data.brief);
      setElements(data.elements || []);
      setAnalysisSummary(data.analysisSummary ?? null);
    } catch (error) {
      console.error('Error fetching brief:', error);
      toast({
        title: "Error",
        description: "Failed to load design brief",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const updateElement = async (elementId: number, updates: Partial<BriefElement>) => {
    try {
      const response = await fetch(`/api/brief-elements/${elementId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to update element');

      setElements(prev => prev.map(el => 
        el.id === elementId ? { ...el, ...updates } : el
      ));

      toast({
        title: "Updated",
        description: "Element updated successfully"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update element",
        variant: "destructive"
      });
    }
  };

  const regenerateImageDirection = async (elementId: number) => {
    try {
      const response = await fetch(`/api/brief-elements/${elementId}/regenerate-direction`, {
        method: 'POST',
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to regenerate direction');

      const updatedElement = await response.json();
      setElements(prev => prev.map(el => 
        el.id === elementId ? updatedElement : el
      ));

      toast({
        title: "Regenerated",
        description: "AI image direction has been updated"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to regenerate image direction",
        variant: "destructive"
      });
    }
  };

  const addFeedback = async () => {
    if (!newFeedback.trim()) return;

    try {
      const response = await fetch(`/api/design-briefs/${briefId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feedbackText: newFeedback,
          elementId: selectedElementId
        }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to add feedback');

      const newFeedbackItem = await response.json();
      setFeedback(prev => [newFeedbackItem, ...prev]);
      setNewFeedback('');
      setSelectedElementId(null);

      toast({
        title: "Feedback Added",
        description: "Your feedback has been saved"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add feedback",
        variant: "destructive"
      });
    }
  };

  const deleteFeedback = async (feedbackId: number) => {
    try {
      const response = await fetch(`/api/brief-feedback/${feedbackId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to delete feedback');

      setFeedback(prev => prev.filter(f => f.id !== feedbackId));

      toast({
        title: "Deleted",
        description: "Feedback has been removed"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete feedback",
        variant: "destructive"
      });
    }
  };

  const getElementsByType = (type: string) => {
    return elements.filter(el => el.elementType === type).sort((a, b) => a.elementIndex - b.elementIndex);
  };

  const copyBriefId = () => {
    navigator.clipboard.writeText(`Brief #${briefId}`);
    toast({
      title: "Copied",
      description: "Brief ID copied to clipboard"
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!brief) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Design brief not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-bold text-on-surface">{brief.title}</h1>
              <Badge 
                variant="secondary" 
                className="cursor-pointer hover:bg-surface-high"
                onClick={copyBriefId}
              >
                <Copy className="w-3 h-3 mr-1" />
                Brief #{briefId}
              </Badge>
            </div>
            <p className="text-muted-foreground">ASIN: {brief.asin}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {!isSharedView && (
            <Button variant="outline" size="sm">
              <Share2 className="w-4 h-4 mr-2" />
              Share Brief
            </Button>
          )}
          {isSharedView && (
            <Badge variant="outline" className="text-blue-600 border-blue-200">
              <Eye className="w-3 h-3 mr-1" />
              Shared View
            </Badge>
          )}
        </div>
      </div>

      {analysisSummary && (
        <Card>
          <CardHeader 
            className="cursor-pointer select-none" 
            onClick={() => setInsightsExpanded(!insightsExpanded)}
          >
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Lightbulb className="w-5 h-5 text-[var(--keplo-accent)]" />
                <span>Research Insights</span>
              </div>
              {insightsExpanded ? (
                <ChevronDown className="w-5 h-5 text-on-surface-variant" />
              ) : (
                <ChevronRight className="w-5 h-5 text-on-surface-variant" />
              )}
            </CardTitle>
          </CardHeader>
          {insightsExpanded && (
            <CardContent>
              <SummarySection data={analysisSummary} />
            </CardContent>
          )}
        </Card>
      )}

      {/* Product Info & Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            <span>AI Analysis Summary</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-4">
            {brief.productImageUrl && (
              <img 
                src={brief.productImageUrl} 
                alt={brief.productTitle}
                className="w-20 h-20 object-cover rounded-lg border"
              />
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-2">{brief.productTitle}</h3>
              <div className="text-on-surface-variant whitespace-pre-line">{brief.summary}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hero Image */}
      {getElementsByType('hero').map(element => (
        <ElementCard
          key={element.id}
          element={element}
          onUpdate={updateElement}
          onRegenerateDirection={regenerateImageDirection}
          isSharedView={isSharedView}
          feedback={feedback.filter(f => f.elementId === element.id)}
          onDeleteFeedback={deleteFeedback}
        />
      ))}

      {/* Listing Images */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <ImageIcon className="w-5 h-5 text-blue-600" />
            <span>Listing Images (6)</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {getElementsByType('listing_image').map(element => (
              <ElementCard
                key={element.id}
                element={element}
                onUpdate={updateElement}
                onRegenerateDirection={regenerateImageDirection}
                isSharedView={isSharedView}
                feedback={feedback.filter(f => f.elementId === element.id)}
                onDeleteFeedback={deleteFeedback}
                compact
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* A+ Content Modules */}
      {getElementsByType('aplus_module').length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-green-600" />
              <span>A+ Content Modules ({getElementsByType('aplus_module').length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {getElementsByType('aplus_module').map(element => (
                <ElementCard
                  key={element.id}
                  element={element}
                  onUpdate={updateElement}
                  onRegenerateDirection={regenerateImageDirection}
                  isSharedView={isSharedView}
                  feedback={feedback.filter(f => f.elementId === element.id)}
                  onDeleteFeedback={deleteFeedback}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feedback Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-orange-600" />
            <span>Feedback & Iterations</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add Feedback */}
          <div className="border rounded-lg p-4 bg-surface-lowest">
            <Textarea
              placeholder="Add feedback or revision notes..."
              value={newFeedback}
              onChange={(e) => setNewFeedback(e.target.value)}
              className="mb-3"
            />
            <div className="flex items-center justify-between">
              <select
                value={selectedElementId || ''}
                onChange={(e) => setSelectedElementId(e.target.value ? parseInt(e.target.value) : null)}
                className="px-3 py-1 border rounded text-sm"
              >
                <option value="">General feedback</option>
                {elements.map(el => (
                  <option key={el.id} value={el.id}>
                    {el.title}
                  </option>
                ))}
              </select>
              <Button onClick={addFeedback} size="sm">
                <Plus className="w-4 h-4 mr-1" />
                Add Feedback
              </Button>
            </div>
          </div>

          {/* Feedback List */}
          <div className="space-y-3">
            {feedback.map(item => (
              <div key={item.id} className="border rounded-lg p-3 bg-surface-low">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-on-surface">{item.feedbackText}</p>
                    <div className="flex items-center space-x-2 mt-2 text-sm text-muted-foreground">
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      {item.elementId && (
                        <Badge variant="outline" className="text-xs">
                          {elements.find(el => el.id === item.elementId)?.title || 'Element'}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {!isSharedView && (
                    <Button
                      onClick={() => deleteFeedback(item.id)}
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface ElementCardProps {
  element: BriefElement;
  onUpdate: (id: number, updates: Partial<BriefElement>) => void;
  onRegenerateDirection: (id: number) => void;
  isSharedView: boolean;
  feedback: ElementFeedback[];
  onDeleteFeedback: (id: number) => void;
  compact?: boolean;
}

function ElementCard({ 
  element, 
  onUpdate, 
  onRegenerateDirection, 
  isSharedView, 
  feedback,
  onDeleteFeedback,
  compact = false 
}: ElementCardProps) {
  const [textOverlay, setTextOverlay] = useState(element.textOverlay || '');

  const handleTextOverlayChange = (value: string) => {
    setTextOverlay(value);
    onUpdate(element.id, { textOverlay: value });
  };

  return (
    <Card className={compact ? '' : 'mb-6'}>
      <CardHeader className={compact ? 'pb-3' : ''}>
        <CardTitle className="flex items-center justify-between">
          <span>{element.title}</span>
          <Badge variant="outline" className="text-xs">
            {element.elementType.replace('_', ' ').toUpperCase()}
          </Badge>
        </CardTitle>
        {element.description && (
          <p className="text-sm text-muted-foreground">{element.description}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Image Upload */}
        <div className="border-2 border-dashed border-surface-bright rounded-lg p-4 text-center">
          {element.uploadedImageUrl ? (
            <div className="space-y-2">
              <img 
                src={element.uploadedImageUrl} 
                alt={element.title}
                className="max-w-full h-32 object-cover mx-auto rounded"
              />
              {!isSharedView && (
                <Button variant="outline" size="sm">
                  <Upload className="w-4 h-4 mr-1" />
                  Replace Image
                </Button>
              )}
            </div>
          ) : (
            <div className="py-4">
              <Upload className="w-8 h-8 mx-auto text-on-surface-variant mb-2" />
              <p className="text-muted-foreground text-sm">
                {isSharedView ? 'No image uploaded' : 'Upload reference image'}
              </p>
              {!isSharedView && (
                <Button variant="outline" size="sm" className="mt-2">
                  <Upload className="w-4 h-4 mr-1" />
                  Upload Image
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Comprehensive Creative Direction */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start justify-between mb-3">
            <h4 className="font-medium text-on-surface flex items-center">
              <Wand2 className="w-4 h-4 mr-2 text-blue-600" />
              Creative Direction
            </h4>
            {!isSharedView && (
              <Button
                onClick={() => onRegenerateDirection(element.id)}
                variant="outline"
                size="sm"
                className="bg-surface-low border-blue-300 text-blue-700 hover:bg-blue-50 hover:border-blue-400"
              >
                <Sparkles className="w-4 h-4 mr-1" />
                Regenerate
              </Button>
            )}
          </div>
          
          {/* Combined Direction Content */}
          <div className="space-y-3">
            <div className="bg-surface-low/70 rounded-md p-3 border border-blue-100">
              <h5 className="text-sm font-medium text-blue-900 mb-2 flex items-center">
                <ImageIcon className="w-3 h-3 mr-1" />
                Visual Direction
              </h5>
              <p className="text-on-surface text-sm leading-relaxed whitespace-pre-line">
                {element.aiImageDirection}
              </p>
            </div>
            
            {(element.textOverlay || !isSharedView) && (
              <div className="bg-surface-low/70 rounded-md p-3 border border-purple-100">
                <h5 className="text-sm font-medium text-purple-900 mb-2 flex items-center">
                  <FileText className="w-3 h-3 mr-1" />
                  Text Elements
                </h5>
                {isSharedView ? (
                  <p className="text-on-surface text-sm">
                    {element.textOverlay || 'No text overlay specified'}
                  </p>
                ) : (
                  <Input
                    placeholder="Add text overlay, headlines, or copy suggestions..."
                    value={textOverlay}
                    onChange={(e) => handleTextOverlayChange(e.target.value)}
                    className="bg-surface-low border-purple-200 focus:border-purple-400"
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Element Feedback */}
        {feedback.length > 0 && (
          <div className="border-t pt-3">
            <h5 className="text-sm font-medium text-on-surface-variant mb-2">
              Element Feedback ({feedback.length})
            </h5>
            <div className="space-y-2">
              {feedback.map(item => (
                <div key={item.id} className="bg-keplo-accent border border-keplo-accent rounded p-2 text-sm">
                  <div className="flex items-start justify-between">
                    <p className="text-surface-base">{item.feedbackText}</p>
                    {!isSharedView && (
                      <Button
                        onClick={() => onDeleteFeedback(item.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600 ml-2"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                  <p className="text-keplo-accent text-xs mt-1">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}