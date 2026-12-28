import { useCallback, useEffect, useState } from 'react';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { fetchAdminCustomers, fetchCustomerHistory } from '../../services/api';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedEmail, setSelectedEmail] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminCustomers({ search: debouncedSearch, limit: 50 });
      setCustomers(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const inspectCustomer = async (email) => {
    setSelectedEmail(email);
    setLoadingHistory(true);
    try {
      const res = await fetchCustomerHistory(email);
      setHistoryData(res.data);
    } catch {
      setHistoryData(null);
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customer Directory &amp; History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Unique customers aggregated dynamically from actual Enquiries, Sample Requests, and
            Customization Requests by email.
          </p>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, name, email, or phone..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:w-80"
        />
      </div>

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load Customers"
          message={error}
          actionLabel="Retry"
          onAction={loadCustomers}
        />
      ) : loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : customers.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No Customers Found"
          message="Customers appear here automatically once enquiries, sample requests, or customization forms are submitted."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div
            className={`overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs ${
              selectedEmail ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">Customer / Company</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Activity Summary</th>
                  <th className="px-4 py-3.5 text-right">History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {customers.map((cust) => {
                  const active = selectedEmail === cust.email;
                  return (
                    <tr
                      key={cust.email}
                      className={active ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'}
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{cust.companyName || '—'}</p>
                        <p className="text-xs text-slate-500">{cust.contactName}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <p>{cust.email}</p>
                        {cust.phone && <p className="text-slate-500">{cust.phone}</p>}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-[#0B4F9C]">
                            {cust.enquiryCount} Enq
                          </span>
                          <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                            {cust.sampleCount} Sample
                          </span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            {cust.customizationCount} Custom
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => inspectCustomer(cust.email)}
                          className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:bg-blue-100"
                        >
                          View History
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedEmail && (
            <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {historyData?.customer?.companyName || selectedEmail}
                  </h2>
                  <p className="text-xs text-slate-500">{selectedEmail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEmail('');
                    setHistoryData(null);
                  }}
                  className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              {loadingHistory ? (
                <div className="h-36 animate-pulse rounded-xl bg-slate-50" />
              ) : !historyData ? (
                <p className="text-xs text-slate-500">Unable to load customer history.</p>
              ) : (
                <div className="space-y-4 text-xs">
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`mailto:${historyData.customer.email}`}
                      className="rounded border border-blue-200 bg-blue-50 px-3 py-1 font-semibold text-[#0B4F9C]"
                    >
                      Email
                    </a>
                    {historyData.customer.phone && (
                      <a
                        href={`tel:${historyData.customer.phone}`}
                        className="rounded border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700"
                      >
                        Call {historyData.customer.phone}
                      </a>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold uppercase tracking-wider text-slate-500">
                      Enquiries ({historyData.enquiries.length})
                    </h3>
                    {historyData.enquiries.length === 0 ? (
                      <p className="mt-1 text-slate-400">None</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {historyData.enquiries.map((e) => (
                          <li
                            key={e._id}
                            className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {e.subject || e.enquiryType || 'Enquiry'}
                              </span>
                              <StatusBadge tone="info" label={e.status} />
                            </div>
                            <p className="mt-1 line-clamp-2 text-slate-600">{e.message}</p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {new Date(e.createdAt).toLocaleString()}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold uppercase tracking-wider text-slate-500">
                      Sample Requests ({historyData.sampleRequests.length})
                    </h3>
                    {historyData.sampleRequests.length === 0 ? (
                      <p className="mt-1 text-slate-400">None</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {historyData.sampleRequests.map((s) => (
                          <li
                            key={s._id}
                            className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {s.product?.name || s.productLabel || 'Sample Roll'} (
                                {s.sampleQuantity})
                              </span>
                              <StatusBadge tone="warning" label={s.status} />
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {new Date(s.createdAt).toLocaleString()}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold uppercase tracking-wider text-slate-500">
                      Custom Requests ({historyData.customizationRequests.length})
                    </h3>
                    {historyData.customizationRequests.length === 0 ? (
                      <p className="mt-1 text-slate-400">None</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {historyData.customizationRequests.map((c) => (
                          <li
                            key={c._id}
                            className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {c.tapeSize} ({c.requiredQuantity})
                              </span>
                              <StatusBadge tone="neutral" label={c.status} />
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {new Date(c.createdAt).toLocaleString()}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
