import { useState, useCallback } from 'react';
import { supabase, type Conversation } from '../lib/supabase';

const WEBHOOK_URL = 'https://mohammedadel200210.app.n8n.cloud/webhook/neon-voice100';

interface UseNeonAI {
  messages: Conversation[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (text: string) => Promise<void>;
  loadHistory: () => Promise<void>;
  clearHistory: () => Promise<void>;
}

export function useNeonAI(): UseNeonAI {
  const [messages, setMessages] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    const { data, error: dbError } = await supabase
      .from('conversations')
      .select('*')
      .order('created_at', { ascending: true });

    if (dbError) {
      setError('Failed to load history');
      return;
    }

    setMessages(data || []);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      setIsLoading(true);
      setError(null);

      try {
        // Save user message
        const { data: userMsg, error: insertError } = await supabase
          .from('conversations')
          .insert({ role: 'user', content: text })
          .select()
          .single();

        if (insertError) throw new Error('Failed to save message');

        setMessages((prev) => [...prev, userMsg]);

        // Call n8n webhook
        const response = await fetch(WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: messages.map((m) => ({ role: m.role, content: m.content })),
          }),
        });

        if (!response.ok) {
          throw new Error(`Webhook error: ${response.status}`);
        }

        const result = await response.json();
        const assistantText =
          typeof result === 'string'
            ? result
            : result.message || result.response || result.text || JSON.stringify(result);

        // Save assistant message
        const { data: assistantMsg, error: assistantInsertError } = await supabase
          .from('conversations')
          .insert({
            role: 'assistant',
            content: assistantText,
          })
          .select()
          .single();

        if (assistantInsertError) throw new Error('Failed to save response');

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    },
    [messages]
  );

  const clearHistory = useCallback(async () => {
    const { error: deleteError } = await supabase.from('conversations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (!deleteError) {
      setMessages([]);
    }
  }, []);

  return { messages, isLoading, error, sendMessage, loadHistory, clearHistory };
}
