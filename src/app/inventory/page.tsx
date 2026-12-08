'use client';

import { useEffect, useMemo, useState } from 'react';
import TopNav from '@/components/TopNav';
import { createClient } from '@/lib/supabase/client';

type InventoryRow = {
  id: string;
  item_name: string;
  category: string | null;
  sub_category: string | null;
  capacity_kg: number | null;
  capabilities: string | null;
  unit: string | null;
  quantity: number;
  min_stock: number;
  unit_price: number;
};

const MOTOR_CAPACITIES = [400, 600, 800, 1000, 1200];
const MOTOR_TYPES = ['Sliding Motor', 'Rolling Shutter Motor', 'Tubular Motor'];

export default function InventoryPage() {
  const supabase = createClient();

  const [items, setItems] = useState<InventoryRow[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterSubCategory, setFilterSubCategory] = useState<string>('All');
  const [filterCapacity, setFilterCapacity] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Add item form state
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('Motors');
  const [subCategory, setSubCategory] = useState('Sliding Motor');
  const [capacityKg, setCapacityKg] = useState<string>('600');
  const [capabilities, setCapabilities] = useState(
    'Single Phase, 2 Remotes, Soft Start/Stop, Auto-Close, Manual Key Release'
  );
  const [unit, setUnit] = useState('pcs');
  const [quantity, setQuantity] = useState('1');
  const [minStock, setMinStock] = useState('1');
  const [unitPrice, setUnitPrice] = useState('0');

  // Issue motor to customer state
  const [selectedMotorId, setSelectedMotorId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [issueQty, setIssueQty] = useState<string>('1');
  const [issueNotes, setIssueNotes] = useState<string>('');
  const [issuing, setIssuing] = useState<boolean>(false);

  async function loadInventory() {
    setLoading(true);
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .order('category', { ascending: true })
      .order('capacity_kg', { ascending: true })
      .order('item_name', { ascending: true });

    if (!error && data) {
      const typed = data as InventoryRow[];
      setItems(typed);
      const motors = typed.filter((r) => r.category === 'Motors');
      if (motors.length > 0 && !selectedMotorId) {
        setSelectedMotorId(motors[0].id);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadInventory();
  }, []);

  const motorItems = useMemo(
    () => items.filter((row) => row.category === 'Motors'),
    [items]
  );

  const scopedMotorsForCards = useMemo(() => {
    if (filterSubCategory === 'All') return motorItems;
    return motorItems.filter(
      (m) => (m.sub_category ?? '').toLowerCase() === filterSubCategory.toLowerCase()
    );
  }, [motorItems, filterSubCategory]);

  const totalScopedMotors = useMemo(
    () => scopedMotorsForCards.reduce((sum, m) => sum + Number(m.quantity || 0), 0),
    [scopedMotorsForCards]
  );

  const capacityBreakdown = useMemo(() => {
    return MOTOR_CAPACITIES.map((cap) => {
      const matchingByCap = scopedMotorsForCards.filter(
        (m) => Number(m.capacity_kg) === cap
      );
      const qty = matchingByCap.reduce((sum, m) => sum + Number(m.quantity || 0), 0);

      const perType = MOTOR_TYPES.map((typeName) => {
        const typeQty = motorItems
          .filter(
            (m) =>
              Number(m.capacity_kg) === cap &&
              (m.sub_category ?? '').toLowerCase() === typeName.toLowerCase()
          )
          .reduce((s, m) => s + Number(m.quantity || 0), 0);
        return { typeName, typeQty };
      }).filter((t) => t.typeQty > 0);

      return { cap, qty, perType };
    });
  }, [scopedMotorsForCards, motorItems]);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!itemName.trim()) return;

    setSaving(true);
    setStatusMessage(null);
    const isMotor = category === 'Motors';
    const parsedCap = isMotor && capacityKg ? Number(capacityKg) : null;

    const { data, error } = await supabase
      .from('inventory')
      .insert([
        {
          item_name: itemName.trim(),
          category,
          sub_category: isMotor ? subCategory : null,
          capacity_kg: parsedCap,
          capabilities: capabilities.trim() || null,
          unit: unit.trim() || 'pcs',
          quantity: Number(quantity) || 0,
          min_stock: Number(minStock) || 0,
          unit_price: Number(unitPrice) || 0,
        },
      ])
      .select()
      .single();

    setSaving(false);

    if (error) {
      setStatusMessage(`Error adding item: ${error.message}`);
      return;
    }

    if (data && data.category === 'Motors') {
      setSelectedMotorId(data.id);
    }
    setItemName('');
    setStatusMessage('Item added to inventory.');
    loadInventory();
  }

  async function handleIssueMotor(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMotorId || !customerName.trim()) return;

    setIssuing(true);
    setStatusMessage(null);

    const { data, error } = await supabase.rpc('issue_motor_to_customer', {
      p_inventory_id: selectedMotorId,
      p_customer_name: customerName.trim(),
      p_issued_qty: Number(issueQty) || 1,
      p_notes: issueNotes.trim() || null,
    });

    setIssuing(false);

    if (error) {
      setStatusMessage(`Failed to update stock: ${error.message}`);
      return;
    }

    const result = data as {
      ok?: boolean;
      error?: string;
      remaining_qty?: number;
      item_name?: string;
    };
    if (!result?.ok) {
      setStatusMessage(result?.error || 'Could not issue motor.');
      return;
    }

    setCustomerName('');
    setIssueQty('1');
    setIssueNotes('');
    setStatusMessage(
      `Issued to customer. Remaining ${result.item_name}: ${result.remaining_qty}.`
    );
    loadInventory();
  }

  const filteredItems = useMemo(() => {
    const tokens = searchQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    return items.filter((row) => {
      const matchesCategory =
        filterCategory === 'All' || (row.category ?? 'General') === filterCategory;
      const matchesSubCategory =
        filterSubCategory === 'All' ||
        (row.sub_category ?? '').toLowerCase() === filterSubCategory.toLowerCase();
      const matchesCapacity =
        filterCapacity === 'All' || String(row.capacity_kg ?? '') === filterCapacity;
      const matchesStock = !onlyInStock || Number(row.quantity) > 0;

      const haystack = [
        row.item_name,
        row.category ?? '',
        row.sub_category ?? '',
        row.capabilities ?? '',
        row.capacity_kg ? `${row.capacity_kg} kg ${row.capacity_kg}kg ${row.capacity_kg}` : '',
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        tokens.length === 0 || tokens.every((token) => haystack.includes(token));

      return (
        matchesCategory &&
        matchesSubCategory &&
        matchesCapacity &&
        matchesStock &&
        matchesSearch
      );
    });
  }, [
    items,
    filterCategory,
    filterSubCategory,
    filterCapacity,
    onlyInStock,
    searchQuery,
  ]);

  const searchedTotalQty = useMemo(
    () => filteredItems.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [filteredItems]
  );

  const searchedMotorQty = useMemo(
    () =>
      filteredItems
        .filter((row) => row.category === 'Motors')
        .reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [filteredItems]
  );

  const hasActiveSearchOrFilter =
    searchQuery.trim().length > 0 ||
    filterCategory !== 'All' ||
    filterSubCategory !== 'All' ||
    filterCapacity !== 'All' ||
    onlyInStock;

  return (
    <div className="min-h-screen bg-[#050506] text-[#f5f7fa]">
      <TopNav />

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Inventory &amp; Motor Stock</h1>
          <p className="text-sm text-[#8e95a5]">
            Search remaining motors by type or capacity (400–1200 kg) and auto-update stock when issued to a customer
          </p>
        </div>

        {statusMessage && (
          <div className="rounded-xl border border-[#2a303d] bg-[#11141c] px-4 py-3 text-sm text-emerald-300">
            {statusMessage}
          </div>
        )}

        {/* Capacity Summary Cards (Scoped by Selected Motor Type) */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-4">
            <div className="text-[11px] font-semibold text-[#8e95a5] uppercase">
              {filterSubCategory === 'All' ? 'Total Motors Left' : `${filterSubCategory}s Left`}
            </div>
            <div className="mt-1.5 text-2xl font-bold text-emerald-400">
              {totalScopedMotors}
            </div>
          </div>

          {capacityBreakdown.map(({ cap, qty, perType }) => (
            <button
              key={cap}
              type="button"
              onClick={() => {
                setFilterCategory('Motors');
                setFilterCapacity(filterCapacity === String(cap) ? 'All' : String(cap));
              }}
              className={`rounded-2xl border p-4 text-left transition ${
                filterCapacity === String(cap)
                  ? 'border-emerald-400 bg-[#121816]'
                  : 'border-[#1d2028] bg-[#0c0d10] hover:border-[#2c3240]'
              }`}
            >
              <div className="text-[11px] font-semibold text-[#8e95a5] uppercase">
                {cap} KG {filterSubCategory === 'All' ? 'MOTORS' : filterSubCategory.toUpperCase()}
              </div>
              <div className="mt-1.5 text-2xl font-bold text-white">{qty}</div>
              {perType.length > 0 && (
                <div className="mt-1.5 space-y-0.5 text-[11px] text-[#8e95a5]">
                  {perType.map((t) => (
                    <div key={t.typeName} className="flex justify-between gap-1">
                      <span className="truncate">{t.typeName.replace(' Motor', '')}:</span>
                      <span className="font-semibold text-emerald-300">{t.typeQty}</span>
                    </div>
                  ))}
                </div>
              )}
            </button>
          ))}
        </section>

        {/* Issue Motor to Customer (Auto-Updates Inventory) */}
        <form
          onSubmit={handleIssueMotor}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-emerald-500/25 bg-[#0c0d10] p-6 md:grid-cols-5"
        >
          <div className="md:col-span-5">
            <h2 className="text-sm font-semibold text-emerald-400">
              Issue Motor to Customer (Auto-Deducts Stock)
            </h2>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Select Motor (Grouped by Type, Capacity &amp; Remaining)
            </label>
            <select
              value={selectedMotorId}
              onChange={(e) => setSelectedMotorId(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            >
              {motorItems.length === 0 ? (
                <option value="">No motors in inventory</option>
              ) : (
                MOTOR_TYPES.map((typeName) => {
                  const groupMotors = motorItems.filter(
                    (m) => (m.sub_category || 'Sliding Motor') === typeName
                  );
                  if (groupMotors.length === 0) return null;

                  return (
                    <optgroup key={typeName} label={typeName}>
                      {groupMotors.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.item_name} ({m.capacity_kg || '-'} kg) — Left: {m.quantity}
                        </option>
                      ))}
                    </optgroup>
                  );
                })
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Customer Name
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g., Sharma Hardware"
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Qty Given
            </label>
            <input
              type="number"
              min="1"
              required
              value={issueQty}
              onChange={(e) => setIssueQty(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={issuing || motorItems.length === 0}
              className="w-full rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-[#06100b] transition hover:bg-emerald-300 disabled:opacity-50"
            >
              {issuing ? 'Updating...' : 'Give Motor & Update'}
            </button>
          </div>

          <div className="md:col-span-5">
            <input
              type="text"
              value={issueNotes}
              onChange={(e) => setIssueNotes(e.target.value)}
              placeholder="Optional note (order no., site location, or remote count)"
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
        </form>

        {/* Search & Filter Bar */}
        <section className="space-y-3 rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search e.g. "sliding 600", "rolling 600", "800 kg", or capability...'
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-4 py-2 text-sm text-white outline-none focus:border-white/40 md:max-w-lg"
            />

            <div className="flex flex-wrap items-center gap-4">
              {hasActiveSearchOrFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterCategory('All');
                    setFilterSubCategory('All');
                    setFilterCapacity('All');
                    setOnlyInStock(false);
                  }}
                  className="text-xs font-medium text-amber-400 hover:underline"
                >
                  Clear filters
                </button>
              )}

              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#b4bac8]">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded border-[#2a2f3c]"
                />
                Show only remaining stock (&gt; 0)
              </label>
            </div>
          </div>

          {/* Live Search / Filter Result Count Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#222631] bg-[#12141b] px-4 py-2.5 text-xs">
            <span className="text-[#9ea5b4]">
              Matching rows: <strong className="text-white">{filteredItems.length}</strong>
              {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
              {filterSubCategory !== 'All' ? ` • Type: ${filterSubCategory}` : ''}
              {filterCapacity !== 'All' ? ` • Capacity: ${filterCapacity} kg` : ''}
            </span>
            <span className="text-sm font-semibold text-emerald-400">
              Total Motors Found: {searchedMotorQty}
              {filterCategory !== 'Motors' && searchedTotalQty !== searchedMotorQty
                ? ` (All items total: ${searchedTotalQty})`
                : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['All', 'Motors', 'Shutter Slats', 'Guides & Tracks', 'Accessories'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      filterCategory === cat
                        ? 'bg-white text-[#07080a]'
                        : 'border border-[#20242e] bg-[#12141a] text-[#9ea5b4] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs text-[#8e95a5]">Type:</span>
              {['All', ...MOTOR_TYPES].map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    setFilterCategory('Motors');
                    setFilterSubCategory(sub);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    filterSubCategory === sub
                      ? 'bg-white text-[#07080a]'
                      : 'border border-[#20242e] bg-[#12141a] text-[#9ea5b4] hover:text-white'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-[#8e95a5]">Capacity:</span>
            {['All', ...MOTOR_CAPACITIES.map(String)].map((cap) => (
              <button
                key={cap}
                type="button"
                onClick={() => setFilterCapacity(cap)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  filterCapacity === cap
                    ? 'bg-emerald-400 text-[#07080a]'
                    : 'border border-[#20242e] bg-[#12141a] text-[#9ea5b4] hover:text-white'
                }`}
              >
                {cap === 'All' ? 'All' : `${cap} kg`}
              </button>
            ))}
          </div>
        </section>

        {/* Add Inventory Item Form */}
        <form
          onSubmit={handleAddItem}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-[#1d2028] bg-[#0c0d10] p-6 md:grid-cols-4"
        >
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              New Item Name
            </label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Sliding Gate Motor - 600 kg"
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none focus:border-white/40"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            >
              <option value="Motors">Motors</option>
              <option value="Shutter Slats">Shutter Slats</option>
              <option value="Guides & Tracks">Guides &amp; Tracks</option>
              <option value="Accessories">Accessories</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Motor Type
            </label>
            <select
              value={subCategory}
              disabled={category !== 'Motors'}
              onChange={(e) => setSubCategory(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none disabled:opacity-40"
            >
              {MOTOR_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Capacity (kg)
            </label>
            <select
              value={capacityKg}
              disabled={category !== 'Motors'}
              onChange={(e) => setCapacityKg(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none disabled:opacity-40"
            >
              {MOTOR_CAPACITIES.map((cap) => (
                <option key={cap} value={cap}>
                  {cap} kg
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Motor Capabilities &amp; Specs
            </label>
            <input
              type="text"
              value={capabilities}
              onChange={(e) => setCapabilities(e.target.value)}
              placeholder="e.g., Single Phase, 2 Remotes, Soft Start/Stop, Auto-Close, Manual Key Release"
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none focus:border-white/40"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Unit Price (₹)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Stock Qty
            </label>
            <input
              type="number"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Min Stock Alert
            </label>
            <input
              type="number"
              min="0"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#8e95a5]">
              Unit
            </label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="pcs"
              className="w-full rounded-xl border border-[#232732] bg-[#12141a] px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div className="flex items-end md:col-span-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#07080a] transition hover:bg-neutral-200 disabled:opacity-50"
            >
              {saving ? 'Saving...' : '+ Add Inventory Item'}
            </button>
          </div>
        </form>

        {/* Inventory Table */}
        <div className="overflow-x-auto rounded-2xl border border-[#1d2028] bg-[#0c0d10]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#1c1f27] text-xs text-[#8e95a5] uppercase">
              <tr>
                <th className="px-5 py-3.5">Item &amp; Capabilities</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Capacity</th>
                <th className="px-5 py-3.5">Remaining</th>
                <th className="px-5 py-3.5">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171a21]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#8e95a5]">
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#8e95a5]">
                    No items match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((row) => {
                  const isLow = Number(row.quantity) <= Number(row.min_stock);
                  return (
                    <tr key={row.id} className="hover:bg-[#101218]">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-white">{row.item_name}</div>
                        {row.capabilities && (
                          <div className="mt-1 text-xs text-[#8e95a5]">
                            {row.capabilities}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-white">
                          {row.sub_category || row.category || 'General'}
                        </div>
                        <div className="text-xs text-[#7c8394]">
                          {row.category ?? 'General'}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {row.capacity_kg ? (
                          <span className="rounded-md border border-[#272c38] bg-[#141720] px-2.5 py-1 text-xs font-medium text-white">
                            {row.capacity_kg} kg
                          </span>
                        ) : (
                          <span className="text-xs text-[#6f7687]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`font-semibold ${
                            isLow ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {row.quantity} {row.unit ?? 'pcs'}
                        </span>
                        <div className="text-xs text-[#7c8394]">
                          Min: {row.min_stock}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-medium text-amber-400">
                        ₹{Number(row.unit_price || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}