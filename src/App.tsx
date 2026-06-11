import { useState, useCallback } from 'react';
import { Mic, MicOff, Trash2, Send, LogOut, User } from 'lucide-react';
import { NeonOrb } from './components/NeonOrb';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useAuth } from './contexts/AuthContext';

interface Recording {
  id: number;
  text: string;
  response?: string;
  status: 'idle' | 'sending' | 'sent' | 'error';
}

const WEBHOOK_URL = 'https://mohammedadel200210.app.n8n.cloud/webhook/neon-voice100';

function App() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [nextId, setNextId] = useState(1);
  const { user, signOut } = useAuth();

  const { isListening, transcript, startListening, stopListening, resetTranscript, supported: speechSupported } =
    useSpeechRecognition();

  const sendToWebhook = useCallback(async (id: number, text: string) => {
    setRecordings((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'sending' as const } : r))
    );

    try {
      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      const responseText =
        typeof result === 'string'
          ? result
          : result.message || result.response || result.text || JSON.stringify(result);

      setRecordings((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'sent' as const, response: responseText } : r
        )
      );
    } catch {
      setRecordings((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'error' as const } : r))
      );
    }
  }, []);

  const handleToggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
      const finalText = transcript.replace(/\s*\.\.\.$/, '').trim();
      if (finalText) {
        const id = nextId;
        setNextId((prev) => prev + 1);
        setRecordings((prev) => [...prev, { id, text: finalText, status: 'idle' }]);
      }
      resetTranscript();
    } else {
      resetTranscript();
      startListening();
    }
  }, [isListening, stopListening, startListening, transcript, resetTranscript, nextId]);

  const handleClear = useCallback(() => {
    setRecordings([]);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
  }, [signOut]);

  const orbState = isListening ? 'listening' : 'idle';

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 flex flex-col overflow-hidden">
      {/* Background stars */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-[#0a0a0f] to-[#0a0a0f]" />
        <div className="stars" />
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-slate-800/50 bg-[#0a0a0f]/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
            <Mic size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-wide text-slate-100">NEON VOICE</h1>
            <p className="text-[10px] text-slate-500">Speech to Text</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {recordings.length > 0 && (
            <button
              onClick={handleClear}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 transition-colors"
              title="Clear all"
            >
              <Trash2 size={16} />
            </button>
          )}
          {user && (
            <div className="flex items-center gap-2">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt="Avatar"
                  className="w-7 h-7 rounded-full border border-slate-700"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                  <User size={14} className="text-slate-400" />
                </div>
              )}
              <button
                onClick={handleSignOut}
                className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800/50 transition-colors"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 flex-1 flex flex-col overflow-hidden">
        {/* Orb section */}
        <div className="flex flex-col items-center justify-center gap-6 py-8 px-4">
          <NeonOrb state={orbState} onClick={handleToggleListening} />
          <button
            onClick={handleToggleListening}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-medium text-sm transition-all duration-300 ${
              isListening
                ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                : 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white hover:shadow-lg hover:shadow-violet-500/25'
            }`}
          >
            {isListening ? (
              <>
                <MicOff size={18} />
                Stop Recording
              </>
            ) : (
              <>
                <Mic size={18} />
                Record Voice
              </>
            )}
          </button>
          {isListening && transcript && (
            <p className="text-sm text-cyan-300 animate-pulse max-w-md text-center">
              {transcript}
            </p>
          )}
          {!speechSupported && (
            <p className="text-xs text-amber-400/80 bg-amber-400/10 px-3 py-1.5 rounded-full">
              Speech recognition not supported in this browser
            </p>
          )}
        </div>

        {/* Recordings list */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3 scrollbar-thin">
          {recordings.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-600 text-sm">No recordings yet. Tap Record to start.</p>
            </div>
          ) : (
            recordings.map((rec) => (
              <div
                key={rec.id}
                className="bg-slate-900/60 border border-slate-700/40 rounded-xl px-4 py-3 text-slate-200 text-sm leading-relaxed animate-fade-in"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-medium text-violet-400 uppercase tracking-wider">
                    Recording {rec.id}
                  </span>
                  <div className="flex items-center gap-2">
                    {rec.status === 'idle' && (
                      <button
                        onClick={() => sendToWebhook(rec.id, rec.text)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 transition-colors text-[10px] font-medium"
                      >
                        <Send size={10} />
                        Send
                      </button>
                    )}
                    {rec.status === 'sending' && (
                      <span className="text-[10px] text-cyan-400 animate-pulse">Sending...</span>
                    )}
                    {rec.status === 'sent' && (
                      <span className="text-[10px] text-emerald-400">Sent</span>
                    )}
                    {rec.status === 'error' && (
                      <button
                        onClick={() => sendToWebhook(rec.id, rec.text)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/20 text-red-300 hover:bg-red-500/30 transition-colors text-[10px] font-medium"
                      >
                        <Send size={10} />
                        Retry
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-slate-200">{rec.text}</p>
                {rec.response && (
                  <div className="mt-2 pt-2 border-t border-slate-700/30">
                    <p className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Response</p>
                    <p className="text-slate-300 text-sm">{rec.response}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
