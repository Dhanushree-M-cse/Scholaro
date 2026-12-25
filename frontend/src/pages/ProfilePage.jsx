import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentService } from '../services/studentService';
import { PageHeader, Card, CardBody, Button, Loading, Alert } from '../components';

const HIDDEN_KEYS = new Set(['id', 'user_id', 'password_hash', 'created_at', 'updated_at', 'is_active']);

const renderValue = (key, val) => {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) return val.split('T')[0];
  if (['tn_resident', 'has_backlogs', 'currently_studying', 'first_gen_graduate', 'has_bank_account', 'aadhaar_linked', 'dbt_enabled'].includes(key)) {
    return val === 1 || val === true || val === 'Yes' ? 'Yes' : 'No';
  }
  return String(val);
};

const SectionGrid = ({ title, data }) => {
  if (!data || typeof data !== 'object') return null;
  const entries = Object.entries(data).filter(([k, v]) => !HIDDEN_KEYS.has(k) && (typeof v !== 'object' || v === null));
  if (entries.length === 0) return null;

  return (
    <Card className="mb-4" style={{ marginBottom: '20px' }}>
      <CardBody>
        <h3 style={{ marginBottom: '16px' }}>{title}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          {entries.map(([k, v]) => (
            <div key={k} style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', textTransform: 'capitalize' }}>
                {k.replace(/_/g, ' ')}
              </span>
              <span style={{ fontWeight: '500' }}>{renderValue(k, v)}</span>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
};

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    studentService.getProfile().then(data => {
      setProfile(data);
      setLoading(false);
    }).catch((err) => {
      setError(err.customMessage || err.message || 'Unable to load profile.');
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-8 text-center"><Loading /></div>;

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader title="My Profile" />
      <div className="max-w-3xl mx-auto px-4 mt-8" style={{ maxWidth: '900px', margin: '32px auto', padding: '0 16px' }}>
        {error && <div className="mb-4"><Alert type="error" message={error} /></div>}
        <Card style={{ marginBottom: '20px' }}>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>Account Details</h2>
              <Button variant="outline" onClick={() => navigate('/eligibility')}>Edit Profile</Button>
            </div>
            {profile ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginTop: '24px' }}>
                <div><span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Full Name</span><div style={{ fontWeight: '500' }}>{profile.full_name || '-'}</div></div>
                <div><span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Email</span><div style={{ fontWeight: '500' }}>{profile.email || '-'}</div></div>
                <div><span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Mobile</span><div style={{ fontWeight: '500' }}>{profile.mobile || '-'}</div></div>
                {typeof profile.profile_completion === 'number' && (
                  <div><span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Profile Completion</span><div style={{ fontWeight: '500' }}>{profile.profile_completion}%</div></div>
                )}
              </div>
            ) : (
              <p style={{ marginTop: '16px' }}>No profile data found yet. Complete your eligibility form to populate your profile.</p>
            )}
          </CardBody>
        </Card>

        {profile && (
          <>
            <SectionGrid title="Personal Details" data={profile.personal} />
            <SectionGrid title="Community & Residence" data={profile.community} />
            <SectionGrid title="Academic Details" data={profile.academic} />
            <SectionGrid title="Academic Performance" data={profile.performance} />
            <SectionGrid title="Family & Financial Details" data={profile.financial} />
            <SectionGrid title="Bank & DBT Details" data={profile.bank} />
          </>
        )}
      </div>
    </div>
  );
}
