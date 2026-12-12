import { FormEvent, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';

interface MobilePairViewProps {
  pairCode: string;
}

export function MobilePairView({ pairCode }: MobilePairViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) {
      setError('Paste a Google Photos shared album link or image URL first.');
      return;
    }
    setError(null);
    setSending(true);
    try {
      const res = await fetch(`/api/pair/${encodeURIComponent(pairCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: input.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send link to TV.');
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to TV.');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050505] p-6">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#101014] p-7 shadow-2xl">
        <p className="font-display text-xl font-semibold text-white">For You Anu · Remote Paste</p>
        <p className="mt-1 text-sm text-zinc-400">
          Paired with TV code <span className="font-mono text-amber-400">{pairCode}</span>
        </p>

        {sent ? (
          <div className="mt-8 flex flex-col items-center rounded-2xl border border-white/10 bg-zinc-950 p-6 text-center">
            <CheckCircle2 className="h-10 w-10 text-amber-400" />
            <p className="mt-3 font-display text-lg font-medium text-white">Sent to TV</p>
            <p className="mt-1 text-sm text-zinc-400">
              Your television is now loading the album.
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setInput('');
              }}
              className="mt-5 rounded-xl border border-white/15 bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
            >
              Send Another Link
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="mobile-pair-input" className="block text-sm font-medium text-zinc-300">
                Google Photos Share Link or Image URL
              </label>
              <textarea
                id="mobile-pair-input"
                rows={4}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="https://photos.app.goo.gl/..."
                className="mt-2 w-full rounded-xl border border-white/15 bg-zinc-950 px-4 py-3 text-base text-white placeholder:text-zinc-500 focus:border-amber-400"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={sending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-base font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>{sending ? 'Sending…' : 'Send to TV'}</span>
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
