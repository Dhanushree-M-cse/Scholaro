import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { scholarshipService } from '../services/scholarshipService';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Card, CardBody, Button, Loading, EmptyState, StatusBadge, SearchBar, Select, Alert } from '../components';
import './ScholarshipListPage.css';

const parseEducationLevels = (level) => {
  if (Array.isArray(level)) return level.filter(Boolean);
  if (typeof level === 'string' && level.trim()) {
    return level.split(',').map((l) => l.trim()).filter(Boolean);
  }
  return [];
};

export default function ScholarshipListPage() {
  const [scholarships, setScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('category')) setCategory(params.get('category'));
  }, [location]);

  useEffect(() => {
    setLoading(true);
    setError('');
    scholarshipService.getScholarships({ search, category }).then(data => {
      const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
      setScholarships(list);
      setLoading(false);
    }).catch((err) => {
      setError(err.customMessage || err.message || 'Unable to load scholarships.');
      setScholarships([]);
      setLoading(false);
    });
  }, [search, category]);

  const handleSave = async (id) => {
    setSaveMessage('');
    setError('');
    try {
      await scholarshipService.saveScholarship(id);
      setSaveMessage('Scholarship saved to your list.');
      setTimeout(() => setSaveMessage(''), 2500);
    } catch (err) {
      setError(err.customMessage || err.message || 'Unable to save scholarship.');
    }
  };

  return (
    <div className="scholarships-page">
      <PageHeader title="Explore Scholarships" />
      <div className="scholarships-container">
        {error && <div className="mb-4"><Alert type="error" message={error} /></div>}
        {saveMessage && <div className="mb-4"><Alert type="success" message={saveMessage} /></div>}
        <div className="filters-bar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search scholarships..." />
          <Select id="cat_filter" value={category} onChange={e => setCategory(e.target.value)} options={[
            { label: 'All Categories', value: '' },
            { label: 'Tamil Nadu Government', value: 'tn_government' },
            { label: 'Central Government', value: 'central_government' },
            { label: 'Private', value: 'private' },
            { label: 'NGO / Trust', value: 'ngo_trust' }
          ]} />
        </div>
        
        {loading ? <div className="text-center p-8"><Loading /></div> : 
         scholarships.length === 0 ? <EmptyState title="No scholarships found" /> : (
          <div className="scholarships-grid">
            {scholarships.map(s => {
              const levels = parseEducationLevels(s.education_level);
              return (
                <Card key={s.id} className="scholarship-card">
                  <CardBody>
                    <StatusBadge status="recommended" label={(s.category || '').replace(/_/g, ' ')} />
                    <h3>{s.name}</h3>
                    <p className="provider">{s.provider}</p>
                    <p className="description">{s.description?.substring(0, 100)}...</p>
                    <div className="tags">
                      {levels.map(lvl => <span key={lvl} className="tag">{lvl}</span>)}
                    </div>
                    <div className="card-actions">
                      <Button onClick={() => navigate(`/scholarship/${s.id}`)}>View Details</Button>
                      {isAuthenticated && <Button variant="outline" onClick={() => handleSave(s.id)}>Save</Button>}
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
