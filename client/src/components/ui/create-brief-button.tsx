import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast, errorToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useWebSocket } from '@/hooks/useWebSocket';
import { FileText, Loader2, AlertCircle, Coins, Search, Timer, Clock, Ban } from 'lucide-react';
import { useLocation } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface CreateBriefButtonProps {
  analysisId: number;
}

export function CreateBriefButton({ analysisId }: CreateBriefButtonProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [creatingStage, setCreatingStage] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showInsufficientTokensModal, setShowInsufficientTokensModal] = useState(false);
  const [showCompetitorModal, setShowCompetitorModal] = useState(false);
  const [isSearchingCompetitors, setIsSearchingCompetitors] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [showCompetitorResults, setShowCompetitorResults] = useState(false);
  const [competitorResults, setCompetitorResults] = useState<any[]>([]);
  const [selectedCompetitors, setSelectedCompetitors] = useState<any[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchTimeLeft, setSearchTimeLeft] = useState(0);
  const [showAddAsinsModal, setShowAddAsinsModal] = useState(false);
  const [manualAsins, setManualAsins] = useState('');
  const [showComingSoonModal, setShowComingSoonModal] = useState(false);
  const [isProcessingAsins, setIsProcessingAsins] = useState(false);
  const [asinSearchTimeLeft, setAsinSearchTimeLeft] = useState(0);
  const [isManualAsinLoading, setIsManualAsinLoading] = useState(false);
  const [isCreatingReport, setIsCreatingReport] = useState(false);
  const [reportTimeLeft, setReportTimeLeft] = useState(0);
  const [showReportLoading, setShowReportLoading] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  // Get user data to check token balance and admin status
  const { data: user } = useQuery({
    queryKey: ['/api/auth/user'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Check if brief creation system is enabled
  const { data: briefSystemStatus } = useQuery({
    queryKey: ['/api/system-status/brief-enabled'],
    staleTime: 30 * 1000, // Check every 30 seconds
  });

  const isTeamMember = (user as any)?.isTeamMember || false;
  const viewingAs = (user as any)?.viewingAs || 'self';
  const teamOwnerTokens = (user as any)?.teamOwnerData?.tokens;
  const usingTeamTokens = isTeamMember && viewingAs === 'team_owner' && teamOwnerTokens !== undefined;
  const userTokens = usingTeamTokens ? teamOwnerTokens : ((user as any)?.tokens || 0);
  const isAdmin = (user as any)?.isAdmin || false;
  const briefSystemEnabled = (briefSystemStatus as any)?.enabled !== false;

  // Use the main WebSocket hook for competitor search messages
  const { subscribe } = useWebSocket();
  
  useEffect(() => {
    const unsubscribe = subscribe('competitor-search', (message: any) => {
      console.log('📨 WebSocket message received via main hook:', message);
      console.log('🔍 Message type:', message.type);
      console.log('🔍 Current analysisId:', analysisId, 'Message analysisId:', message.analysisId || message.data?.analysisId);
      
      // Always log manual ASIN messages for debugging
      if (message.type === 'MANUAL_ASIN_COMPLETED') {
        console.log('🚨 MANUAL_ASIN_COMPLETED MESSAGE DETECTED!');
        console.log('🔍 Full message data:', JSON.stringify(message, null, 2));
        
        // Check if this manual ASIN message is for our analysis
        const messageAnalysisId = message.data?.analysisId || message.analysisId;
        console.log('🔍 Checking analysisId match:', { current: analysisId, message: messageAnalysisId });
        
        if (messageAnalysisId == analysisId) {
          console.log('✅ Manual ASIN message matches our analysis ID!');
          
          // Process manual ASIN results - APPEND to existing list
          if (message.data?.products && Array.isArray(message.data.products)) {
            console.log('📦 Appending manual ASIN results:', message.data.products);
            setCompetitorResults(prev => {
              const existingAsins = new Set(prev.map((p: any) => p.asin));
              const newProducts = message.data.products.filter((p: any) => !existingAsins.has(p.asin));
              console.log('🔄 Appending manual ASIN results:', newProducts.length, 'new products to', prev.length, 'existing');
              return [...prev, ...newProducts];
            });
            if (!searchKeyword) setSearchKeyword('Manual ASIN Lookup');
            
            // Close processing modal and show results
            setIsProcessingAsins(false);
            setIsManualAsinLoading(false);
            setAsinSearchTimeLeft(0);
            setShowAddAsinsModal(false);
            setShowCompetitorResults(true);
            
            console.log('🎉 Manual ASIN results popup should now be visible!');
            
            toast({
              title: "Manual ASIN Lookup Complete",
              description: `Found ${message.data.products.length} product(s) from your ASIN list`,
            });
          } else {
            console.log('⚠️ No products found in manual ASIN message');
            setIsProcessingAsins(false);
            setIsManualAsinLoading(false);
            setAsinSearchTimeLeft(0);
            setShowAddAsinsModal(false);
            
            errorToast({
              title: "Manual ASIN Lookup Complete",
              description: "No products found for the provided ASINs"
            });
          }
        } else {
          console.log('❌ Manual ASIN message not for our analysis');
        }
      }

      if (message.type === 'competitor_search_completed') {
        console.log('🎯 Competitor search completed message detected');
        
        // Check if this is for our analysis (allow both string and number comparison)
        if (message.analysisId == analysisId) {
          console.log('✅ Analysis ID matches, processing results');
          
          // Process the real N8N results
          if (message.results && Array.isArray(message.results)) {
            console.log('📦 Setting competitor results:', message.results);
            console.log('🔍 Current modal states before update:');
            console.log('  - showCompetitorModal:', showCompetitorModal);
            console.log('  - showCompetitorResults:', showCompetitorResults);
            console.log('  - showConfirmModal:', showConfirmModal);
            
            // Append competitor search results to existing list, avoiding duplicates
            setCompetitorResults(prev => {
              const existingAsins = new Set(prev.map((p: any) => p.asin));
              const newProducts = message.results.filter((p: any) => !existingAsins.has(p.asin));
              console.log('🔄 Appending competitor results:', newProducts.length, 'new products to', prev.length, 'existing');
              return [...prev, ...newProducts];
            });
            setIsSearchingCompetitors(false);
            setSearchTimeLeft(0);
            setShowCompetitorResults(true);
            setSearchKeyword(message.keyword || 'competitors');
            
            console.log('✅ Modal state updated - showCompetitorResults should now be TRUE');
            console.log('🎯 Triggering competitor selection popup with', message.results.length, 'results');
            
            toast({
              title: "Competitors Found",
              description: `Found ${message.results.length} competitor products. Select up to 5 for analysis.`,
            });
          } else {
            console.warn('⚠️ No valid results array in message:', message);
          }
        } else {
          console.log('❌ Analysis ID mismatch - ignoring message');
        }
      }

      // Handle manual ASIN lookup completion
      if (message.type === 'MANUAL_ASIN_COMPLETED') {
        console.log('🎯 Manual ASIN completion message detected');
        console.log('🔍 Full manual ASIN message:', JSON.stringify(message, null, 2));
        
        if (message.data?.analysisId == analysisId) {
          console.log('✅ Analysis ID matches, processing manual ASIN results');
          
          if (message.data?.products && Array.isArray(message.data.products)) {
            console.log('📦 Adding manual ASIN products to results:', message.data.products);
            
            // Add new products to the competitor results, avoiding duplicates
            setCompetitorResults(prev => {
              const existingAsins = new Set(prev.map((p: any) => p.asin));
              const newProducts = message.data.products.filter((p: any) => !existingAsins.has(p.asin));
              console.log('🔄 Appending manual ASIN results:', newProducts.length, 'new products to', prev.length, 'existing');
              return [...prev, ...newProducts];
            });
            setIsProcessingAsins(false);
            setAsinSearchTimeLeft(0);
            
            // Show the competitor results modal so user can see the added products
            setShowCompetitorResults(true);
            setSearchKeyword('Manual ASIN Results');
            
            toast({
              title: "Products Added",
              description: `Added ${message.data.products.length} product${message.data.products.length !== 1 ? 's' : ''} from manual ASINs.`,
            });
          } else {
            console.warn('⚠️ No valid products array in manual ASIN message:', message);
            setIsProcessingAsins(false);
            setAsinSearchTimeLeft(0);
            
            errorToast({
              title: "ASIN Lookup Failed",
              description: "No products found for the provided ASINs."
            });
          }
        } else {
          console.log('❌ Analysis ID mismatch for manual ASIN - ignoring message');
        }
      }
    });

    return unsubscribe;
  }, [analysisId, subscribe, showCompetitorModal, showCompetitorResults, showConfirmModal]);

  // Countdown timer for search loading
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (searchTimeLeft > 0) {
      interval = setInterval(() => {
        setSearchTimeLeft((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [searchTimeLeft]);

  // Countdown timer for ASIN processing
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (asinSearchTimeLeft > 0) {
      interval = setInterval(() => {
        setAsinSearchTimeLeft((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [asinSearchTimeLeft]);

  // Countdown timer for Product Development Report processing
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (reportTimeLeft > 0) {
      interval = setInterval(() => {
        setReportTimeLeft((prev) => {
          if (prev <= 1) {
            setIsCreatingReport(false);
            setShowReportLoading(false);
            toast({
              title: "Report Processing Complete",
              description: "Your Product Development Report should be completed. Please check your email or dashboard.",
            });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [reportTimeLeft]);

  // Show button for all users (removed admin-only restriction)

  const handleCreateBrief = async () => {
    console.log('Create brief button clicked', { analysisId, userTokens });
    
    // Allow all users to click the button - show confirmation modal immediately
    console.log('Opening confirmation modal');
    setShowConfirmModal(true);
  };

  const confirmCreateBrief = async () => {
    console.log('Confirming create brief for analysis:', analysisId);

    // Check if user has enough tokens before proceeding with creation
    if (userTokens < 10) {
      console.log('Insufficient tokens, showing purchase modal');
      setShowConfirmModal(false);
      setShowInsufficientTokensModal(true);
      return;
    }

    let stageTimer: ReturnType<typeof setInterval> | null = null;
    try {
      setIsCreating(true);
      setCreatingStage(0);
      setShowConfirmModal(false);
      
      stageTimer = setInterval(() => {
        setCreatingStage(prev => {
          if (prev >= 3) return 3;
          return prev + 1;
        });
      }, 4000);
      
      const response = await fetch(`/api/analyses/${analysisId}/create-brief`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        
        // Handle authentication errors by redirecting to login
        if (response.status === 401) {
          errorToast({
            title: "Session Expired",
            description: "Please log in again to continue."
          });
          setTimeout(() => {
            window.location.href = "/api/login";
          }, 1500);
          return;
        }
        
        throw new Error(`Failed to create design brief: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      console.log('Create brief result:', result);
      
      clearInterval(stageTimer);
      
      toast({
        title: "Content Generated",
        description: "Your design content has been generated successfully. 10 tokens deducted."
      });

      // Force refresh authentication and data with aggressive cache busting
      queryClient.removeQueries({ queryKey: ['/api/auth/user'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/design-briefs'] });
      
      // Additional token refresh with small delay to ensure backend transaction commits
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ['/api/auth/user'] });
      }, 100);

      // Navigate to the new design brief using briefId from response
      const briefId = result.briefId || result.brief?.id;
      console.log('Navigating to brief ID:', briefId);
      
      // Navigate with state to trigger auto-generation on first open
      // Using history.state so it only triggers once (not on refresh or subsequent visits)
      setLocation(`/design-briefs/${briefId}`, { 
        state: { 
          autoGenerate: true, 
          briefId: briefId,
          timestamp: Date.now() 
        } 
      });

    } catch (error) {
      console.error('Error creating design brief:', error);
      errorToast({
        title: "Error",
        description: (error as Error).message || "Failed to create design brief. Please try again."
      });
    } finally {
      if (stageTimer) clearInterval(stageTimer);
      setIsCreating(false);
      setCreatingStage(0);
    }
  };

  const handleGetCompetitors = () => {
    if (isAdmin) {
      setShowCompetitorModal(true);
    } else {
      setShowComingSoonModal(true);
    }
  };

  const submitCompetitorSearch = async () => {
    if (!keyword.trim()) {
      errorToast({
        title: "Keyword Required",
        description: "Please enter a keyword to search for competitors."
      });
      return;
    }

    try {
      setIsSearchingCompetitors(true);
      setShowCompetitorModal(false);
      setSearchKeyword(keyword.trim());
      setCompetitorResults([]); // Clear previous results

      // Make API call to trigger N8N competitor search webhook
      console.log('Making competitor search request with:', { analysisId, keyword: keyword.trim() });
      
      const response = await apiRequest('POST', '/api/competitors/search', {
        analysisId,
        keyword: keyword.trim()
      });

      console.log('Competitor search response:', response);

      // Start 1-minute countdown
      setSearchTimeLeft(60);
      
      toast({
        title: "Competitor Search Started",
        description: `Searching for competitors with keyword: "${keyword.trim()}". Results will appear in ~1 minute.`,
      });

      // The WebSocket listener will handle the completion when N8N sends results

      setKeyword('');
    } catch (error: any) {
      console.error('Competitor search error:', error);
      console.error('Error details:', {
        message: error?.message,
        status: error?.status,
        statusText: error?.statusText,
        response: error?.response,
        stack: error?.stack
      });
      
      setIsSearchingCompetitors(false);
      
      let errorMessage = "Failed to start competitor search. Please try again.";
      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.status === 404) {
        errorMessage = "Competitor search endpoint not found. Please check configuration.";
      } else if (error?.status >= 500) {
        errorMessage = "Server error occurred. Please try again later.";
      }
      
      errorToast({
        title: "Search Failed",
        description: errorMessage
      });
    }
  };

  const toggleCompetitorSelection = (competitor: any) => {
    setSelectedCompetitors(prev => {
      const isSelected = prev.some(c => c.asin === competitor.asin);
      if (isSelected) {
        return prev.filter(c => c.asin !== competitor.asin);
      } else if (prev.length < 5) {
        return [...prev, competitor];
      } else {
        errorToast({
          title: "Selection Limit",
          description: "You can select up to 5 competitors for analysis."
        });
        return prev;
      }
    });
  };

  const handleAddManualAsins = () => {
    const remainingSlots = 5 - selectedCompetitors.length;
    if (remainingSlots <= 0) {
      errorToast({
        title: "Selection Full",
        description: "You already have 5 competitors selected. Remove some to add manual ASINs."
      });
      return;
    }
    setShowAddAsinsModal(true);
  };

  const submitManualAsins = async () => {
    if (!manualAsins.trim()) {
      errorToast({
        title: "No ASINs Entered",
        description: "Please enter at least one ASIN."
      });
      return;
    }

    // Parse ASINs from input (comma or newline separated)
    const asinList = manualAsins
      .split(/[,\n]/)
      .map(asin => asin.trim().toUpperCase())
      .filter(asin => asin.length > 0 && /^B[0-9A-Z]{9}$/.test(asin)) // Basic ASIN validation
      .slice(0, 5 - selectedCompetitors.length); // Limit to remaining slots

    if (asinList.length === 0) {
      errorToast({
        title: "Invalid ASINs",
        description: "Please enter valid Amazon ASINs (format: B08N5WRWNW)."
      });
      return;
    }

    try {
      // Close modal and start processing state
      setShowAddAsinsModal(false);
      setIsProcessingAsins(true);
      setIsManualAsinLoading(true);
      setAsinSearchTimeLeft(90); // 90 seconds for ASIN processing
      
      console.log(`🔄 Sending ${asinList.length} ASINs as SEPARATE individual webhook calls to N8N (FIXED)`);
      
      // Send each ASIN as a separate webhook call since N8N can only parse one ASIN per workflow
      const webhookPromises = asinList.map(async (asin, index) => {
        const webhookId = `manual-asin-${Date.now()}-${Math.random().toString(36).substr(2, 9)}-${index}`;
        
        console.log(`📤 Sending INDIVIDUAL ASIN ${index + 1}/${asinList.length}: ${asin} (webhook: ${webhookId})`);
        
        const response = await fetch('https://keplo.app.n8n.cloud/webhook/02907b45-65ec-490a-b65c-860934ccd501', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            asin: asin, // Single ASIN per call
            analysisId: analysisId,
            webhookId: webhookId,
            callbackUrl: `${window.location.protocol}//${window.location.host}/api/webhook/manual-asin-completed`,
            requestType: 'manual_asin_lookup',
            userId: (user as any)?.id,
            timestamp: new Date().toISOString(),
            marketplace: 'US', // Default to US marketplace
            asinIndex: index + 1,
            totalAsins: asinList.length
          })
        });

        if (!response.ok) {
          throw new Error(`Failed to trigger ASIN lookup for ${asin}: ${response.status}`);
        }
        
        console.log(`✅ ASIN ${asin} webhook sent successfully`);
        return { asin, webhookId, status: 'sent' };
      });

      // Execute all webhook calls
      const results = await Promise.all(webhookPromises);
      
      console.log(`✅ All ${results.length} ASIN webhooks sent successfully`);
      
      toast({
        title: "ASIN Lookup Started",
        description: `Processing ${asinList.length} ASIN${asinList.length > 1 ? 's' : ''} as separate requests. Results will appear in ~90 seconds.`,
      });
      
      // Reset form data
      setManualAsins('');
      
      // WebSocket listener will handle the completion when N8N sends results for each ASIN

    } catch (error) {
      console.error('Error processing manual ASINs:', error);
      setIsProcessingAsins(false);
      setAsinSearchTimeLeft(0);
      setIsManualAsinLoading(false);
      
      errorToast({
        title: "Error",
        description: "Failed to start ASIN lookup. Please try again."
      });
    }
  };

  const submitCompetitorAnalysis = async () => {
    if (selectedCompetitors.length === 0) {
      errorToast({
        title: "No Selection",
        description: "Please select at least one competitor product for analysis."
      });
      return;
    }

    try {
      // Get current analysis data to include in webhook payload
      const analysisResponse = await apiRequest('GET', `/api/analyses/${analysisId}`);
      const analysisData = await analysisResponse.json();

      // Extract ASIN numbers from selected competitors
      const competitorAsins = selectedCompetitors.map(competitor => competitor.asin);

      // Prepare webhook payload for Product Development Report
      const webhookPayload = {
        reportType: "Product Development Report",
        userId: (user as any)?.id,
        userEmail: (user as any)?.email,
        originalAnalysisId: analysisId,
        originalAsin: analysisData.asin,
        marketplace: analysisData.marketplace,
        competitorAsins: competitorAsins,
        searchKeyword: searchKeyword,
        selectedCompetitors: selectedCompetitors,
        timestamp: new Date().toISOString(),
        // Include relevant analysis data for context
        productData: {
          asin: analysisData.asin,
          marketplace: analysisData.marketplace,
          status: analysisData.status,
          demographics: analysisData.demographics,
          reviewAnalysis: analysisData.reviewAnalysis,
          rawReviews: analysisData.rawReviews
        }
      };

      // Send webhook to N8N endpoint
      const webhookResponse = await fetch('https://keplo.app.n8n.cloud/webhook/8d3940da-9d75-4af3-aa4d-7bb6c5b38460', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(webhookPayload)
      });

      if (webhookResponse.ok) {
        // Start the 10-minute loading stage
        setIsCreatingReport(true);
        setReportTimeLeft(600); // 10 minutes = 600 seconds
        setShowReportLoading(true);
        
        toast({
          title: "Product Development Report Started",
          description: `Creating Product Development Report with ${selectedCompetitors.length} competitor ASINs. Processing will complete in ~10 minutes.`,
        });

        // Reset competitor selection states but keep loading active
        setShowCompetitorResults(false);
        setSelectedCompetitors([]);
        setCompetitorResults([]);
        setSearchKeyword('');
      } else {
        throw new Error(`Webhook failed with status: ${webhookResponse.status}`);
      }
    } catch (error: any) {
      console.error('Product Development Report creation error:', error);
      errorToast({
        title: "Report Creation Failed", 
        description: error.message || "Failed to create Product Development Report. Please try again."
      });
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3 w-full">
        <button
          onClick={handleCreateBrief}
          disabled={isCreating}
          style={{
            flex: '1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            height: '3rem',
            padding: '0 1.5rem',
            fontSize: '0.875rem',
            fontWeight: '600',
            backgroundColor: 'var(--keplo-accent)',
            color: '#000000',
            border: '1px solid var(--keplo-accent)',
            borderRadius: '0.375rem',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            transition: 'all 0.2s',
            cursor: isCreating ? 'not-allowed' : 'pointer',
            opacity: isCreating ? 0.5 : 1,
            position: 'relative',
            overflow: 'hidden'
          }}
          onMouseEnter={(e) => {
            if (!isCreating) {
              (e.target as HTMLElement).style.backgroundColor = '#F4BF36';
              (e.target as HTMLElement).style.borderColor = '#F4BF36';
              (e.target as HTMLElement).style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isCreating) {
              (e.target as HTMLElement).style.backgroundColor = 'var(--keplo-accent)';
              (e.target as HTMLElement).style.borderColor = 'var(--keplo-accent)';
              (e.target as HTMLElement).style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)';
            }
          }}
          className="bg-[var(--keplo-accent)] text-black font-semibold">
        {/* Subtle shine animation overlay */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          transform: 'skewX(-12deg) translateX(-150%)',
          background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.1), transparent)',
          transition: 'transform 2s ease-out',
          pointerEvents: 'none',
          zIndex: 1
        }}></div>
        
        {isCreating ? (
          <Loader2 style={{ width: '1rem', height: '1rem', position: 'relative', zIndex: 10 }} className="animate-spin" />
        ) : (
          <FileText style={{ width: '1rem', height: '1rem', position: 'relative', zIndex: 10 }} />
        )}
        <span
          style={{ position: 'relative', zIndex: 10, color: '#000000' }}
          className="text-black">
          {isCreating ? ['Analysing product...', 'Extracting brand DNA...', 'Generating creative directions...', 'Finalising content...'][creatingStage] || 'Generating...' : 'Generate Content Ideas'}
        </span>
        </button>



        {/* Temporarily hidden - Product Development Ideas feature postponed */}
        {false && (
        <button
          onClick={handleGetCompetitors}
          disabled={isSearchingCompetitors}
          style={{
            flex: '1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            height: '3rem',
            padding: '0 1.5rem',
            fontSize: '0.875rem',
            fontWeight: '600',
            backgroundColor: '#3b82f6',
            color: '#FFFFFF',
            border: '1px solid #3b82f6',
            borderRadius: '0.375rem',
            boxShadow: '0 10px 15px -3px rgba(59, 130, 246, 0.1), 0 4px 6px -2px rgba(59, 130, 246, 0.05)',
            transition: 'all 0.2s',
            cursor: isSearchingCompetitors ? 'not-allowed' : 'pointer',
            opacity: isSearchingCompetitors ? 0.5 : 1,
            position: 'relative',
            overflow: 'hidden'
          }}
          onMouseEnter={(e) => {
            if (!isSearchingCompetitors) {
              (e.target as HTMLElement).style.backgroundColor = '#2563eb';
              (e.target as HTMLElement).style.borderColor = '#2563eb';
              (e.target as HTMLElement).style.boxShadow = '0 20px 25px -5px rgba(37, 99, 235, 0.1), 0 10px 10px -5px rgba(37, 99, 235, 0.04)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isSearchingCompetitors) {
              (e.target as HTMLElement).style.backgroundColor = '#3b82f6';
              (e.target as HTMLElement).style.borderColor = '#3b82f6';
              (e.target as HTMLElement).style.boxShadow = '0 10px 15px -3px rgba(59, 130, 246, 0.1), 0 4px 6px -2px rgba(59, 130, 246, 0.05)';
            }
          }}
          className="bg-blue-600 text-white font-semibold"
        >
          {/* Subtle shine animation overlay */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            transform: 'skewX(-12deg) translateX(-150%)',
            background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.1), transparent)',
            transition: 'transform 2s ease-out',
            pointerEvents: 'none',
            zIndex: 1
          }}></div>
          
          {isSearchingCompetitors ? (
            searchTimeLeft > 0 ? (
              <Timer style={{ width: '1rem', height: '1rem', position: 'relative', zIndex: 10 }} />
            ) : (
              <Loader2 style={{ width: '1rem', height: '1rem', position: 'relative', zIndex: 10 }} className="animate-spin" />
            )
          ) : (
            <Search style={{ width: '1rem', height: '1rem', position: 'relative', zIndex: 10 }} />
          )}
          <span style={{ position: 'relative', zIndex: 10, color: '#FFFFFF' }} className="text-white">
            {isSearchingCompetitors ? 
              searchTimeLeft > 0 ? `Searching... ${searchTimeLeft}s` : 'Processing...'
              : 'Product Development Ideas'
            }
          </span>
        </button>
        )}
      </div>
      {/* Token Confirmation Modal */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent className="sm:max-w-md keplo-card border-2 border-keplo-accent/30 shadow-2xl shadow-keplo-accent/20">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 keplo-bg-accent rounded-lg">
                <Coins className="w-5 h-5 text-black" />
              </div>
              <DialogTitle className="text-xl keplo-text-primary">Generate Content</DialogTitle>
            </div>
            <DialogDescription className="text-base leading-relaxed keplo-text-secondary">
              Generating your content will cost 10 tokens from {usingTeamTokens ? "your team owner's" : "your"} account.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <div className="p-4 keplo-card border border-keplo-accent/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium keplo-text-primary">Current Balance:</span>
                <span className="text-lg font-bold keplo-text-accent">{userTokens} tokens</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium keplo-text-primary">Cost:</span>
                <span className="text-sm text-red-400">-10 tokens</span>
              </div>
              <hr className="my-2 border-keplo-accent/30" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium keplo-text-primary">After Creation:</span>
                <span className="text-lg font-bold text-green-400">{userTokens - 10} tokens</span>
              </div>
            </div>
            
            <div className="text-sm keplo-text-secondary">
              <AlertCircle className="w-4 h-4 inline mr-1" />
              This will generate comprehensive design content including creative directions, image guidelines, and A+ content templates.
            </div>
          </div>

          <div className="keplo-btn-group-responsive pt-4">
            <Button
              variant="outline"
              onClick={() => setShowConfirmModal(false)}
              className="keplo-btn-responsive"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmCreateBrief}
              disabled={isCreating}
              variant="accent"
              className="keplo-btn-responsive"
            >
              {isCreating ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Coins className="w-4 h-4 mr-2" />
              )}
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Insufficient Tokens Modal */}
      <Dialog open={showInsufficientTokensModal} onOpenChange={setShowInsufficientTokensModal}>
        <DialogContent className="sm:max-w-md keplo-card border-2 border-red-400/30 shadow-2xl shadow-red-500/20">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <DialogTitle className="text-xl keplo-text-primary">Insufficient Credits</DialogTitle>
            </div>
            <DialogDescription className="text-base leading-relaxed keplo-text-secondary">
              You need 10 credits to generate content ideas, but you only have {userTokens} credits remaining.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <div className="p-4 keplo-card border border-red-400/30 bg-red-50/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium keplo-text-primary">Your Balance:</span>
                <span className="text-lg font-bold text-red-400">{userTokens} credits</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium keplo-text-primary">Required:</span>
                <span className="text-sm keplo-text-secondary">10 credits</span>
              </div>
              <hr className="my-2 border-red-400/30" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium keplo-text-primary">Need:</span>
                <span className="text-lg font-bold text-red-400">{Math.max(0, 10 - userTokens)} more credits</span>
              </div>
            </div>
            
            <div className="text-sm keplo-text-secondary">
              <Coins className="w-4 h-4 inline mr-1" />
              Purchase more credits to continue generating content ideas and design briefs.
            </div>
          </div>

          <div className="keplo-btn-group-responsive pt-4">
            <Button
              variant="outline"
              onClick={() => setShowInsufficientTokensModal(false)}
              className="keplo-btn-responsive"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowInsufficientTokensModal(false);
                window.location.href = 'https://keploscraper.com/buy-tokens';
              }}
              variant="accent"
              className="keplo-btn-responsive"
            >
              <Coins className="w-4 h-4 mr-2" />
              Buy More Credits
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Competitor Search Modal */}
      <Dialog open={showCompetitorModal} onOpenChange={setShowCompetitorModal}>
        <DialogContent className="sm:max-w-md keplo-card border-2 border-blue-400/30 shadow-2xl shadow-blue-500/20">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Search className="w-5 h-5 text-blue-600" />
              </div>
              <DialogTitle className="text-xl keplo-text-primary">Search Competitors</DialogTitle>
            </div>
            <DialogDescription className="text-base leading-relaxed keplo-text-secondary">
              Enter a main keyword to find competitors and analyze their products.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <div className="space-y-2">
              <label htmlFor="keyword" className="text-sm font-medium keplo-text-primary">
                Main Keyword
              </label>
              <Input
                id="keyword"
                type="text"
                placeholder="e.g. vitamin d3, protein powder, wireless earbuds"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submitCompetitorSearch();
                  }
                }}
                className="keplo-input"
                autoFocus
              />
            </div>
            
            <div className="text-sm keplo-text-secondary">
              <AlertCircle className="w-4 h-4 inline mr-1" />
              This will search for competitor products and analyze their listings, reviews, and marketing strategies.
            </div>
          </div>

          <div className="keplo-btn-group-responsive pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowCompetitorModal(false);
                setKeyword('');
              }}
              className="keplo-btn-responsive"
            >
              Cancel
            </Button>
            <Button
              onClick={submitCompetitorSearch}
              disabled={isSearchingCompetitors || !keyword.trim()}
              variant="blue"
              className="keplo-btn-responsive"
            >
              {isSearchingCompetitors ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Search className="w-4 h-4 mr-2" />
              )}
              Search Competitors
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Competitor Results Modal */}
      <Dialog open={showCompetitorResults} onOpenChange={setShowCompetitorResults}>
        <DialogContent className="sm:max-w-4xl keplo-card border-2 border-blue-400/30 shadow-2xl shadow-blue-500/20">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Search className="w-5 h-5 text-blue-600" />
              </div>
              <DialogTitle className="text-xl keplo-text-primary">
                Competitors Found: "{searchKeyword}"
              </DialogTitle>
            </div>
            <DialogDescription className="text-base leading-relaxed keplo-text-secondary">
              Select up to 5 competitor products for competitive analysis. Click on products to select them.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium keplo-text-primary">
                Selected: {selectedCompetitors.length}/5
              </span>
              <span className="text-sm keplo-text-secondary">
                {competitorResults.length} competitors found
              </span>
            </div>

            {isManualAsinLoading ? (
              <div className="flex flex-col items-center justify-center py-12 max-h-96">
                <div className="flex flex-col items-center space-y-4">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <div className="text-center">
                    <h3 className="text-lg font-medium keplo-text-primary mb-2">
                      Processing Manual ASINs
                    </h3>
                    <p className="text-sm keplo-text-secondary mb-4">
                      Looking up product data for your ASINs...
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-xs text-blue-700">
                        This usually takes 10-20 seconds. Results will be added to your competitor list.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
                {competitorResults.map((competitor, index) => {
                const isSelected = selectedCompetitors.some(c => c.asin === competitor.asin);
                return (
                  <div
                    key={`${competitor.asin}-${index}`}
                    onClick={() => toggleCompetitorSelection(competitor)}
                    className={`cursor-pointer p-3 rounded-lg border-2 transition-all ${
                      isSelected 
                        ? 'border-keplo-accent' 
                        : 'border-surface-high hover:border-blue-300 hover:bg-surface-lowest'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        <img
                          src={competitor.image_url}
                          alt={competitor.title}
                          className="w-16 h-16 object-contain rounded"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder-product.png';
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium keplo-text-primary line-clamp-2 mb-1">
                          {competitor.title}
                        </h4>
                        <div className="flex items-center gap-2 text-xs keplo-text-secondary">
                          <span className="font-medium text-green-600">
                            {competitor.price}
                          </span>
                          <span className="flex items-center gap-1">
                            ⭐ {competitor.rating}
                          </span>
                          <span>
                            {competitor.number_of_ratings}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="mt-2">
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                              ✓ Selected
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
                })}
              </div>
            )}
          </div>

          <div className="keplo-btn-group-responsive pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowCompetitorResults(false);
                setSelectedCompetitors([]);
                setCompetitorResults([]);
              }}
              className="keplo-btn-responsive"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddManualAsins}
              disabled={selectedCompetitors.length >= 5}
              variant="destructive"
              className="keplo-btn-responsive"
            >
              ADD ASINS ({5 - selectedCompetitors.length} slots left)
            </Button>
            <Button
              onClick={submitCompetitorAnalysis}
              disabled={selectedCompetitors.length === 0}
              variant="blue"
              className="keplo-btn-responsive"
            >
              <FileText className="w-4 h-4 mr-2" />
              Create Product Development Report ({selectedCompetitors.length})
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Manual ASIN Input Modal */}
      <Dialog open={showAddAsinsModal} onOpenChange={setShowAddAsinsModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Manual ASINs</DialogTitle>
            <DialogDescription>
              Enter Amazon product ASINs manually (up to {5 - selectedCompetitors.length} more products).
              Separate multiple ASINs with commas or new lines.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium keplo-text-primary mb-2 block">
                Product ASINs
              </label>
              <textarea
                value={manualAsins}
                onChange={(e) => setManualAsins(e.target.value)}
                placeholder="B08N5WRWNW, B07FZ8S74R
B09XTYZ123"
                className="w-full h-24 px-3 py-2 border border-surface-bright rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Enter one ASIN per line or separate with commas
              </p>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddAsinsModal(false);
                setManualAsins('');
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={submitManualAsins}
              disabled={!manualAsins.trim()}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              Add ASINs
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Coming Soon Modal */}
      <Dialog open={showComingSoonModal} onOpenChange={setShowComingSoonModal}>
        <DialogContent className="sm:max-w-md keplo-card border-2 border-blue-400/30 shadow-2xl shadow-blue-500/20">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <DialogTitle className="text-xl keplo-text-primary">Coming Soon</DialogTitle>
            </div>
            <DialogDescription className="text-base leading-relaxed keplo-text-secondary">
              Product Development Ideas is currently in development and will be available soon.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <div className="p-4 keplo-card border border-blue-400/30">
              <h4 className="text-sm font-medium keplo-text-primary mb-2">What's Coming:</h4>
              <ul className="text-sm keplo-text-secondary space-y-1">
                <li>• Advanced competitor research</li>
                <li>• Product development insights</li>
                <li>• Market analysis tools</li>
                <li>• Strategic recommendations</li>
              </ul>
            </div>
          </div>

          <div className="keplo-btn-group-responsive pt-4">
            <Button
              onClick={() => setShowComingSoonModal(false)}
              variant="accent"
              className="keplo-btn-responsive w-full"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Product Development Report Loading Modal */}
      <Dialog open={showReportLoading} onOpenChange={setShowReportLoading}>
        <DialogContent className="sm:max-w-md keplo-card border-2 border-blue-400/30 shadow-2xl shadow-blue-500/20">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <DialogTitle className="text-xl keplo-text-primary">Creating Product Development Report</DialogTitle>
            </div>
            <DialogDescription className="text-base leading-relaxed keplo-text-secondary">
              Processing comprehensive competitive analysis with AI-powered insights.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <div className="flex flex-col items-center justify-center py-8">
              <div className="flex flex-col items-center space-y-4">
                <div className="relative">
                  <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 bg-blue-50 rounded-full"></div>
                  </div>
                </div>
                
                <div className="text-center">
                  <h3 className="text-lg font-medium keplo-text-primary mb-2">
                    Processing Analysis
                  </h3>
                  <p className="text-sm keplo-text-secondary mb-4">
                    Analyzing competitor data and generating insights...
                  </p>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <Timer className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">
                        Time Remaining: {Math.floor(reportTimeLeft / 60)}:{(reportTimeLeft % 60).toString().padStart(2, '0')}
                      </span>
                    </div>
                    <p className="text-xs text-blue-600">
                      Your report will be ready in approximately 10 minutes. You'll receive a notification when complete.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="keplo-btn-group-responsive pt-4">
            <Button
              onClick={() => {
                setShowReportLoading(false);
                setLocation('/analyses');
              }}
              variant="blue"
              className="keplo-btn-responsive w-full"
            >
              Continue to Dashboard
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}