import { useState, useEffect } from 'react';
import { storeganiseAPI } from '@/lib/storeganise-api';

export default function SearchPage() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState('');

  useEffect(() => {
    loadSites();
  }, []);

  async function loadSites() {
    try {
      const data = await storeganiseAPI.getSites();
      setSites(data.sites || []);
    } catch (error) {
      console.error('Failed to load sites:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredSites = selectedCity
    ? sites.filter(site => site.city === selectedCity)
    : sites;

  if (loading) return <div>Loading...</div>;

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Find Storage Near You</h1>
      
      <select
        value={selectedCity}
        onChange={(e) => setSelectedCity(e.target.value)}
        className="mb-6 px-4 py-2 border rounded"
      >
        <option value="">All Cities</option>
        <option value="Lagos">Lagos</option>
        <option value="Abuja">Abuja</option>
        {/* Add more cities */}
      </select>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSites.map(site => (
          <div key={site.id} className="border rounded-lg p-4 shadow">
            <h3 className="text-xl font-semibold mb-2">{site.name}</h3>
            <p className="text-gray-600 mb-2">{site.address}</p>
            <p className="text-gray-600 mb-4">{site.city}</p>
            
            <a
              href={`/sites/${site.id}`}
              className="bg-blue-600 text-white px-4 py-2 rounded inline-block hover:bg-blue-700"
            >
              View Units
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}