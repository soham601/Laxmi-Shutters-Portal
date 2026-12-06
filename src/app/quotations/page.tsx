import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export default async function QuotationsPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; saved?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: customers }, { data: quotations, error }] = await Promise.all([
    supabase
      .from('customers')
      .select('id, customer_code, full_name, mobile_number')
      .order('full_name'),
    supabase
      .from('quotations')
      .select('*, customers(customer_code, full_name, mobile_number)')
      .order('created_at', { ascending: false }),
  ]);

  async function createQuotation(formData: FormData) {
    'use server';
    const supabase = await createClient();

    const customer_id = String(formData.get('customer_id') || '').trim();
    const shutter_type = String(formData.get('shutter_type') || 'GI Rolling Shutter').trim();
    const width_ft = Number(formData.get('width_ft') || 0);
    const height_ft = Number(formData.get('height_ft') || 0);
    const rate_per_sqft = Number(formData.get('rate_per_sqft') || 0);
    const extra_charges = Number(formData.get('extra_charges') || 0);

    if (!customer_id || width_ft <= 0 || height_ft <= 0 || rate_per_sqft <= 0) {
      redirect('/quotations?err=Select%20a%20customer%20and%20enter%20valid%20dimensions%20and%20rate');
    }

    const { data: customer } = await supabase
      .from('customers')
      .select('full_name')
      .eq('id', customer_id)
      .single();

    const area_sqft = Number((width_ft * height_ft).toFixed(2));
    const total_amount = Number((area_sqft * rate_per_sqft + extra_charges).toFixed(2));

    const { error: insertError } = await supabase.from('quotations').insert({
      customer_id,
      customer_name: customer?.full_name || 'Customer',
      shutter_type,
      width_ft,
      height_ft,
      area_sqft,
      rate_per_sqft,
      extra_charges,
      total_amount,
      status: 'Draft',
    });

    if (insertError) {
      redirect(`/quotations?err=${encodeURIComponent(insertError.message)}`);
    }

    revalidatePath('/quotations');
    redirect('/quotations?saved=1');
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Quotations</h1>
            <p className="text-sm text-neutral-400">Store shutter dimensions, rates, and customer quotes</p>
          </div>
          <Link href="/" className="text-sm text-neutral-300 hover:underline">
            Back to Dashboard
          </Link>
        </div>

        <form
          action={createQuotation}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4"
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
            name="shutter_type"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          >
            <option value="GI Rolling Shutter">GI Rolling Shutter</option>
            <option value="MS Rolling Shutter">MS Rolling Shutter</option>
            <option value="Motorized Rolling Shutter">Motorized Rolling Shutter</option>
            <option value="Perforated / Grill Shutter">Perforated / Grill Shutter</option>
          </select>

          <input
            name="width_ft"
            type="number"
            step="0.01"
            required
            placeholder="Width (ft) *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="height_ft"
            type="number"
            step="0.01"
            required
            placeholder="Height (ft) *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="rate_per_sqft"
            type="number"
            step="0.01"
            required
            placeholder="Rate / sq.ft (Rs) *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="extra_charges"
            type="number"
            step="0.01"
            placeholder="Motor / Fittings Extra (Rs)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="sm:col-span-3 rounded-lg bg-white text-black font-medium py-2 text-sm hover:bg-neutral-200 transition"
          >
            Generate and Save Quotation
          </button>
        </form>

        {params?.saved === '1' && (
          <p className="text-sm text-emerald-400">Quotation saved and linked to customer.</p>
        )}

        {params?.err && (
          <p className="text-sm text-red-400">Error: {params.err}</p>
        )}

        {error && <p className="text-sm text-red-400">{error.message}</p>}

        <div className="space-y-2">
          {(quotations ?? []).map((q) => (
            <div
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-900 p-4"
            >
              <div>
                <p className="font-medium">
                  {q.customers?.full_name || q.customer_name}{' '}
                  {q.customers?.mobile_number ? `(${q.customers.mobile_number})` : ''} -{' '}
                  <span className="text-neutral-300">{q.shutter_type}</span>
                </p>
                <p className="text-xs text-neutral-400">
                  {q.width_ft} ft x {q.height_ft} ft = {q.area_sqft} sq.ft @ Rs {q.rate_per_sqft}/sq.ft
                  {q.extra_charges > 0 ? ` + Rs ${q.extra_charges} extra` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="text-base font-semibold text-emerald-400">
                  Rs {Number(q.total_amount).toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-neutral-400">{q.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}