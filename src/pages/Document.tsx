import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useDeck, useShare } from '@/hooks/useDeck';
import type { NeuroDeckDocument, NeuroDeckSection } from '@shared/schema';
import { Settings, Share2, Printer, RotateCcw, Copy, Lock, Unlock, X } from 'lucide-react';

const SECTION_ORDER: Array<keyof NeuroDeckDocument['sections']> = [
  'energyPatterns',
  'focusAndFlow',
  'communicationStyle',
  'workingWithMe',
  'stressSignals',
  'reasonableAdjustments',
];

const SECTION_ICONS: Record<keyof NeuroDeckDocument['sections'], string> = {
  energyPatterns: '⚡',
  focusAndFlow: '🧭',
  communicationStyle: '💬',
  workingWithMe: '🤝',
  stressSignals: '⚠️',
  reasonableAdjustments: '📋',
};

function SectionCard({ sectionKey, section }: { sectionKey: string; section: NeuroDeckSection }) {
  return (
    <div className="section-card bg-card border border-border rounded-xl p-6 mb-4">
      <div className="flex items-center gap-3 mb-3">
        <span className="text-2xl">{SECTION_ICONS[sectionKey as keyof typeof SECTION_ICONS]}</span>
        <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed mb-4 whitespace-pre-wrap">{section.content}</p>
      {section.bulletPoints.length > 0 && (
        <ul className="space-y-2">
          {section.bulletPoints.map((point, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-foreground">
              <span className="text-primary mt-0.5 flex-shrink-0">→</span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ShareModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { fetchShare, setPassword } = useShare();
  const [shareUrl, setShareUrl] = useState('');
  const [hasPassword, setHasPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      fetchShare()
        .then((data: { shareUrl: string; hasPassword: boolean }) => {
          setShareUrl(data.shareUrl);
          setHasPassword(data.hasPassword);
        })
        .catch(() => toast.error('Failed to load share link'))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen]);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSetPassword = async () => {
    try {
      await setPassword.mutateAsync(passwordInput);
      setHasPassword(!!passwordInput);
      setPasswordInput('');
      setShowPasswordField(false);
      toast.success(passwordInput ? 'Password set' : 'Password removed');
    } catch {
      toast.error('Failed to update password');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="share-modal fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center px-4">
      <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground">Share your NeuroDeck</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-6">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="bg-muted rounded-lg px-3 py-2 flex items-center gap-2 mb-4">
              <span className="text-xs text-muted-foreground flex-1 truncate">{shareUrl}</span>
              <button
                onClick={handleCopy}
                className="text-xs text-primary font-medium flex-shrink-0 flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            <div className="flex items-center gap-2 mb-4">
              {hasPassword ? (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="w-3 h-3" /> Password protected
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Unlock className="w-3 h-3" /> Anyone with the link can view
                </span>
              )}
              <button
                onClick={() => setShowPasswordField(!showPasswordField)}
                className="ml-auto text-xs text-primary"
              >
                {hasPassword ? 'Change password' : 'Add password'}
              </button>
            </div>

            {showPasswordField && (
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder={hasPassword ? 'New password (blank to remove)' : 'Set a password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="flex-1 bg-background border border-border rounded-lg px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  onClick={handleSetPassword}
                  disabled={setPassword.isPending}
                  className="bg-primary text-primary-foreground px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function Document() {
  const navigate = useNavigate();
  const { deck, startDeck } = useDeck();
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (deck === null) navigate('/', { replace: true });
    else if (deck && deck.status === 'conversation') navigate('/conversation', { replace: true });
  }, [deck, navigate]);

  if (!deck || !deck.documentJson) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const document = JSON.parse(deck.documentJson) as NeuroDeckDocument;
  const generatedDate = new Date(document.generatedAt).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    const prevTitle = window.document.title;
    window.document.title = `NeuroDeck — ${document.userFirstName}`;
    window.print();
    window.document.title = prevTitle;
  };

  const handleStartOver = async () => {
    if (!window.confirm('Start a new NeuroDeck? Your current document will be replaced.')) return;
    await startDeck.mutateAsync();
    navigate('/conversation');
  };

  return (
    <div className="min-h-screen bg-background">
      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} />

      {/* Nav */}
      <nav className="doc-actions border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10 px-4 py-3 flex items-center justify-between">
        <span className="text-base font-serif text-foreground">
          Neuro<em className="text-primary not-italic">Deck</em>
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShareOpen(true)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors border border-border rounded-full px-3 py-1.5"
          >
            <Share2 className="w-3 h-3" /> Share
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors border border-border rounded-full px-3 py-1.5"
          >
            <Printer className="w-3 h-3" /> Export PDF
          </button>
          <Link
            to="/settings"
            className="text-muted-foreground hover:text-foreground transition-colors ml-1"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </nav>

      {/* Document */}
      <div className="document-view max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-medium tracking-widest text-primary uppercase mb-2">Personal Operating Manual</p>
          <h1 className="text-4xl font-serif text-foreground mb-1">
            {document.userFirstName}'s Neuro<em className="text-primary not-italic">Deck</em>
          </h1>
          <p className="text-sm text-muted-foreground">Created {generatedDate} · Built with NeuroDeck</p>
        </div>

        {/* Sections */}
        {SECTION_ORDER.map((key) => (
          <SectionCard key={key} sectionKey={key} section={document.sections[key]} />
        ))}

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-border flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Last updated {generatedDate} · Built with NeuroDeck</p>
          <button
            onClick={handleStartOver}
            disabled={startDeck.isPending}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3 h-3" />
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}
