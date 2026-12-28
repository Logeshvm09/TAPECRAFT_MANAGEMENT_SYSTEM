import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { fetchDashboardAnalytics } from '../../services/api';

const PRIMARY_STATUS_META = [
  { key: 'new', label: 'New', tone: 'info' },
  { key: 'pending', label: 'Pending', tone: 'warning' },
  { key: 'in_progress', label: 'In Progress', tone: 'warning' },
  { key: 'quotation_sent', label: 'Quotation Sent', tone: 'info' },
  { key: 'completed', label: 'Completed', tone: 'success' },
  { key: 'rejected', label: 'Rejected', tone: 'danger' }
];

const EXTRA_LEGACY_META = [
  { key: 'in_review', label: 'In Review (Legacy)', tone: 'warning' },
  { key: 'quoted', label: 'Quoted (Legacy)', tone: 'success' },
  { key: 'closed', label: 'Closed (Legacy)', tone: 'neutral' }
];

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDashboardAnalytics();
      setAnalytics(res.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to Load Dashboard"
        message={error}
        actionLabel="Retry"
        onAction={loadDashboard}
      />
    );
  }

  const cards = analytics?.cards || {};
  const statusDist = analytics?.enquiryStatusDistribution || {};
  const monthly = analytics?.monthlyEnquiries || [];
  const maxMonthCount = Math.max(1, ...monthly.map((m) => m.count || 0));
  const recentActivities = analytics?.recentActivities || [];
  const recentEnquiries = analytics?.recentEnquiries || [];

  const visibleStatusMeta = [
    ...PRIMARY_STATUS_META,
    ...EXTRA_LEGACY_META.filter((item) => (statusDist[item.key] || 0) > 0)
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live database metrics &amp; analytics from MongoDB (
            <code className="font-semibold text-[#0B4F9C]">bluemoon_tapes</code>).
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:border-[#0B4F9C] hover:text-[#0B4F9C] disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh Analytics'}
        </button>
      </div>

      {loading || !analytics ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <>
          {/* 6 Real-Data KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Products
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900" data-testid="kpi-total-products">
                {cards.totalProducts ?? 0}
              </p>
              <Link to="/admin/products" className="mt-3 inline-block text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]">
                {cards.activeProducts ?? 0} active &middot; Manage &rarr;
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Categories
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900" data-testid="kpi-total-categories">
                {cards.totalCategories ?? 0}
              </p>
              <Link to="/admin/categories" className="mt-3 inline-block text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]">
                {cards.activeCategories ?? 0} active &middot; Manage &rarr;
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Customer Enquiries
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[#0B4F9C]" data-testid="kpi-total-enquiries">
                {cards.totalEnquiries ?? 0}
              </p>
              <Link to="/admin/enquiries" className="mt-3 inline-block text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]">
                {cards.uniqueCustomers ?? 0} unique customer(s) &rarr;
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending Enquiries
              </p>
              <p className="mt-2 text-3xl font-extrabold text-amber-600" data-testid="kpi-pending-enquiries">
                {cards.pendingEnquiries ?? 0}
              </p>
              <Link to="/admin/enquiries?status=new" className="mt-3 inline-block text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]">
                Review Open Queue &rarr;
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Completed Enquiries
              </p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-700" data-testid="kpi-completed-enquiries">
                {cards.completedEnquiries ?? 0}
              </p>
              <p className="mt-3 text-xs text-slate-500">Quoted &amp; completed workflows</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Sample Requests
              </p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-700" data-testid="kpi-total-samples">
                {cards.totalSamples ?? 0}
              </p>
              <Link to="/admin/samples" className="mt-3 inline-block text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]">
                {cards.pendingSamples ?? 0} pending dispatch &rarr;
              </Link>
            </div>
          </div>

          {/* Monthly Enquiry Graph + Enquiry Status Distribution */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Monthly Enquiry Volume (Last 6 Months)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Aggregated directly from MongoDB enquiry creation timestamps.
                  </p>
                </div>
                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#0B4F9C]">
                  Total: {cards.totalEnquiries ?? 0}
                </span>
              </div>

              {monthly.length === 0 ? (
                <p className="mt-6 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No monthly enquiry history available yet.
                </p>
              ) : (
                <div className="mt-6 grid grid-cols-6 items-end gap-3 pt-4" data-testid="monthly-enquiry-chart">
                  {monthly.map((bucket) => {
                    const heightPct = bucket.count === 0 ? 4 : Math.max(12, Math.round((bucket.count / maxMonthCount) * 100));
                    return (
                      <div key={bucket.month} className="flex flex-col items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">{bucket.count}</span>
                        <div className="flex h-36 w-full items-end justify-center rounded-lg bg-slate-50 px-2 pb-1">
                          <div
                            className={`w-full max-w-[34px] rounded-t-md transition-all ${
                              bucket.count > 0 ? 'bg-[#0B4F9C]' : 'bg-slate-200'
                            }`}
                            style={{ height: `${heightPct}%` }}
                            title={`${bucket.label}: ${bucket.count} enquiries`}
                          />
                        </div>
                        <span className="text-center text-[11px] font-medium text-slate-500">
                          {bucket.label.split(' ')[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Enquiry Status Distribution */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Enquiry Status Distribution</h2>
                <Link to="/admin/enquiries" className="text-xs font-semibold text-[#0B4F9C] hover:underline">
                  Manage &rarr;
                </Link>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {visibleStatusMeta.map((item) => {
                  const val = statusDist[item.key] ?? 0;
                  return (
                    <Link
                      key={item.key}
                      to={`/admin/enquiries?status=${item.key}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-blue-300 hover:bg-white"
                    >
                      <StatusBadge tone={item.tone} label={item.label} />
                      <span className="text-lg font-extrabold text-slate-900">{val}</span>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Custom Tape Requests logged:{' '}
                <strong className="text-slate-900">{cards.totalCustomizations ?? 0}</strong>
              </div>
            </section>
          </div>

          {/* Recent Customer Activities & Recent Enquiries */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Recent Customer Activities</h2>
                <Link to="/admin/customers" className="text-xs font-semibold text-[#0B4F9C] hover:underline">
                  All Customers &rarr;
                </Link>
              </div>

              {recentActivities.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No customer activity recorded yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {recentActivities.map((act) => (
                    <li
                      key={`${act.type}-${act.id}`}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#0B4F9C]">
                            {act.type}
                          </span>
                          <span className="truncate font-bold text-slate-900">
                            {act.companyName}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-slate-600">
                          {act.contactName} &middot; {act.summary}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {new Date(act.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <StatusBadge tone="neutral" label={act.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Recent Enquiries</h2>
                <Link to="/admin/enquiries" className="text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]">
                  View All Enquiries &rarr;
                </Link>
              </div>

              {recentEnquiries.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No customer enquiries have been submitted yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Company</th>
                        <th className="px-4 py-3">Contact</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentEnquiries.map((enq) => (
                        <tr key={enq._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {enq.companyName}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {enq.contactName}
                            <span className="block text-xs text-slate-500">{enq.email}</span>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              tone={
                                visibleStatusMeta.find((s) => s.key === enq.status)?.tone ||
                                'neutral'
                              }
                              label={enq.status}
                            />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {new Date(enq.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
