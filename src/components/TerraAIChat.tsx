import React, { useEffect, useRef, useState } from 'react';
import { Send, Compass, AlertTriangle, Trash2 } from 'lucide-react';
import type { ChatMessage, GeologicalFormation, LiveWeatherReport } from '../types/geology';

interface TerraAIChatProps {
  selectedFormation: GeologicalFormation;
  liveWeather: LiveWeatherReport | null;
}

const SUGGESTED_QUESTIONS = [
  'Which deserts are safe to explore during December?',
  'What are the climatic dangers of visiting the Sahara?',
  'What risks should I know before visiting Iceland?',
  'What is the safest season to visit the Himalayas?',
  'Which islands are vulnerable to tropical cyclones?',
  'What precautions should I take before visiting a high-altitude valley?',
];

export const TerraAIChat: React.FC<TerraAIChatProps> = ({ selectedFormation, liveWeather }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Terra AI ready. Ask about global geological formations, seasonal travel safety windows, volcanic or seismic hazards, or required field equipment for any destination.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [includeSiteContext, setIncludeSiteContext] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setLoading(true);
    setError(null);

    const liveWeatherSummary = liveWeather
      ? `${liveWeather.current.temperatureC}°C, ${liveWeather.current.weatherLabel}, Wind ${liveWeather.current.windSpeedKmh} km/h, Humidity ${liveWeather.current.humidityPct}%, Pressure ${liveWeather.current.pressureHpa} hPa (Open-Meteo ${liveWeather.fetchedAt})`
      : undefined;

    try {
      const res = await fetch('/api/terra-ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
          activeFormationId: includeSiteContext ? selectedFormation.id : undefined,
          liveWeatherSummary: includeSiteContext ? liveWeatherSummary : undefined,
        }),
      });

      const data = (await res.json()) as { reply?: string; timestamp?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply!,
          timestamp: data.timestamp || new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to contact Terra AI backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Terra AI — Geospatial & Hazard Research Assistant</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Conversational intelligence grounded in verified Earth formations, seasonal safety calendars, and live telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSiteContext}
              onChange={(e) => setIncludeSiteContext(e.target.checked)}
              className="accent-cyan-400 rounded"
            />
            <span>Context: {selectedFormation.name.split('(')[0].trim()}</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setMessages([messages[0]]);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-1.5 text-xs text-slate-300 hover:text-white transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Session
          </button>
        </div>
      </div>

      {/* Quick Scientific Prompt Buttons */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void sendMessage(q)}
            disabled={loading}
            className="rounded-lg border border-slate-800 bg-[#0D1424] px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-500/60 hover:text-white transition-colors text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation Thread */}
      <div className="rounded-xl border border-slate-800 bg-[#0A0F1C] flex flex-col h-[500px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-3xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-cyan-500/15 border border-cyan-500/35 text-slate-100'
                    : 'bg-[#10182B] border border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 mb-1">
                  {msg.role === 'assistant' && <Compass className="w-3 h-3 text-cyan-400" />}
                  <span>{msg.role === 'user' ? 'RESEARCHER' : 'TERRA AI'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(msg.timestamp).toUTCString().slice(17, 22)} UTC</span>
                </div>
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-[#10182B] border border-slate-800 px-4 py-3 text-xs font-mono text-cyan-300">
                Synthesizing geological & meteorological intelligence...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/25 p-3 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="border-t border-slate-800 p-3 flex items-center gap-2 bg-[#0D1424] rounded-b-xl"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about volcanic alerts, safe seasons, altitude precautions, or compare destinations..."
            className="flex-1 rounded-lg border border-slate-700 bg-[#060A12] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
