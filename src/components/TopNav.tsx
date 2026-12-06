import Link from 'next/link';
import LogoutButton from '@/components/LogoutButton';

type NavKey = 'dashboard' | 'customers' | 'quotations' | 'orders' | 'inventory';

const NAV_ITEMS: { key: NavKey; label: string; href: string }[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/' },
  { key: 'customers', label: 'Customers', href: '/customers' },
  { key: 'quotations', label: 'Quotations', href: '/quotations' },
  { key: 'orders', label: 'Orders', href: '/orders' },
  { key: 'inventory', label: 'Inventory', href: '/inventory' },
];

export default function TopNav({ active }: { active: NavKey }) {
  return (
    <header className="border-b border-neutral-800/80 bg-[#070707]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-700 bg-neutral-900 text-sm font-bold tracking-tight text-white">
            LS
          </div>
          <div>
            <p className="text-base font-semibold leading-tight text-white">Laxmi Shutters</p>
            <p className="text-xs text-neutral-400">Soham Deshmukh • Owner</p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Primary Navigation" className="flex flex-wrap items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={
                    isActive
                      ? 'rounded-lg bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-950 shadow-sm'
                      : 'rounded-lg px-3.5 py-1.5 text-sm font-medium text-neutral-300 transition hover:bg-neutral-900 hover:text-white'
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}