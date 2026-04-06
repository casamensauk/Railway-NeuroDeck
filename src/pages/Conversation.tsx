import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useDeck, type DeckMessage } from '@/hooks/useDeck';
import { Settings } from 'lucide-react';

interface DisplayMessage {
  id: number | string;
  role: 'user' | 'assistant';
  content: string;
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm flex-shrink-0">
        N
      </div>
      <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: DisplayMessage }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex items-end gap-2 mb-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary flex-shrink-0">
          N
        </div>
      )}
      <div
        className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? 'bg-primary text-primary-foreground rounded-br-sm'
            : 'bg-card border border-border text-foreground rounded-bl-sm'
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}

function GeneratePromptBanner({
  onGenerate,
  isGenerating,
}: {
  onGenerate: () => void;
  isGenerating: boolean;
}) {
  return (
    <div className="border-t border-border bg-primary/5 px-4 py-4">
      <div className="max-w-2xl mx-auto flex items-center gap-4">
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">Your NeuroDeck is ready</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            We've explored all six sections. Generate your personal operating manual now.
          </p>
        </div>
        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className="bg-primary text-primary-foreground px-5 py-2 rounded-full text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex-shrink-0"
        >
          {isGenerating ? 'Generating...' : 'Generate my NeuroDeck'}
        </button>
      </div>
    </div>
  );
}

export default function Conversation() {
  const navigate = useNavigate();
  const { deck, isLoadingDeck, sendMessage, generateDocument } = useDeck();
  const [localMessages, setLocalMessages] = useState<DisplayMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSendingLocal, setIsSendingLocal] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Sync server messages to local state
  useEffect(() => {
    if (deck?.messages) {
      setLocalMessages(deck.messages);
    }
  }, [deck?.messages]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localMessages.length, isSendingLocal]);

  // Redirect if no deck or deck complete
  useEffect(() => {
    if (!isLoadingDeck && !deck) {
      navigate('/', { replace: true });
    }
    if (deck?.status === 'complete') {
      navigate('/document', { replace: true });
    }
  }, [deck, isLoadingDeck, navigate]);

  const handleSend = async () => {
    const content = inputValue.trim();
    if (!content || isSendingLocal) return;

    const tempId = `temp-${Date.now()}`;
    const userMsg: DisplayMessage = { id: tempId, role: 'user', content };
    setLocalMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSendingLocal(true);

    try {
      await sendMessage.mutateAsync(content);
    } catch {
      toast.error("Something went wrong. Please try again.");
      setLocalMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInputValue(content);
    } finally {
      setIsSendingLocal(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleGenerate = async () => {
    try {
      await generateDocument.mutateAsync();
      navigate('/document');
    } catch {
      toast.error("Failed to generate your NeuroDeck. Please try again.");
    }
  };

  const isReady = deck?.readyToGenerate ?? false;
  const isGenerating = generateDocument.isPending || deck?.status === 'generating';
  const isInputDisabled = isSendingLocal || isReady || isGenerating;

  if (isLoadingDeck) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Generating overlay */}
      {isGenerating && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-base font-medium text-foreground">Creating your NeuroDeck...</p>
            <p className="text-sm text-muted-foreground mt-1">This takes about 20 seconds</p>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base font-serif text-foreground">Neuro<em className="text-primary not-italic">Deck</em></span>
        </div>
        <Link to="/settings" className="text-muted-foreground hover:text-foreground transition-colors">
          <Settings className="w-4 h-4" />
        </Link>
      </nav>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
          {localMessages.length === 0 && !isSendingLocal && (
            <div className="text-center py-12 text-muted-foreground text-sm">
              Starting your conversation...
            </div>
          )}
          {localMessages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          {isSendingLocal && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Generate banner */}
      {isReady && !isGenerating && (
        <GeneratePromptBanner onGenerate={handleGenerate} isGenerating={isGenerating} />
      )}

      {/* Input */}
      {!isReady && (
        <div className="border-t border-border bg-background px-4 py-3">
          <div className="max-w-2xl mx-auto flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isInputDisabled}
              placeholder="Type your response… (Enter to send)"
              rows={1}
              className="flex-1 resize-none bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50 max-h-32 overflow-y-auto"
              style={{ minHeight: '44px' }}
              onInput={(e) => {
                const t = e.target as HTMLTextAreaElement;
                t.style.height = 'auto';
                t.style.height = Math.min(t.scrollHeight, 128) + 'px';
              }}
            />
            <button
              onClick={handleSend}
              disabled={isInputDisabled || !inputValue.trim()}
              className="bg-primary text-primary-foreground rounded-xl px-4 py-3 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 flex-shrink-0"
            >
              Send
            </button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Shift+Enter for a new line
          </p>
        </div>
      )}
    </div>
  );
}
