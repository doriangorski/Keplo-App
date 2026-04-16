import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle2, XCircle, Info } from "lucide-react";
import { initializeSessionWithToken, initializeSessionFromURLToken } from "@/lib/sessionInit";
import { useAuth } from "@/hooks/useAuth";

export function SessionInit() {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    user?: any;
  } | null>(null);
  
  const { user, isAuthenticated } = useAuth();
  
  const handleInitialize = async () => {
    if (!token.trim()) {
      setResult({
        success: false,
        message: "Please enter a Bearer token"
      });
      return;
    }
    
    setLoading(true);
    setResult(null);
    
    try {
      const response = await initializeSessionWithToken(token);
      setResult(response);
      
      if (response.success) {
        // Refresh the page after successful initialization
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    } catch (error) {
      setResult({
        success: false,
        message: error instanceof Error ? error.message : "Failed to initialize session"
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleCheckURLToken = async () => {
    setLoading(true);
    setResult(null);
    
    try {
      const response = await initializeSessionFromURLToken();
      if (response) {
        setResult(response);
        if (response.success) {
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        }
      } else {
        setResult({
          success: false,
          message: "No token found in URL parameters"
        });
      }
    } catch (error) {
      setResult({
        success: false,
        message: error instanceof Error ? error.message : "Failed to check URL token"
      });
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="container mx-auto max-w-2xl py-8 px-4">
      <Card>
        <CardHeader>
          <CardTitle>Session Initialization for API Users</CardTitle>
          <CardDescription>
            This tool allows Zapier/N8N users authenticated with Bearer tokens to create browser sessions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Authentication Status */}
          <Alert className={isAuthenticated ? "border-green-500" : "border-keplo-accent"}>
            <Info className="h-4 w-4" />
            <AlertTitle>Current Status</AlertTitle>
            <AlertDescription>
              {isAuthenticated ? (
                <div>
                  <p>✅ You are authenticated as: <strong>{user?.email}</strong></p>
                  <p className="text-sm text-muted-foreground mt-1">
                    User ID: {user?.id} | Tokens: {user?.tokens}
                  </p>
                </div>
              ) : (
                <p>⚠️ No active session detected. Use your Bearer token to create a session.</p>
              )}
            </AlertDescription>
          </Alert>
          
          {/* Token Input */}
          <div className="space-y-2">
            <Label htmlFor="token">Bearer Token</Label>
            <Input
              id="token"
              type="password"
              placeholder="Enter your Bearer token..."
              value={token}
              onChange={(e) => setToken(e.target.value)}
              disabled={loading || isAuthenticated}
            />
            <p className="text-sm text-muted-foreground">
              Your Bearer token can be found in your Zapier/N8N integration settings
            </p>
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button 
              onClick={handleInitialize} 
              disabled={loading || isAuthenticated || !token.trim()}
              className="flex-1"
            >
              {loading ? "Initializing..." : "Initialize Session"}
            </Button>
            <Button 
              onClick={handleCheckURLToken} 
              disabled={loading || isAuthenticated}
              variant="outline"
              className="flex-1"
            >
              Check URL Token
            </Button>
          </div>
          
          {/* Result Display */}
          {result && (
            <Alert className={result.success ? "border-green-500" : "border-red-500"}>
              {result.success ? (
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
              <AlertTitle>{result.success ? "Success" : "Error"}</AlertTitle>
              <AlertDescription>
                <p>{result.message}</p>
                {result.user && (
                  <div className="mt-2 p-2 bg-muted rounded text-sm">
                    <p><strong>User:</strong> {result.user.email}</p>
                    <p><strong>ID:</strong> {result.user.id}</p>
                    <p><strong>Tokens:</strong> {result.user.tokens}</p>
                    {result.success && (
                      <p className="mt-2 text-green-600">
                        ✅ Refreshing page in 2 seconds...
                      </p>
                    )}
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}
          
          {/* Instructions */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-sm mb-2">How to use:</h3>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Get your Bearer token from your Zapier/N8N integration settings</li>
              <li>Enter the token in the field above</li>
              <li>Click "Initialize Session" to create a browser session</li>
              <li>Once successful, you can access all web features</li>
            </ol>
            
            <h3 className="font-semibold text-sm mt-4 mb-2">URL Parameters:</h3>
            <p className="text-sm text-muted-foreground">
              You can also pass the token as a URL parameter:
            </p>
            <code className="block mt-1 p-2 bg-muted rounded text-xs">
              {window.location.origin}/session-init?token=YOUR_BEARER_TOKEN
            </code>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}