import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { BarChart3, MessageSquare, Shield, TrendingUp } from 'lucide-react';

export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-background" />
        <div className="container mx-auto px-4 py-20 relative">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary mb-8 shadow-xl">
              <BarChart3 className="h-10 w-10 text-primary-foreground" />
            </div>
            <h1 className="text-5xl font-bold text-foreground mb-6 leading-tight">
              AI Client Sentiment Dashboard
            </h1>
            <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
              Analyze client conversations with AI to identify sentiment, predict deal risk, 
              and get actionable recommendations—all in one place.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button size="lg" onClick={() => navigate('/auth')} className="px-8">
                Get Started
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/auth')}>
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="container mx-auto px-4 py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-sentiment-positive-bg mb-4">
              <MessageSquare className="h-7 w-7 text-sentiment-positive" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">Sentiment Analysis</h3>
            <p className="text-muted-foreground">
              Automatically detect positive, neutral, or negative sentiment from client conversations
            </p>
          </div>
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-risk-medium-bg mb-4">
              <TrendingUp className="h-7 w-7 text-risk-medium" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">Risk Assessment</h3>
            <p className="text-muted-foreground">
              Identify high-risk clients early with AI-powered deal risk prediction
            </p>
          </div>
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-accent/10 mb-4">
              <Shield className="h-7 w-7 text-accent" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">Smart Actions</h3>
            <p className="text-muted-foreground">
              Get AI-recommended next steps to improve client relationships
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>AI Client Sentiment Dashboard • Powered by Lovable</p>
        </div>
      </footer>
    </div>
  );
}
