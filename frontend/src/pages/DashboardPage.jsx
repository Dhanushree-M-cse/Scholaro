import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { studentService } from '../services/studentService';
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
    let completed = 0;
    if (profile.personal || profile.full_name) completed++;
    if (profile.community) completed++;
    if (profile.academic) completed++;
    if (profile.performance) completed++;
    if (profile.financial) completed++;
    if (profile.bank) completed++;
    return Math.round((completed / 6) * 100);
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
                      <StatusBadge status={res.is_eligible ? 'eligible' : 'pending'} label={res.is_eligible ? 'Eligible' : 'Potential Match'} />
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
