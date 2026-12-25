import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Table, SearchBar, Alert } from '../../components';

export default function AdminStudentsPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get('/admin/students', { params: { search } }).then(res => {
      setData(Array.isArray(res.data) ? res.data : []);
      setLoading(false);
    }).catch((err) => {
      setError(err.customMessage || err.message || 'Failed to load students.');
      setData([]);
      setLoading(false);
    });
  }, [search]);

  const columns = [
    { key: 'full_name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'status', label: 'Status', render: (r) => r.is_active ? 'Active' : 'Inactive' },
    { key: 'registered_date', label: 'Registered On', render: (r) => new Date(r.created_at).toLocaleDateString() }
  ];

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2>SCHOLARO Admin</h2>
        <nav>
          <Link to="/admin/dashboard">Dashboard</Link>
          <Link to="/admin/scholarships">Scholarships</Link>
          <Link to="/admin/students" className="active">Students</Link>
        </nav>
        <button className="logout-btn" onClick={() => { logout(); navigate('/admin/login'); }}>Logout</button>
      </aside>
      <main className="admin-main">
        <h1>Registered Students</h1>
        {error && <div className="mb-4"><Alert type="error" message={error} /></div>}
        <div style={{marginBottom:'24px', maxWidth:'400px'}}>
          <SearchBar value={search} onChange={setSearch} placeholder="Search by name or email..." />
        </div>
        <Table columns={columns} data={data} loading={loading} />
      </main>
    </div>
  );
}
