import { User, Sparkles } from 'lucide-react';
import type { Conversation } from '../lib/supabase';

interface ChatMessageProps {
  message: Conversation;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div
      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}
    >
      <div
        className={`flex max-w-[85%] md:max-w-[70%] items-start gap-3 ${
          isUser ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
            isUser
              ? 'bg-slate-700 text-cyan-300'
              : 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white'
          }`}
        >
          {isUser ? <User size={16} /> : <Sparkles size={16} />}
        </div>
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-slate-800/80 text-slate-100 rounded-tr-sm border border-slate-700/50'
              : 'bg-slate-900/60 text-slate-200 rounded-tl-sm border border-violet-500/20'
          }`}
        >
          {message.content}
        </div>
      </div>
    </div>
  );
}
