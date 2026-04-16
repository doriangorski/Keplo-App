import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Upload, LogOut, User, Briefcase } from 'lucide-react';
import { useToast, errorToast } from '../hooks/use-toast';

export default function DesignerPortal() {
  const [token, setToken] = useState(localStorage.getItem('designerToken'));
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [uploadForm, setUploadForm] = useState({ 
    projectId: '', 
    files: [] as File[], 
    isRevision: false, 
    revisionNotes: '' 
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const response = await fetch('/api/designers/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Login failed');
      }
      return response.json();
    },
    onSuccess: (data) => {
      localStorage.setItem('designerToken', data.token);
      setToken(data.token);
      toast({
        title: "Login Successful",
        description: `Welcome back, ${data.designer.name}!`,
      });
    },
    onError: (error: any) => {
      errorToast({
        title: "Login Failed",
        description: error.message,
      });
    },
  });

  const { data: profile } = useQuery({
    queryKey: ['designer-profile'],
    queryFn: async () => {
      const response = await fetch('/api/designers/profile', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
    enabled: !!token,
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: { projectId: string; files: File[]; isRevision: boolean; revisionNotes: string }) => {
      const formData = new FormData();
      data.files.forEach(file => formData.append('files', file));
      formData.append('isRevision', data.isRevision.toString());
      if (data.revisionNotes) formData.append('revisionNotes', data.revisionNotes);

      const response = await fetch(`/api/designers/projects/${data.projectId}/deliverables`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Upload Successful",
        description: "Deliverables have been uploaded successfully.",
      });
      setUploadForm({ projectId: '', files: [], isRevision: false, revisionNotes: '' });
    },
    onError: (error: any) => {
      errorToast({
        title: "Upload Failed",
        description: error.message,
      });
    },
  });

  const handleLogout = () => {
    localStorage.removeItem('designerToken');
    setToken(null);
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setUploadForm(prev => ({ ...prev, files: Array.from(e.target.files!) }));
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-6">
        <Card className="w-full max-w-md bg-surface-low border-surface-bright">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-keplo-accent rounded-full flex items-center justify-center">
                <Briefcase className="w-8 h-8 text-black" />
              </div>
            </div>
            <CardTitle className="text-2xl text-white">Designer Portal</CardTitle>
            <p className="text-on-surface-variant">Sign in to manage your deliverables</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => {
              e.preventDefault();
              loginMutation.mutate(loginForm);
            }} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-on-surface">Email</label>
                <input
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                  className="w-full mt-1 p-3 border border-surface-bright rounded bg-surface-bright text-white placeholder-on-surface-variant"
                  placeholder="designer@example.com"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface">Password</label>
                <input
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                  className="w-full mt-1 p-3 border border-surface-bright rounded bg-surface-bright text-white placeholder-on-surface-variant"
                  placeholder="Enter your password"
                  required
                />
              </div>
              <Button 
                type="submit" 
                variant="accent"
                className="w-full" 
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-keplo-accent rounded-full flex items-center justify-center">
              <Briefcase className="w-6 h-6 text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Designer Portal</h1>
              {profile && (
                <p className="text-on-surface-variant">Welcome back, {profile.name}</p>
              )}
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout} className="flex items-center gap-2">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>

        {/* Profile Card */}
        {profile && (
          <Card className="bg-surface-low border-surface-bright">
            <CardHeader>
              <CardTitle className="text-keplo-accent flex items-center gap-2">
                <User className="w-5 h-5" />
                Designer Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-on-surface-variant">Name</div>
                <div className="text-white">{profile.name}</div>
              </div>
              <div>
                <div className="text-sm text-on-surface-variant">Email</div>
                <div className="text-white">{profile.email}</div>
              </div>
              {profile.clickupUserId && (
                <div>
                  <div className="text-sm text-on-surface-variant">ClickUp ID</div>
                  <div className="text-white">{profile.clickupUserId}</div>
                </div>
              )}
              <div>
                <div className="text-sm text-on-surface-variant">Status</div>
                <Badge className="bg-green-500 text-white">Active</Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upload Deliverables */}
        <Card className="bg-surface-low border-surface-bright">
          <CardHeader>
            <CardTitle className="text-keplo-accent flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Deliverables
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!uploadForm.projectId || uploadForm.files.length === 0) {
                errorToast({
                  title: "Missing Information",
                  description: "Please enter a project ID and select files.",
                });
                return;
              }
              uploadMutation.mutate(uploadForm);
            }} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-on-surface">Project ID</label>
                <input
                  type="number"
                  value={uploadForm.projectId}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, projectId: e.target.value }))}
                  className="w-full mt-1 p-3 border border-surface-bright rounded bg-surface-bright text-white placeholder-on-surface-variant"
                  placeholder="Enter project ID from ClickUp or client"
                  required
                />
              </div>
              
              <div>
                <label className="text-sm font-medium text-on-surface">Files</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full mt-1 p-3 border border-surface-bright rounded bg-surface-bright text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-keplo-accent file:text-black hover:file:bg-keplo-accent"
                  required
                />
                {uploadForm.files.length > 0 && (
                  <div className="mt-2 text-sm text-on-surface-variant">
                    Selected: {uploadForm.files.map(f => f.name).join(', ')}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isRevision"
                  checked={uploadForm.isRevision}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, isRevision: e.target.checked }))}
                  className="w-4 h-4"
                />
                <label htmlFor="isRevision" className="text-sm text-on-surface">
                  This is a revision
                </label>
              </div>

              {uploadForm.isRevision && (
                <div>
                  <label className="text-sm font-medium text-on-surface">Revision Notes</label>
                  <textarea
                    value={uploadForm.revisionNotes}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, revisionNotes: e.target.value }))}
                    className="w-full mt-1 p-3 border border-surface-bright rounded bg-surface-bright text-white placeholder-on-surface-variant"
                    rows={3}
                    placeholder="Describe what was changed in this revision..."
                  />
                </div>
              )}

              <Button 
                type="submit" 
                variant="accent"
                className="w-full"
                disabled={uploadMutation.isPending}
              >
                {uploadMutation.isPending ? 'Uploading...' : 'Upload Deliverables'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card className="bg-blue-900 border-blue-600">
          <CardHeader>
            <CardTitle className="text-blue-200">Instructions</CardTitle>
          </CardHeader>
          <CardContent className="text-blue-100 space-y-2">
            <p>• Get the Project ID from ClickUp or from the client</p>
            <p>• Upload high-quality images (PNG/JPG format preferred)</p>
            <p>• For revisions, check the "This is a revision" box and add notes</p>
            <p>• Images will be automatically delivered to the client for review</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}