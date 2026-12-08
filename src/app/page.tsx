import Link from 'next/link';
import TopNav from '@/components/TopNav';
import { createClient } from '@/lib/supabase/server';

const MODULES = [
  {
    title: 'Customers',
    description: 'Add and manage client contacts, customer codes, and site addresses.',
    href: '/customers',
  },
  {
    title: 'Quotations',
    description: 'Calculate shutter width × height (sq. ft.), per-sq.-ft. rates, and motor estimates.',
    href: '/quotations',
  },
  {
    title: 'Orders',
    description: 'Track active fabrication, installation stages, payment milestones, and dispatch.',
    href: '/orders',
  },
  {
    title: 'Inventory',
    description: 'Monitor slats, springs, sliding & rolling motors (400–1200 kg), and sheets.',
    href: '/inventory',
  },
];

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { count: customerCount } = await supabase
    .from('customers')
    .select('*', { count: 'exact', head: true });

  const { data: ordersData } = await supabase
    .from('orders')
    .select('status, balance_due, total_amount, advance_paid');

  const { data: inventoryData } = await supabase
    .from('inventory')
    .select('quantity, min_stock');

  const totalCustomers = customerCount ?? 0;

  const activeOrders = (ordersData ?? []).filter((o) => {
    const s = String(o.status ?? '').toLowerCase();
    return s !== 'completed' && s !== 'delivered' && s !== 'cancelled';
  }).length;

  const pendingBalance = (ordersData ?? []).reduce((sum, o) => {
    if (typeof o.balance_due === 'number') return sum + o.balance_due;
    const total = Number(o.total_amount ?? 0);
    const paid = Number(o.advance_paid ?? 0);
    return sum + Math.max(0, total - paid);
  }, 0);

  const lowStockAlerts = (inventoryData ?? []).filter(
    (item) => Number(item.quantity ?? 0) <= Number(item.min_stock ?? 0)
  ).length;

  const businessName = process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Laxmi Shutters';

  return (
    <div className="min-h-screen bg-[#050506] text-[#f5f7fa]">
      <TopNav ownerLabel={user?.email ? `Owner • ${user.email}` : 'Soham Deshmukh • Owner'} />

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {/* Hero Workspace Card */}
        <section className="flex flex-col justify-between gap-6 rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-7 md:flex-row md:items-center">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              ERP Live Workspace
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Welcome back, Soham Deshmukh
            </h1>
            <p className="text-sm text-[#8e95a5]">
              {businessName} • Pannalal nagar shilangaon road amravati • +91 80108 74696
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/quotations"
              className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#07080a] transition hover:bg-neutral-200"
            >
              + New Quotation
            </Link>
            <Link
              href="/orders"
              className="rounded-xl border border-[#252934] bg-[#13151b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a1d26]"
            >
              + New Order
            </Link>
          </div>
        </section>

        {/* 2x2 KPI Grid */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-6">
            <div className="text-xs font-semibold tracking-wider text-[#8e95a5] uppercase">
              Total Customers
            </div>
            <div className="mt-3 text-3xl font-bold text-white">{totalCustomers}</div>
            <div className="mt-2 text-xs text-[#7c8394]">Active client accounts</div>
          </div>

          <div className="rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-6">
            <div className="text-xs font-semibold tracking-wider text-[#8e95a5] uppercase">
              Active Orders
            </div>
            <div className="mt-3 text-3xl font-bold text-emerald-400">{activeOrders}</div>
            <div className="mt-2 text-xs text-[#7c8394]">In fabrication or dispatch</div>
          </div>

          <div className="rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-6">
            <div className="text-xs font-semibold tracking-wider text-[#8e95a5] uppercase">
              Pending Balance
            </div>
            <div className="mt-3 text-3xl font-bold text-amber-400">
              ₹{pendingBalance.toLocaleString('en-IN')}
            </div>
            <div className="mt-2 text-xs text-[#7c8394]">Receivable across orders</div>
          </div>

          <div className="rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-6">
            <div className="text-xs font-semibold tracking-wider text-[#8e95a5] uppercase">
              Low-Stock Alerts
            </div>
            <div className="mt-3 text-3xl font-bold text-rose-400">{lowStockAlerts}</div>
            <div className="mt-2 text-xs text-[#7c8394]">Items at or below min level</div>
          </div>
        </section>

        {/* ERP Modules */}
        <section className="space-y-4 pt-1">
          <h2 className="text-sm font-medium text-[#b4bac8]">ERP Modules</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {MODULES.map((mod) => (
              <Link
                key={mod.title}
                href={mod.href}
                className="group rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-6 transition hover:border-[#2e3442] hover:bg-[#101217]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">{mod.title}</h3>
                  <span className="text-xs text-[#8e95a5] transition group-hover:translate-x-0.5 group-hover:text-white">
                    Open →
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#8e95a5]">{mod.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}