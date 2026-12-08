'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/' },
  { label: 'Customers', href: '/customers' },
  { label: 'Quotations', href: '/quotations' },
  { label: 'Orders', href: '/orders' },
  { label: 'Inventory', href: '/inventory' },
];

export default function TopNav({ ownerLabel = 'Soham Deshmukh • Owner' }: { ownerLabel?: string }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-[#1c1f27] bg-[#07080a]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#262b36] bg-[#14171f] text-sm font-semibold text-white">
            LS
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight text-white">
              Laxmi Shutters
            </div>
            <div className="text-xs text-[#8e95a5]">{ownerLabel}</div>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-white text-[#07080a]'
                      : 'text-[#b4bac8] hover:bg-[#14161d] hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-1">
            <LogoutButton />
          </div>
        </div>
      </div>
    </header>
  );
}