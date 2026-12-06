import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; saved?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: items, error } = await supabase
    .from('inventory')
    .select('*')
    .order('item_name', { ascending: true });

  async function addItem(formData: FormData) {
    'use server';
    const supabase = await createClient();

    const item_name = String(formData.get('item_name') || '').trim();
    const category = String(formData.get('category') || 'Shutter Material').trim();
    const unit = String(formData.get('unit') || 'pcs').trim();
    const quantity = Number(formData.get('quantity') || 0);
    const min_stock = Number(formData.get('min_stock') || 5);
    const unit_price = Number(formData.get('unit_price') || 0);

    if (!item_name) {
      redirect('/inventory?err=Item%20name%20is%20required');
    }

    const { error: insertError } = await supabase.from('inventory').insert({
      item_name,
      category,
      unit,
      quantity,
      min_stock,
      unit_price,
    });

    if (insertError) {
      redirect(`/inventory?err=${encodeURIComponent(insertError.message)}`);
    }

    revalidatePath('/inventory');
    redirect('/inventory?saved=1');
  }

  async function updateStock(formData: FormData) {
    'use server';
    const id = String(formData.get('id') || '');
    const quantity = Number(formData.get('quantity') || 0);
    if (!id) return;

    const supabase = await createClient();
    await supabase
      .from('inventory')
      .update({ quantity, updated_at: new Date().toISOString() })
      .eq('id', id);
    revalidatePath('/inventory');
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Inventory</h1>
            <p className="text-sm text-neutral-400">Track slats, springs, guide channels, motors, and stock levels</p>
          </div>
          <Link href="/" className="text-sm text-neutral-300 hover:underline">
            Back to Dashboard
          </Link>
        </div>

        <form
          action={addItem}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4"
        >
          <input
            name="item_name"
            required
            placeholder="Item Name (e.g. GI Slats, Motor) *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <select
            name="category"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          >
            <option value="Slats & Sheets">Slats &amp; Sheets</option>
            <option value="Springs & Channels">Springs &amp; Channels</option>
            <option value="Motors & Remotes">Motors &amp; Remotes</option>
            <option value="Locks & Hardware">Locks &amp; Hardware</option>
          </select>
          <input
            name="unit"
            defaultValue="pcs"
            placeholder="Unit (pcs, ft, kg, roll)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="quantity"
            type="number"
            step="0.01"
            required
            placeholder="Current Stock Qty *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="min_stock"
            type="number"
            step="0.01"
            defaultValue="5"
            placeholder="Low-Stock Alert Level"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="unit_price"
            type="number"
            step="0.01"
            placeholder="Unit Price (Rs)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="sm:col-span-3 rounded-lg bg-white text-black font-medium py-2 text-sm hover:bg-neutral-200 transition"
          >
            Add Inventory Item
          </button>
        </form>

        {params?.saved === '1' && (
          <p className="text-sm text-emerald-400">Inventory item saved.</p>
        )}

        {params?.err && (
          <p className="text-sm text-red-400">Error: {params.err}</p>
        )}

        {error && <p className="text-sm text-red-400">{error.message}</p>}

        <div className="space-y-3">
          {(items ?? []).map((item) => {
            const isLow = Number(item.quantity) <= Number(item.min_stock);
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4"
              >
                <div>
                  <p className="font-medium">
                    {item.item_name}{' '}
                    <span className="text-xs text-neutral-400">({item.category})</span>
                  </p>
                  <p className="text-xs text-neutral-400">
                    Stock: {item.quantity} {item.unit} • Alert at: {item.min_stock} {item.unit} • Rate: Rs{' '}
                    {Number(item.unit_price).toLocaleString('en-IN')}
                  </p>
                  {isLow && (
                    <p className="text-xs text-amber-400 mt-1">Low stock alert</p>
                  )}
                </div>

                <form action={updateStock} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={item.id} />
                  <input
                    name="quantity"
                    type="number"
                    step="0.01"
                    defaultValue={item.quantity}
                    aria-label="Stock Quantity"
                    className="w-28 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-neutral-700 px-3 py-1 text-xs hover:bg-neutral-800"
                  >
                    Update Stock
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}