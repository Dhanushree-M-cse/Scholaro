import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { studentService } from '../services/studentService';
import { computeProfileCompletion } from '../services/clientStorage';
import { Card, CardBody, CardHeader, Button, Loading, EmptyState, StatusBadge } from '../components';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profData, resData] = await Promise.all([
          studentService.getProfile().catch(() => null),
          studentService.getResults().catch(() => [])
        ]);
        setProfile(profData);
        setResults(Array.isArray(resData) ? resData : []);
      } catch(e) { } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const getCompletionPct = () => {
    if (!profile) return 0;
    if (typeof profile.profile_completion === 'number') {
      return Math.min(Math.max(Math.round(profile.profile_completion), 0), 100);
    }
    return computeProfileCompletion({
      user: profile,
      personal: profile.personal,
      community: profile.community,
      academic: profile.academic,
      performance: profile.performance,
      financial: profile.financial,
      bank: profile.bank
    });
  };

  if(loading) return <div className="p-8"><Loading /></div>;

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.full_name || 'Student'}!</h1>
        <p>Manage your scholarship applications and profile here.</p>
      </div>

      <div className="quick-actions">
        <Card className="action-card" onClick={() => navigate('/eligibility')}>
          <CardBody><h3>Check Eligibility</h3><p>Find matching scholarships</p></CardBody>
        </Card>
        <Card className="action-card" onClick={() => navigate('/scholarships')}>
          <CardBody><h3>Explore Scholarships</h3><p>Browse all available</p></CardBody>
        </Card>
        <Card className="action-card" onClick={() => navigate('/saved')}>
          <CardBody><h3>Saved Scholarships</h3><p>View your saved list</p></CardBody>
        </Card>
        <Card className="action-card" onClick={() => navigate('/profile')}>
          <CardBody><h3>My Profile</h3><p>Update your information</p></CardBody>
        </Card>
      </div>

      <div className="dashboard-sections">
        <Card className="profile-completion">
          <CardBody>
            <h3>Profile Completion</h3>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{width: `${getCompletionPct()}%`}}></div>
            </div>
            <p>{getCompletionPct()}% Complete</p>
          </CardBody>
        </Card>

        <Card className="recent-results">
          <CardHeader><h3>Recent Matches</h3></CardHeader>
          <CardBody>
            {results.length > 0 ? (
              <div className="results-list">
                {results.slice(0, 3).map(res => {
                  // Results are flat objects — scholarship data is directly on res
                  const scholarship = res.scholarship || res;
                  return (
                    <div key={scholarship.id || res.id} className="result-item">
                      <div>
                        <h4>{scholarship.name || res.name}</h4>
                        <p>{scholarship.provider || res.provider}</p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#059669' }}>
                          {res.match_score ?? res.matchPercentage ?? 0}% Match
                        </span>
                        <StatusBadge status={res.is_eligible ? 'eligible' : 'pending'} label={res.is_eligible ? 'Eligible' : 'Potential Match'} />
                      </div>
                    </div>
                  );
                })}
                <Link to="/results">View All Matches</Link>
              </div>
            ) : (
              <EmptyState title="No Matches Yet" description="Complete your eligibility check to see matched scholarships." action={<Button onClick={() => navigate('/eligibility')}>Check Eligibility</Button>} />
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
