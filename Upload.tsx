import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Upload as UploadIcon, FileText, Loader2 } from 'lucide-react';
import { z } from 'zod';

const uploadSchema = z.object({
  clientName: z.string().trim().min(1, 'Client name is required').max(100, 'Client name must be less than 100 characters'),
  conversationText: z.string().trim().min(10, 'Conversation must be at least 10 characters').max(50000, 'Conversation is too long'),
});

export default function Upload() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [clientName, setClientName] = useState('');
  const [conversationText, setConversationText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errors, setErrors] = useState<{ clientName?: string; conversationText?: string }>({});

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a CSV file',
        variant: 'destructive',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setConversationText(text);
      toast({
        title: 'File loaded',
        description: 'CSV content has been added to the conversation field',
      });
    };
    reader.readAsText(file);
  };

  const validateForm = () => {
    try {
      uploadSchema.parse({ clientName, conversationText });
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: { clientName?: string; conversationText?: string } = {};
        error.errors.forEach((err) => {
          if (err.path[0] === 'clientName') fieldErrors.clientName = err.message;
          if (err.path[0] === 'conversationText') fieldErrors.conversationText = err.message;
        });
        setErrors(fieldErrors);
      }
      return false;
    }
  };

  const handleAnalyze = async () => {
    if (!validateForm()) return;

    setAnalyzing(true);

    try {
      // Call the AI analysis edge function
      const { data: analysisData, error: analysisError } = await supabase.functions.invoke('analyze-conversation', {
        body: { clientName, conversationText },
      });

      if (analysisError) throw analysisError;

      if (analysisData.error) {
        throw new Error(analysisData.error);
      }

      // Save the client with analysis results
      const { data: clientData, error: insertError } = await supabase
        .from('clients')
        .insert({
          user_id: user!.id,
          client_name: clientName,
          conversation_text: conversationText,
          sentiment: analysisData.sentiment,
          risk_level: analysisData.riskLevel,
          key_concerns: analysisData.keyConcerns,
          recommended_action: analysisData.recommendedAction,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      toast({
        title: 'Analysis complete',
        description: `${clientName} has been analyzed and saved`,
      });

      navigate(`/clients/${clientData.id}`);
    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        title: 'Analysis failed',
        description: error instanceof Error ? error.message : 'Failed to analyze conversation',
        variant: 'destructive',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Upload Conversation</h1>
          <p className="text-muted-foreground mt-1">
            Add a client conversation for AI-powered sentiment analysis
          </p>
        </div>

        <Card className="border-border/50 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UploadIcon className="h-5 w-5" />
              New Conversation
            </CardTitle>
            <CardDescription>
              Paste conversation text or upload a CSV file
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Client Name */}
            <div className="space-y-2">
              <Label htmlFor="clientName">Client Name</Label>
              <Input
                id="clientName"
                placeholder="e.g., Acme Corporation"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className={errors.clientName ? 'border-destructive' : ''}
              />
              {errors.clientName && (
                <p className="text-sm text-destructive">{errors.clientName}</p>
              )}
            </div>

            {/* Conversation Text */}
            <div className="space-y-2">
              <Label htmlFor="conversation">Conversation Text</Label>
              <Textarea
                id="conversation"
                placeholder="Paste the conversation here..."
                value={conversationText}
                onChange={(e) => setConversationText(e.target.value)}
                className={`min-h-[200px] resize-y ${errors.conversationText ? 'border-destructive' : ''}`}
              />
              {errors.conversationText && (
                <p className="text-sm text-destructive">{errors.conversationText}</p>
              )}
            </div>

            {/* CSV Upload */}
            <div className="space-y-2">
              <Label htmlFor="csvUpload">Or Upload CSV (optional)</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="csvUpload"
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
                <FileText className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground">
                Upload a CSV file to populate the conversation field
              </p>
            </div>

            {/* Analyze Button */}
            <Button 
              className="w-full" 
              size="lg" 
              onClick={handleAnalyze}
              disabled={analyzing}
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <UploadIcon className="h-5 w-5 mr-2" />
                  Analyze Conversation
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
