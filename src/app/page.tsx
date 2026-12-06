import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import LogoutButton from '@/components/LogoutButton';

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, business_name, phone, address, is_owner')
    .eq('id', user.id)
    .single();

  if (!profile?.is_owner) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-white p-6">
        <div className="text-center space-y-3 max-w-lg">
          <h1 className="text-xl font-semibold text-red-400">Access Denied</h1>
          <p className="text-sm text-neutral-400">
            This dashboard is restricted to the business owner.
          </p>
          <pre className="text-left text-xs bg-neutral-900 p-4 rounded border border-neutral-800 overflow-auto">
            {JSON.stringify({ userId: user.id, profile, profileError }, null, 2)}
          </pre>
          <LogoutButton />
        </div>
      </main>
    );
  }

  const modules = [
    { name: 'Customers', href: '/customers', desc: 'Manage client contacts and site addresses' },
    { name: 'Quotations', href: '/quotations', desc: 'Calculate shutter measurements and pricing' },
    { name: 'Orders', href: '/orders', desc: 'Track active fabrication and installations' },
    { name: 'Inventory', href: '/inventory', desc: 'Monitor slats, springs, motors, and sheets' },
  ];

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <header className="border-b border-neutral-800 bg-neutral-900/60 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">
            {profile.business_name || 'Laxmi Shutters'}
          </h1>
          <p className="text-xs text-neutral-400">
            Owner: {profile.full_name} • {user.email}
          </p>
        </div>
        <LogoutButton />
      </header>

      <section className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5">
          <h2 className="text-lg font-medium mb-1">Welcome back, {profile.full_name}</h2>
          <p className="text-sm text-neutral-400">
            {profile.address} • {profile.phone}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {modules.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="block rounded-xl border border-neutral-800 bg-neutral-900 p-5 hover:border-neutral-600 transition"
            >
              <h3 className="text-base font-semibold mb-1">{item.name}</h3>
              <p className="text-sm text-neutral-400">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}