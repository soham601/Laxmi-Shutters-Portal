'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const router = useRouter();
  const [supabase, setSupabase] = useState<ReturnType<typeof createClient> | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      setSupabase(createClient());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Supabase client failed to initialize.');
    }
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;

    setLoading(true);
    setErrorMsg(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    router.push('/');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050506] px-4 text-[#f5f7fa]">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-6"
      >
        <div>
          <h1 className="text-xl font-bold text-white">Laxmi Shutters ERP</h1>
          <p className="text-xs text-[#8e95a5]">Sign in to continue</p>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs text-[#8e95a5]">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-[#8e95a5]">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !supabase}
          className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#07080a] transition hover:bg-neutral-200 disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </div>
  );
}