import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { create } from 'zustand';
import { api, PREVIEW } from '../../lib/api';
import { basicAnswer } from '../../lib/basicAnswer';
import { RouteLoader } from '../brand/RouteLoader';

type Message = { role: 'user' | 'assistant'; content: string; basic?: boolean };

// Shared by the pop-up and the full page, so the conversation follows you around. Cleared on reload.
const useChat = create<{ messages: Message[]; busy: boolean; error: string }>(() => ({ messages: [], busy: false, error: '' }));

const SUGGESTIONS = ['Sapang Bato to Main Gate', 'Paano pumunta sa HAU galing Checkpoint?', 'Tricycle 3 km student'];

export function Chat({ compact = false }: { compact?: boolean }) {
  const { messages, busy, error } = useChat();
  const client = useQueryClient();
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: api.me });
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }); }, [messages, busy]);

  const ask = async (question: string) => {
    if (!question.trim() || useChat.getState().busy) return;
    const next: Message[] = [...useChat.getState().messages, { role: 'user', content: question.trim().slice(0, 500) }];
    useChat.setState({ messages: next, busy: true, error: '' });
    setText('');
    const reply = (content: string, basic = false) => useChat.setState({ messages: [...next, { role: 'assistant', content, basic }], busy: false });
    const basic = async () => reply(basicAnswer(question, await client.fetchQuery({ queryKey: ['transit'], queryFn: api.transit })), true);
    try {
      if (user && !PREVIEW) {
        try { return reply(await api.ask(next.slice(-11).map(({ role, content }) => ({ role, content })))); }
        catch (e) { if (!(e as Error).message.includes('not set up')) throw e; }
      }
      await basic();
    } catch (e) {
      useChat.setState({ messages: next.slice(0, -1), busy: false, error: (e as Error).message });
      setText(question);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className={`space-y-3 overflow-y-auto ${compact ? 'min-h-0 flex-1' : 'max-h-[55vh]'}`} role="log" aria-live="polite" aria-label="Conversation">
        {!messages.length && <>
          <p className="w-fit max-w-[90%] rounded-2xl bg-primary/10 px-4 py-3 text-sm">Kumusta! Saan ka pupunta? Ask me about jeepney rides and fares in Angeles City.</p>
          <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <button key={s} type="button" className="chip min-h-[36px] border border-line bg-surface text-ink hover:border-primary" onClick={() => void ask(s)}>{s}</button>)}</div>
        </>}
        {messages.map((m, i) => (
          <div key={i} className={`w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm ${m.role === 'user' ? 'ml-auto bg-primary text-on-primary' : 'bg-primary/10'}`}>
            {m.content}{m.basic && <span className="mt-2 block text-xs text-muted">Basic mode, not AI</span>}
          </div>
        ))}
        {busy && <RouteLoader label="Checking the routes" size={28} />}
        <div ref={end} />
      </div>
      {error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
      <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(text); }}>
        <input className="field min-w-0" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder="Saan ka pupunta?" autoFocus={compact} />
        <button className="btn-primary !px-4" disabled={busy} aria-label="Send"><Send size={18} aria-hidden /></button>
      </form>
      <p className="text-xs text-muted">Leave out personal details. When AI is on, messages go to an outside AI service. Answers can be wrong.</p>
    </div>
  );
}
