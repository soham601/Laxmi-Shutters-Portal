import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; saved?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: customers }, { data: quotations }, { data: orders, error }] = await Promise.all([
    supabase
      .from('customers')
      .select('id, customer_code, full_name, mobile_number')
      .order('full_name'),
    supabase
      .from('quotations')
      .select('id, customer_id, customer_name, shutter_type, area_sqft, total_amount')
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select('*, customers(customer_code, full_name, mobile_number)')
      .order('created_at', { ascending: false }),
  ]);

  async function addOrder(formData: FormData) {
    'use server';
    const supabase = await createClient();

    const customer_id = String(formData.get('customer_id') || '').trim();
    const quotation_id = String(formData.get('quotation_id') || '').trim();
    const site_address = String(formData.get('site_address') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const total_amount = Number(formData.get('total_amount') || 0);
    const advance_paid = Number(formData.get('advance_paid') || 0);

    if (!customer_id || total_amount <= 0) {
      redirect('/orders?err=Select%20a%20customer%20and%20enter%20the%20total%20order%20price');
    }

    const { data: customer } = await supabase
      .from('customers')
      .select('full_name')
      .eq('id', customer_id)
      .single();

    const { error: insertError } = await supabase.from('orders').insert({
      customer_id,
      quotation_id: quotation_id || null,
      customer_name: customer?.full_name || 'Customer',
      site_address: site_address || null,
      description: description || 'Rolling Shutter Order',
      total_amount,
      advance_paid,
      status: 'In Fabrication',
    });

    if (insertError) {
      redirect(`/orders?err=${encodeURIComponent(insertError.message)}`);
    }

    revalidatePath('/orders');
    redirect('/orders?saved=1');
  }

  async function updatePaymentAndStatus(formData: FormData) {
    'use server';
    const id = String(formData.get('id') || '');
    const status = String(formData.get('status') || '');
    const advance_paid = Number(formData.get('advance_paid') || 0);
    if (!id) return;

    const supabase = await createClient();
    await supabase.from('orders').update({ status, advance_paid }).eq('id', id);
    revalidatePath('/orders');
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Orders</h1>
            <p className="text-sm text-neutral-400">Store order prices, advance payments, and customer details</p>
          </div>
          <Link href="/" className="text-sm text-neutral-300 hover:underline">
            Back to Dashboard
          </Link>
        </div>

        <form
          action={addOrder}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4"
        >
          <select
            name="customer_id"
            required
            defaultValue=""
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          >
            <option value="" disabled>
              Select Customer *
            </option>
            {(customers ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name} ({c.mobile_number})
              </option>
            ))}
          </select>

          <select
            name="quotation_id"
            defaultValue=""
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          >
            <option value="">Link Quotation (optional)</option>
            {(quotations ?? []).map((q) => (
              <option key={q.id} value={q.id}>
                {q.customer_name} - {q.shutter_type} (Rs {Number(q.total_amount).toLocaleString('en-IN')})
              </option>
            ))}
          </select>

          <input
            name="site_address"
            placeholder="Site Location"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="description"
            placeholder="Shutter Size / Spec (e.g. 10x12 GI Motorized)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="total_amount"
            type="number"
            step="0.01"
            required
            placeholder="Total Order Price (Rs) *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="advance_paid"
            type="number"
            step="0.01"
            placeholder="Advance Paid (Rs)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="sm:col-span-2 rounded-lg bg-white text-black font-medium py-2 text-sm hover:bg-neutral-200 transition"
          >
            Save Order
          </button>
        </form>

        {params?.saved === '1' && (
          <p className="text-sm text-emerald-400">Order and pricing saved.</p>
        )}

        {params?.err && (
          <p className="text-sm text-red-400">Error: {params.err}</p>
        )}

        {error && <p className="text-sm text-red-400">{error.message}</p>}

        <div className="space-y-3">
          {(orders ?? []).map((o) => {
            const balance = Number(o.total_amount || 0) - Number(o.advance_paid || 0);
            return (
              <div
                key={o.id}
                className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {o.customers?.full_name || o.customer_name}{' '}
                      {o.customers?.mobile_number ? `(${o.customers.mobile_number})` : ''}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {o.description} {o.site_address ? `- ${o.site_address}` : ''}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-sm font-semibold">
                      Total: Rs {Number(o.total_amount).toLocaleString('en-IN')}
                    </p>
                    <p className="text-emerald-400">
                      Paid: Rs {Number(o.advance_paid).toLocaleString('en-IN')}
                    </p>
                    <p className="text-amber-400">
                      Balance: Rs {balance.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                <form action={updatePaymentAndStatus} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={o.id} />
                  <input
                    name="advance_paid"
                    type="number"
                    step="0.01"
                    defaultValue={o.advance_paid}
                    aria-label="Paid Amount"
                    className="w-32 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs text-white"
                  />
                  <select
                    name="status"
                    defaultValue={o.status}
                    className="rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs text-white"
                  >
                    <option value="In Fabrication">In Fabrication</option>
                    <option value="Ready for Dispatch">Ready for Dispatch</option>
                    <option value="Installed">Installed</option>
                    <option value="Completed and Paid">Completed and Paid</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg border border-neutral-700 px-3 py-1 text-xs hover:bg-neutral-800"
                  >
                    Update Order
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