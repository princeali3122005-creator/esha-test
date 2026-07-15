'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { 
  Shield, Users, Film, DollarSign, Coins, Settings, 
  ToggleLeft, ToggleRight, Loader2, Save, UserCheck, AlertTriangle
} from 'lucide-react';

export default function Admin() {
  const { user, token, API_URL } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [recentJobs, setRecentJobs] = useState([]);
  const [apiMode, setApiMode] = useState('MOCK');
  
  // Credit change input balances
  const [userCreditsInput, setUserCreditsInput] = useState({});
  const [submittingCredits, setSubmittingCredits] = useState({});
  const [updatingMode, setUpdatingMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      const savedUser = localStorage.getItem('user');
      const parsedUser = savedUser ? JSON.parse(savedUser) : null;
      
      if (!parsedUser || parsedUser.role !== 'ADMIN') {
        router.push('/dashboard');
        return;
      }
      
      await fetchAdminData();
    };
    checkAuth();
  }, [token, router]);

  const fetchAdminData = async () => {
    setLoading(true);
    setErrorMsg('');
    const currentToken = token || localStorage.getItem('token');

    try {
      // Fetch stats
      const statsRes = await fetch(`${API_URL}/admin/stats`, {
        headers: { 'Authorization': `Bearer ${currentToken}` }
      });
      if (!statsRes.ok) throw new Error('Failed to retrieve analytics stats');
      const statsData = await statsRes.json();
      setStats(statsData.stats);
      setRecentJobs(statsData.recentJobs);

      // Fetch users
      const usersRes = await fetch(`${API_URL}/admin/users`, {
        headers: { 'Authorization': `Bearer ${currentToken}` }
      });
      if (!usersRes.ok) throw new Error('Failed to retrieve user logs');
      const usersData = await usersRes.json();
      setUsers(usersData.users);

      // Fetch config settings
      const settingsRes = await fetch(`${API_URL}/admin/settings`, {
        headers: { 'Authorization': `Bearer ${currentToken}` }
      });
      if (!settingsRes.ok) throw new Error('Failed to retrieve system configs');
      const settingsData = await settingsRes.json();
      setApiMode(settingsData.settings.apiMode);

      // Initialize credit adjustment input maps
      const inputs = {};
      usersData.users.forEach(u => {
        inputs[u.id] = String(u.credits);
      });
      setUserCreditsInput(inputs);

    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMode = async () => {
    setUpdatingMode(true);
    setErrorMsg('');
    setSuccessMsg('');
    const currentToken = token || localStorage.getItem('token');

    const nextMode = apiMode === 'MOCK' ? 'REAL' : 'MOCK';

    try {
      const response = await fetch(`${API_URL}/admin/settings/toggle-mode`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({ mode: nextMode })
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Failed to update API Mode');

      setApiMode(data.settings.apiMode);
      setSuccessMsg(data.message);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUpdatingMode(false);
    }
  };

  const handleUpdateCredits = async (userId) => {
    setErrorMsg('');
    setSuccessMsg('');
    setSubmittingCredits(prev => ({ ...prev, [userId]: true }));
    
    const creditsValue = parseInt(userCreditsInput[userId]);
    if (isNaN(creditsValue)) {
      setErrorMsg('Please input a valid credit number.');
      setSubmittingCredits(prev => ({ ...prev, [userId]: false }));
      return;
    }

    const currentToken = token || localStorage.getItem('token');

    try {
      const response = await fetch(`${API_URL}/admin/users/${userId}/credits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({ credits: creditsValue })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to adjust credits');

      setSuccessMsg(`Successfully adjusted credits for ${data.user.name}`);
      fetchAdminData(); // Refresh logs
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmittingCredits(prev => ({ ...prev, [userId]: false }));
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '12px' }}>
        <Loader2 className="animate-spin" size={24} color="var(--color-primary)" />
        <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>Loading Admin Portal...</span>
      </div>
    );
  }

  return (
    <div className="main-container" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          background: 'rgba(6, 182, 212, 0.1)',
          padding: '10px',
          borderRadius: 'var(--radius-md)',
          color: 'var(--color-secondary)'
        }}>
          <Shield size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: '2rem', fontFamily: 'Outfit' }}>Admin Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Monitor platforms metrics, update settings, and adjust user credits</p>
        </div>
      </div>

      {/* Stats row cards */}
      {stats && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '24px'
        }}>
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ padding: '12px', background: 'rgba(124, 58, 237, 0.1)', color: '#8b5cf6', borderRadius: 'var(--radius-sm)' }}>
              <Users size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Users</span>
              <p style={{ fontSize: '1.5rem', fontWeight: '800', marginTop: '4px' }}>{stats.totalUsers}</p>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ padding: '12px', background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-secondary)', borderRadius: 'var(--radius-sm)' }}>
              <Film size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Video Jobs</span>
              <p style={{ fontSize: '1.5rem', fontWeight: '800', marginTop: '4px' }}>{stats.totalJobs}</p>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ padding: '12px', background: 'rgba(251, 191, 36, 0.1)', color: '#fbbf24', borderRadius: 'var(--radius-sm)' }}>
              <Coins size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Credits Purchased</span>
              <p style={{ fontSize: '1.5rem', fontWeight: '800', marginTop: '4px' }}>{stats.totalCreditsGranted}</p>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: 'var(--radius-sm)' }}>
              <DollarSign size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Platform Sales</span>
              <p style={{ fontSize: '1.5rem', fontWeight: '800', marginTop: '4px' }}>${stats.totalRevenue}</p>
            </div>
          </div>
        </div>
      )}

      {/* Messages banner */}
      {errorMsg && <div style={{ color: '#ef4444', fontSize: '0.9rem' }}>⚠️ {errorMsg}</div>}
      {successMsg && <div style={{ color: '#10b981', fontSize: '0.9rem', fontWeight: 'bold' }}>✅ {successMsg}</div>}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '32px',
        alignItems: 'start'
      }}>
        {/* API Switch Panel */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '1.25rem', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={18} /> Global System Settings
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.5' }}>
            Toggle between **Mock Generation** (delivers immediate custom loops without costs) and **Real Replicate AI** (uses stability-ai and hunyuan-video).
          </p>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'between',
            background: 'rgba(255, 255, 255, 0.02)',
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-glass)',
            justifyContent: 'space-between'
          }}>
            <div>
              <span style={{ fontSize: '0.9rem', fontWeight: '700' }}>Active API Mode</span>
              <p style={{ fontSize: '0.75rem', color: apiMode === 'MOCK' ? 'var(--color-secondary)' : '#a855f7', fontWeight: 'bold', marginTop: '2px' }}>
                {apiMode === 'MOCK' ? 'MOCK ENGINE ACTIVE' : 'REPLICATE AI ACTIVE'}
              </p>
            </div>
            
            <button 
              onClick={handleToggleMode} 
              disabled={updatingMode} 
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: apiMode === 'MOCK' ? '#94a3b8' : '#8b5cf6' }}
            >
              {updatingMode ? (
                <Loader2 className="animate-spin" size={32} />
              ) : apiMode === 'MOCK' ? (
                <ToggleLeft size={38} color="#94a3b8" />
              ) : (
                <ToggleRight size={38} color="#8b5cf6" />
              )}
            </button>
          </div>

          {apiMode === 'REAL' && (
            <div style={{
              background: 'rgba(251, 191, 36, 0.08)',
              border: '1px solid rgba(251, 191, 36, 0.2)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px',
              display: 'flex',
              gap: '10px',
              fontSize: '0.8rem',
              color: '#fbbf24',
              lineHeight: '1.4'
            }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>Ensure `REPLICATE_API_TOKEN` environment variable is fully configured inside the backend `.env` file to process real generations.</span>
            </div>
          )}
        </div>

        {/* User Management Controller */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '1.25rem', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} /> User Credits Controller
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '350px', overflowY: 'auto', paddingRight: '8px' }}>
            {users.map((u) => (
              <div 
                key={u.id} 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 0',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
                }}
              >
                <div>
                  <span style={{ fontSize: '0.85rem', fontWeight: '700' }}>{u.name}</span>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email} • {u.role}</p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    value={userCreditsInput[u.id] || ''}
                    onChange={(e) => setUserCreditsInput({ ...userCreditsInput, [u.id]: e.target.value })}
                    className="glass-input"
                    style={{ width: '70px', padding: '6px', textAlign: 'center', borderRadius: 'var(--radius-sm)' }}
                  />
                  <button
                    onClick={() => handleUpdateCredits(u.id)}
                    disabled={submittingCredits[u.id]}
                    className="btn-secondary"
                    style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    {submittingCredits[u.id] ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                    <span style={{ fontSize: '0.75rem' }}>Save</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent video logs list */}
      <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <h3 style={{ fontSize: '1.25rem', fontFamily: 'Outfit' }}>Recent Video Renderings</h3>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-dark)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px' }}>User</th>
                <th style={{ padding: '12px' }}>Prompt</th>
                <th style={{ padding: '12px' }}>Type</th>
                <th style={{ padding: '12px' }}>Status</th>
                <th style={{ padding: '12px' }}>Aspect Ratio</th>
                <th style={{ padding: '12px' }}>Created At</th>
              </tr>
            </thead>
            <tbody>
              {recentJobs.map((job) => (
                <tr key={job.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.03)', fontSize: '0.85rem' }}>
                  <td style={{ padding: '12px' }}>
                    <span style={{ fontWeight: '600' }}>{job.user.name}</span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{job.user.email}</p>
                  </td>
                  <td style={{ padding: '12px', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {job.prompt}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span className="badge-neon" style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' }}>
                      {job.type === 'IMAGE_TO_VIDEO' ? 'Img-to-Vid' : 'Txt-to-Vid'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      color: job.status === 'COMPLETED' ? '#10b981' : job.status === 'FAILED' ? '#ef4444' : '#8b5cf6',
                      fontWeight: '700',
                      fontSize: '0.8rem'
                    }}>
                      {job.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{job.ratio} • {job.duration}s</td>
                  <td style={{ padding: '12px', color: 'var(--text-dark)', fontSize: '0.8rem' }}>
                    {new Date(job.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
