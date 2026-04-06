import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDeck } from '@/hooks/useDeck';

export default function Home() {
  const navigate = useNavigate();
  const { deck, isLoadingDeck, startDeck } = useDeck();

  useEffect(() => {
    if (!deck) return;
    if (deck.status === 'conversation' || deck.status === 'generating') {
      navigate('/conversation', { replace: true });
    } else if (deck.status === 'complete') {
      navigate('/document', { replace: true });
    }
  }, [deck, navigate]);

  if (isLoadingDeck) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // No deck yet — show landing
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 py-12">
      <div className="max-w-xl w-full text-center">
        <p className="text-sm font-medium tracking-widest text-primary uppercase mb-4">Tenkin Platform</p>
        <h1 className="text-5xl font-serif text-foreground mb-4 leading-tight">
          Neuro<em className="text-primary not-italic">Deck</em>
        </h1>
        <p className="text-lg text-muted-foreground mb-2 leading-relaxed">
          Your personal operating manual.
        </p>
        <p className="text-base text-muted-foreground mb-10 leading-relaxed max-w-md mx-auto">
          Built by you, in conversation — a beautiful document that explains how you work best, ready to share with the people who need to understand.
        </p>

        <div className="grid grid-cols-3 gap-4 mb-10 text-left">
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="text-2xl mb-2">💬</div>
            <p className="text-sm font-medium text-foreground mb-1">The conversation</p>
            <p className="text-xs text-muted-foreground leading-relaxed">A warm 20–40 minute AI session that explores how your brain works — no forms, no clinical framing.</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="text-2xl mb-2">📄</div>
            <p className="text-sm font-medium text-foreground mb-1">The document</p>
            <p className="text-xs text-muted-foreground leading-relaxed">Six sections covering energy, focus, communication, collaboration, stress signals, and adjustments.</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="text-2xl mb-2">🔗</div>
            <p className="text-sm font-medium text-foreground mb-1">Shareable</p>
            <p className="text-xs text-muted-foreground leading-relaxed">Send to your manager, HR, or a new team. Password-protect it if you prefer.</p>
          </div>
        </div>

        <button
          onClick={async () => {
            await startDeck.mutateAsync();
            navigate('/conversation');
          }}
          disabled={startDeck.isPending}
          className="bg-primary text-primary-foreground px-8 py-3 rounded-full text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {startDeck.isPending ? 'Starting...' : 'Start my NeuroDeck'}
        </button>

        <p className="text-xs text-muted-foreground mt-4">
          Takes about 20–40 minutes · You can pause and return at any time
        </p>
      </div>
    </div>
  );
}
