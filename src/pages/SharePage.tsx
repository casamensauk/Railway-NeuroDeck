import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import type { NeuroDeckDocument, NeuroDeckSection } from '@shared/schema';

const SECTION_ORDER: Array<keyof NeuroDeckDocument['sections']> = [
  'energyPatterns',
  'focusAndFlow',
  'communicationStyle',
  'workingWithMe',
  'stressSignals',
  'reasonableAdjustments',
];

const SECTION_ICONS: Record<string, string> = {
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
        <span className="text-2xl">{SECTION_ICONS[sectionKey]}</span>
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

function PasswordForm({
  token,
  onSuccess,
  error,
  onSubmit,
  isLoading,
}: {
  token: string;
  onSuccess: (doc: NeuroDeckDocument) => void;
  error: string | null;
  onSubmit: (password: string) => void;
  isLoading: boolean;
}) {
  const [password, setPassword] = useState('');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center">
        <div className="text-3xl mb-4">🔒</div>
        <h1 className="text-xl font-serif text-foreground mb-2">This NeuroDeck is private</h1>
        <p className="text-sm text-muted-foreground mb-6">Enter the password to view this document.</p>
        <div className="flex flex-col gap-3">
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSubmit(password)}
            className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            autoFocus
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button
            onClick={() => onSubmit(password)}
            disabled={isLoading || !password}
            className="bg-primary text-primary-foreground px-6 py-3 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isLoading ? 'Checking...' : 'View document'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SharePage() {
  const { token } = useParams<{ token: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [document, setDocument] = useState<NeuroDeckDocument | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/share/${token}`)
      .then(async (res) => {
        if (res.status === 404) { setNotFound(true); return; }
        const data = await res.json();
        if (data.requiresPassword) {
          setRequiresPassword(true);
        } else {
          setDocument(data.document);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setIsLoading(false));
  }, [token]);

  const handlePasswordSubmit = async (password: string) => {
    setIsVerifying(true);
    setPasswordError(null);
    try {
      const res = await fetch(`/api/share/${token}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (data.success) {
        setDocument(data.document);
        setRequiresPassword(false);
      } else {
        setPasswordError('Wrong password. Try again.');
      }
    } catch {
      setPasswordError('Something went wrong. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-4xl mb-4">🔍</div>
          <h1 className="text-xl font-serif text-foreground mb-2">Document not found</h1>
          <p className="text-sm text-muted-foreground">This share link may have expired or been removed.</p>
        </div>
      </div>
    );
  }

  if (requiresPassword && !document) {
    return (
      <PasswordForm
        token={token!}
        onSuccess={setDocument}
        error={passwordError}
        onSubmit={handlePasswordSubmit}
        isLoading={isVerifying}
      />
    );
  }

  if (!document) return null;

  const generatedDate = new Date(document.generatedAt).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border px-4 py-3 text-center">
        <span className="text-sm font-serif text-muted-foreground">
          Neuro<em className="text-primary not-italic">Deck</em> · Personal Operating Manual
        </span>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <p className="text-xs font-medium tracking-widest text-primary uppercase mb-2">Personal Operating Manual</p>
          <h1 className="text-4xl font-serif text-foreground mb-1">
            {document.userFirstName}'s Neuro<em className="text-primary not-italic">Deck</em>
          </h1>
          <p className="text-sm text-muted-foreground">Created {generatedDate}</p>
        </div>

        {SECTION_ORDER.map((key) => (
          <SectionCard key={key} sectionKey={key} section={document.sections[key]} />
        ))}

        <div className="mt-8 pt-6 border-t border-border text-center">
          <p className="text-xs text-muted-foreground">Built with <span className="font-serif">Neuro<em className="text-primary not-italic">Deck</em></span> — part of the Tenkin platform</p>
        </div>
      </div>
    </div>
  );
}
