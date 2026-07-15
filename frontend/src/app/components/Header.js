'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { Play, LogOut, Shield, Coins, Layers } from 'lucide-react';

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="glass-panel" style={{
      position: 'fixed',
      top: '16px',
      left: '16px',
      right: '16px',
      height: '64px',
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      borderRadius: 'var(--radius-md)'
    }}>
      {/* Brand logo */}
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{
          background: 'var(--grad-primary)',
          width: '32px',
          height: '32px',
          borderRadius: 'var(--radius-sm)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-glow)'
        }}>
          <Play size={16} color="#fff" fill="#fff" />
        </div>
        <span style={{
          fontSize: '1.25rem',
          fontFamily: 'Outfit',
          fontWeight: '800',
          background: 'var(--grad-accent)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          AURAVIDEO
        </span>
      </Link>

      {/* Nav items */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        {user && (
          <Link href="/dashboard" className="nav-link" style={{ 
            fontSize: '0.9rem', 
            fontWeight: '600',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <Layers size={16} /> Workspace
          </Link>
        )}
        <Link href="/pricing" className="nav-link" style={{ 
          fontSize: '0.9rem', 
          fontWeight: '600',
          color: 'var(--text-muted)'
        }}>
          Pricing
        </Link>
        {user && user.role === 'ADMIN' && (
          <Link href="/admin" className="nav-link" style={{ 
            fontSize: '0.9rem', 
            fontWeight: '600',
            color: 'var(--color-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <Shield size={16} /> Admin Panel
          </Link>
        )}
      </nav>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {user ? (
          <>
            <div className="badge-neon" style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              borderColor: 'rgba(139, 92, 246, 0.3)',
              background: 'rgba(139, 92, 246, 0.08)',
              color: '#8b5cf6',
              padding: '6px 12px'
            }}>
              <Coins size={14} />
              <span>{user.credits} Credits</span>
            </div>
            
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Hi, <strong>{user.name.split(' ')[0]}</strong>
            </span>
            
            <button 
              onClick={logout} 
              className="btn-secondary" 
              style={{ padding: '8px 12px', fontSize: '0.85rem', borderRadius: 'var(--radius-sm)' }}
            >
              <LogOut size={14} />
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="nav-link" style={{ fontSize: '0.9rem', fontWeight: '600' }}>
              Sign In
            </Link>
            <Link href="/signup" className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', borderRadius: 'var(--radius-sm)' }}>
              Get Started
            </Link>
          </>
        )}
      </div>

      <style jsx>{`
        .nav-link {
          transition: var(--transition);
        }
        .nav-link:hover {
          color: var(--text-main) !important;
        }
      `}</style>
    </header>
  );
}
