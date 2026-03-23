import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { RiskCard } from '@/components/RiskCard';
import { BarChart3, Upload, Users, LogOut } from 'lucide-react';

interface RiskCounts {
  low: number;
  medium: number;
  high: number;
}

export default function Dashboard() {
  const { user, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const [riskCounts, setRiskCounts] = useState<RiskCounts>({ low: 0, medium: 0, high: 0 });
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchRiskCounts();
    }
  }, [user]);

  const fetchRiskCounts = async () => {
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('risk_level');

      if (error) throw error;

      const counts = { low: 0, medium: 0, high: 0 };
      data?.forEach((client) => {
        if (client.risk_level === 'low') counts.low++;
        else if (client.risk_level === 'medium') counts.medium++;
        else if (client.risk_level === 'high') counts.high++;
      });

      setRiskCounts(counts);
    } catch (error) {
      console.error('Error fetching risk counts:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const totalClients = riskCounts.low + riskCounts.medium + riskCounts.high;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary">
                <BarChart3 className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-semibold text-foreground">AI Client Sentiment</h1>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground">Dashboard</h2>
          <p className="text-muted-foreground mt-1">
            {totalClients === 0 
              ? 'Upload your first conversation to get started' 
              : `Monitoring ${totalClients} client${totalClients !== 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Risk Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <RiskCard level="high" count={riskCounts.high} />
          <RiskCard level="medium" count={riskCounts.medium} />
          <RiskCard level="low" count={riskCounts.low} />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Button 
            size="lg" 
            className="flex-1 sm:flex-none"
            onClick={() => navigate('/upload')}
          >
            <Upload className="h-5 w-5 mr-2" />
            Upload Conversation
          </Button>
          <Button 
            size="lg" 
            variant="outline" 
            className="flex-1 sm:flex-none"
            onClick={() => navigate('/clients')}
          >
            <Users className="h-5 w-5 mr-2" />
            View Clients
          </Button>
        </div>

        {/* Empty State */}
        {totalClients === 0 && !loadingData && (
          <div className="mt-12 text-center py-16 border-2 border-dashed border-border rounded-xl">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <Upload className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">No clients yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Upload a conversation to analyze client sentiment and identify potential risks
            </p>
            <Button onClick={() => navigate('/upload')}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Your First Conversation
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
