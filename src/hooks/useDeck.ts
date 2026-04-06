import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { NeuroDeckDocument } from '@shared/schema';

export interface DeckMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface Deck {
  id: number;
  status: 'conversation' | 'generating' | 'complete';
  readyToGenerate: boolean;
  documentJson: string | null;
  messages: DeckMessage[];
}

export function useDeck() {
  const queryClient = useQueryClient();

  const deckQuery = useQuery<Deck>({
    queryKey: ['/api/deck'],
    queryFn: async () => {
      const response = await fetch('/api/deck');
      if (response.status === 404) return null as unknown as Deck;
      if (!response.ok) throw new Error('Failed to fetch deck');
      return response.json();
    },
    retry: false,
    staleTime: 0,
  });

  const startDeck = useMutation({
    mutationFn: () => api.post<Deck>('/deck/start', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/deck'] });
    },
  });

  const sendMessage = useMutation({
    mutationFn: (content: string) =>
      api.post<{ role: 'assistant'; content: string; readyToGenerate: boolean }>(
        '/deck/message',
        { content }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/deck'] });
    },
  });

  const generateDocument = useMutation({
    mutationFn: () => api.post<{ document: NeuroDeckDocument }>('/deck/generate', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/deck'] });
    },
  });

  return {
    deck: deckQuery.data ?? null,
    isLoadingDeck: deckQuery.isLoading,
    deckError: deckQuery.error,
    startDeck,
    sendMessage,
    generateDocument,
  };
}

export function useShare() {
  const queryClient = useQueryClient();

  const shareQuery = useQuery<{ token: string; shareUrl: string; hasPassword: boolean }>({
    queryKey: ['/api/deck/share'],
    queryFn: () => api.get('/deck/share'),
    enabled: false, // only fetch when requested
    retry: false,
  });

  const setPassword = useMutation({
    mutationFn: (password: string) =>
      api.post<{ success: boolean }>('/deck/share/password', { password }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/deck/share'] });
    },
  });

  return {
    shareData: shareQuery.data ?? null,
    isLoadingShare: shareQuery.isLoading,
    fetchShare: () => queryClient.fetchQuery({ queryKey: ['/api/deck/share'], queryFn: () => api.get('/deck/share') }),
    setPassword,
  };
}
