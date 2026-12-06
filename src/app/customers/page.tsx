import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; saved?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: customers, error } = await supabase
    .from('customers')
    .select('*')
    .order('full_name', { ascending: true });

  async function addCustomer(formData: FormData) {
    'use server';
    const supabase = await createClient();

    const customer_code = String(formData.get('customer_code') || '').trim();
    const full_name = String(formData.get('full_name') || '').trim();
    const mobile_number = String(formData.get('mobile_number') || '').trim();
    const billing_address = String(formData.get('billing_address') || '').trim();
    const site_address = String(formData.get('site_address') || '').trim();
    const city = String(formData.get('city') || '').trim();

    if (!full_name || !mobile_number) {
      redirect('/customers?err=Full%20name%20and%20mobile%20number%20are%20required');
    }

    const { error: insertError } = await supabase.from('customers').insert({
      customer_code: customer_code || `CUST-${Date.now().toString().slice(-6)}`,
      full_name,
      mobile_number,
      billing_address: billing_address || 'Not Provided',
      site_address: site_address || billing_address || 'Not Provided',
      city: city || 'Amravati',
    });

    if (insertError) {
      redirect(`/customers?err=${encodeURIComponent(insertError.message)}`);
    }

    revalidatePath('/customers');
    redirect('/customers?saved=1');
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Customers</h1>
            <p className="text-sm text-neutral-400">Add and manage Laxmi Shutters clients</p>
          </div>
          <Link href="/" className="text-sm text-neutral-300 hover:underline">
            ← Back to Dashboard
          </Link>
        </div>

        <form
          action={addCustomer}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4"
        >
          <input
            name="customer_code"
            placeholder="Customer Code (auto-generated if blank)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="full_name"
            required
            placeholder="Full Name *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="mobile_number"
            required
            placeholder="Mobile Number *"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="city"
            placeholder="City (default: Amravati)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="billing_address"
            placeholder="Billing Address (optional)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            name="site_address"
            placeholder="Site Address (optional)"
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="sm:col-span-2 rounded-lg bg-white text-black font-medium py-2 text-sm hover:bg-neutral-200 transition"
          >
            Add Customer
          </button>
        </form>

        {params?.saved === '1' && (
          <div className="rounded-lg border border-emerald-800 bg-emerald-950/50 p-3 text-sm text-emerald-300">
            Customer saved successfully.
          </div>
        )}

        {params?.err && (
          <div className="rounded-lg border border-red-800 bg-red-950/60 p-3 text-sm text-red-300">
            Insert failed: {params.err}
          </div>
        )}

        {error && (
          <p className="text-sm text-red-400">Error loading customers: {error.message}</p>
        )}

        <div className="space-y-2">
          {(customers ?? []).map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-4"
            >
              <div>
                <p className="font-medium">{c.full_name}</p>
                <p className="text-xs text-neutral-400">
                  Code: {c.customer_code || '-'} • Mobile: {c.mobile_number}
                  {c.city ? ` • City: ${c.city}` : ''}
                  {c.site_address ? ` • Site: ${c.site_address}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}