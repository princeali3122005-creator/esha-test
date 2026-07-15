'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Play, Download, Sparkles, Loader2, AlertTriangle, ArrowRight } from 'lucide-react';

export default function ShareVideo() {
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    if (id) {
      fetchSharedVideo();
    }
  }, [id]);

  const fetchSharedVideo = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/videos/share/${id}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch shared video details.');
      }

      setJob(data.job);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '12px' }}>
        <Loader2 className="animate-spin" size={24} color="var(--color-primary)" />
        <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>Loading Shared Video...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '16px', padding: '24px', textAlign: 'center' }}>
        <AlertTriangle size={48} color="#ef4444" />
        <h2 style={{ fontSize: '1.5rem', fontFamily: 'Outfit' }}>Video Not Found</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '400px' }}>{error}</p>
        <Link href="/" className="btn-primary" style={{ marginTop: '16px' }}>
          Back to AuraVideo
        </Link>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '80px 24px 40px',
      background: 'radial-gradient(circle at center, rgba(124, 58, 237, 0.05) 0%, transparent 70%)'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '720px',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)'
      }}>
        {/* Video Viewport */}
        <div style={{ 
          position: 'relative', 
          width: '100%', 
          aspectRatio: job.ratio === '9:16' ? '9/16' : job.ratio === '1:1' ? '1/1' : '16/9', 
          background: '#000', 
          maxHeight: '55vh',
          display: 'flex',
          justifyContent: 'center'
        }}>
          <video 
            src={job.videoUrl} 
            controls 
            autoPlay 
            loop 
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        {/* Video details & CTA */}
        <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={14} color="var(--color-primary)" />
              <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                Shared AI Generation
              </span>
            </div>
            
            <p style={{ fontSize: '1.1rem', fontStyle: 'italic', lineHeight: '1.4', fontWeight: '500' }}>
              "{job.prompt}"
            </p>
            
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Created by <strong>{job.user.name}</strong> • {job.ratio} • {job.duration}s
            </span>
          </div>

          <hr style={{ border: 'none', borderBottom: '1px solid rgba(255,255,255,0.06)' }} />

          {/* Action Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <a 
              href={job.videoUrl}
              download={`shared-video-${job.id}.mp4`}
              target="_blank"
              rel="noreferrer"
              className="btn-primary" 
              style={{ padding: '12px 20px', fontSize: '0.9rem' }}
            >
              <Download size={16} /> Download MP4
            </a>

            <Link href="/signup" className="btn-secondary" style={{ padding: '12px 20px', fontSize: '0.9rem', color: 'var(--color-secondary)', borderColor: 'rgba(6, 182, 212, 0.3)' }}>
              Create Your Own Video <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      {/* Brand Watermark footer */}
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '32px' }}>
        <div style={{
          background: 'var(--grad-primary)',
          width: '24px',
          height: '24px',
          borderRadius: 'var(--radius-sm)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Play size={10} color="#fff" fill="#fff" />
        </div>
        <span style={{
          fontSize: '0.95rem',
          fontFamily: 'Outfit',
          fontWeight: '800',
          background: 'var(--grad-accent)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          AURAVIDEO AI
        </span>
      </Link>
    </div>
  );
}
