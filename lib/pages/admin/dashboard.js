//admin/dashboard.js
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/router';
import { storeganiseAPI } from '@/lib/storeganise-api';
import { storeganiseAPIClient } from '@/lib/storeganise-api-client';

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    sites: [],
    units: [],
    reservations: [],
  });

  useEffect(() => {
    if (!authLoading) {
      // Check if user is admin
      if (!user || user.role !== 'admin') {
        router.push('/dashboard');
      } else {
        loadAdminData();
      }
    }
  }, [user, authLoading]);

  async function loadAdminData() {
    setLoading(true);
    try {
      // Load admin statistics using the new API routes
      const [sitesData, reservationsData, unitsData] = await Promise.all([
        storeganiseAPI.getSites().catch(() => ({ sites: [] })),
        storeganiseAPIClient.adminGet('reservations').catch(() => ({ reservations: [] })),
        storeganiseAPIClient.adminGet('units').catch(() => ({ units: [] })),
      ]);

      setData({
        sites: sitesData.sites || [],
        reservations: reservationsData.reservations || [],
        units: unitsData.units || [],
      });
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  }

  function getOverviewStats() {
    const { sites, units, reservations } = data;
    const occupiedUnits = units.filter(u => u.status === 'occupied').length;
    const availableUnits = units.filter(u => u.status === 'available').length;
    const pendingReservations = reservations.filter(r => r.status === 'pending').length;

    return {
      totalSites: sites.length,
      totalUnits: units.length,
      occupiedUnits,
      availableUnits,
      occupancyRate: units.length > 0
        ? ((occupiedUnits / units.length) * 100).toFixed(1)
        : 0,
      pendingReservations,
      monthlyRevenue: units
        .filter(u => u.status === 'occupied')
        .reduce((sum, u) => sum + (u.monthlyRate || 0), 0),
    };
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading admin dashboard...</div>
      </div>
    );
  }

  // Enrich sites with unit data for accurate occupancy
  const enrichedSites = data.sites.map(site => {
    const siteUnits = data.units.filter(u => u.siteId === site.id);
    const totalUnits = siteUnits.length;
    const occupiedUnits = siteUnits.filter(u => u.status === 'occupied').length;
    const occupancyRate = totalUnits > 0
      ? ((occupiedUnits / totalUnits) * 100).toFixed(1)
      : 0;

    return {
      ...site,
      totalUnits: totalUnits || site.totalUnits || 0,
      occupancyRate: totalUnits > 0 ? occupancyRate : (site.occupancyRate || 0),
    };
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <div className="flex items-center gap-4">
              <button
                onClick={loadAdminData}
                className="text-gray-600 hover:text-gray-900 mr-2"
              >
                ↻ Refresh
              </button>
              <a href="/dashboard" className="text-gray-600 hover:text-gray-900">
                User View
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="mb-6 border-b">
          <nav className="flex gap-8">
            {['overview', 'sites', 'units', 'reservations', 'customers', 'reports'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-4 px-2 capitalize ${activeTab === tab
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                  }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && <OverviewTab stats={getOverviewStats()} />}
        {activeTab === 'sites' && <SitesTab sites={enrichedSites} />}
        {activeTab === 'units' && <UnitsTab units={data.units} />}
        {activeTab === 'reservations' && <ReservationsTab reservations={data.reservations} refreshData={loadAdminData} />}
        {activeTab === 'customers' && <CustomersTab />}
        {activeTab === 'reports' && <ReportsTab />}
      </div>
    </div>
  );
}

function OverviewTab({ stats }) {
  if (!stats) return null;

  return (
    <div>
      {/* Key Metrics */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="Total Sites"
          value={stats.totalSites}
          icon="🏢"
          color="blue"
        />
        <MetricCard
          title="Total Units"
          value={stats.totalUnits}
          subtitle={`${stats.availableUnits} available`}
          icon="📦"
          color="green"
        />
        <MetricCard
          title="Occupancy Rate"
          value={`${stats.occupancyRate}%`}
          subtitle={`${stats.occupiedUnits} occupied`}
          icon="📊"
          color="purple"
        />
        <MetricCard
          title="Monthly Revenue"
          value={`₦${stats.monthlyRevenue.toLocaleString()}`}
          icon="💰"
          color="yellow"
        />
      </div>

      {/* Pending Actions */}
      {stats.pendingReservations > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">
            ⚠️ Pending Actions
          </h3>
          <p className="text-yellow-700">
            You have {stats.pendingReservations} pending reservation(s) that need review.
          </p>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors">
            <div className="text-2xl mb-2">➕</div>
            <div className="font-semibold">Add New Site</div>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors">
            <div className="text-2xl mb-2">📝</div>
            <div className="font-semibold">Create Unit</div>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors">
            <div className="text-2xl mb-2">📊</div>
            <div className="font-semibold">View Reports</div>
          </button>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, subtitle, icon, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    yellow: 'bg-yellow-50 text-yellow-600',
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium text-gray-500">{title}</h3>
        <span className={`text-2xl ${colors[color]}`}>{icon}</span>
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
}

function SitesTab({ sites }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Manage Sites</h2>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Add New Site
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Site Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Location
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Total Units
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Occupancy
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sites.map(site => (
              <tr key={site.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-medium text-gray-900">{site.name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {site.city}, {site.state}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {site.totalUnits || 0}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                    {site.occupancyRate || 0}%
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button className="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                  <button className="text-gray-600 hover:text-gray-800">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function UnitsTab({ units }) {
  const [filter, setFilter] = useState('all');

  const filteredUnits = filter === 'all'
    ? units
    : units.filter(u => u.status === filter);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Manage Units</h2>
        <div className="flex gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="all">All Units</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Maintenance</option>
          </select>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Add New Unit
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Unit Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Site
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Size
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Rate
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredUnits.map(unit => (
              <tr key={unit.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-medium text-gray-900">{unit.name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {unit.site?.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {unit.size}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  ₦{unit.monthlyRate?.toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded-full ${unit.status === 'available' ? 'bg-green-100 text-green-800' :
                      unit.status === 'occupied' ? 'bg-blue-100 text-blue-800' :
                        'bg-yellow-100 text-yellow-800'
                    }`}>
                    {unit.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button className="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                  <button className="text-gray-600 hover:text-gray-800">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReservationsTab({ reservations, refreshData }) {
  async function handleApprove(reservationId) {
    try {
      await storeganiseAPIClient.adminPost(`reservations/${reservationId}/approve`);
      refreshData();
    } catch (error) {
      alert('Failed to approve reservation');
    }
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Manage Reservations</h2>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Unit
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Move-in Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {reservations.map(reservation => (
              <tr key={reservation.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-medium text-gray-900">
                    {reservation.customer?.firstName} {reservation.customer?.lastName}
                  </div>
                  <div className="text-sm text-gray-500">{reservation.customer?.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {reservation.unit?.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(reservation.moveInDate).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  ₦{reservation.total?.toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded-full ${reservation.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                      reservation.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                    }`}>
                    {reservation.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {reservation.status === 'pending' && (
                    <button
                      onClick={() => handleApprove(reservation.id)}
                      className="text-green-600 hover:text-green-800 mr-3"
                    >
                      Approve
                    </button>
                  )}
                  <button className="text-blue-600 hover:text-blue-800">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CustomersTab() {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Customer Management</h2>
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-500">Customer management features coming soon...</p>
      </div>
    </div>
  );
}

function ReportsTab() {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Reports & Analytics</h2>
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-500">Reporting features coming soon...</p>
      </div>
    </div>
  );
}