'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { Coins, Check, Zap, CreditCard, Award, Sparkles, Loader2 } from 'lucide-react';

export default function Pricing() {
  const { user, token, refreshUser, API_URL } = useAuth();
  const router = useRouter();

  const [loadingPlan, setLoadingPlan] = useState(null);
  const [purchaseType, setPurchaseType] = useState('mock'); // 'mock' or 'stripe'
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const plans = [
    {
      id: 'basic',
      name: 'Starter Pack',
      price: '$9.99',
      credits: 100,
      description: 'Perfect for testing video generation prompts.',
      icon: <Zap size={22} color="var(--color-secondary)" />,
      features: [
        '100 Video generation credits',
        'Text-to-Video generation mode',
        'Image-to-Video generation mode',
        'Standard 5 second rendering',
        'Download & share files anytime'
      ]
    },
    {
      id: 'pro',
      name: 'Creator Pro',
      price: '$19.99',
      credits: 250,
      description: 'Ideal for frequent content creators and editors.',
      icon: <Sparkles size={22} color="#a855f7" />,
      popular: true,
      features: [
        '250 Video generation credits',
        'Prioritized rendering queues',
        'Unlock longer 10s video durations',
        'Full HD video aspect choices',
        'Premium stock loops fallbacks',
        'Download & share files anytime'
      ]
    },
    {
      id: 'mega',
      name: 'Studio Bundle',
      price: '$49.99',
      credits: 700,
      description: 'Bulk credits package for full design studios.',
      icon: <Award size={22} color="#fbbf24" />,
      features: [
        '700 Video generation credits',
        'Ultra priority rendering speed',
        'Unlock longer 10s video durations',
        'All present aspect ratios',
        'Dedicated admin priority supports',
        'Download & share files anytime'
      ]
    }
  ];

  const handlePurchase = async (planId) => {
    setError('');
    setSuccess('');
    setLoadingPlan(planId);

    const currentToken = token || localStorage.getItem('token');
    if (!currentToken) {
      router.push('/login');
      return;
    }

    try {
      if (purchaseType === 'mock') {
        // Trigger Mock Purchase for instant credit add
        const response = await fetch(`${API_URL}/payments/mock-purchase`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentToken}`
          },
          body: JSON.stringify({ planId })
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Mock purchase failed');
        }

        setSuccess(data.message);
        refreshUser();
      } else {
        // Stripe Purchase
        const response = await fetch(`${API_URL}/payments/checkout-session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentToken}`
          },
          body: JSON.stringify({ planId })
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to create Stripe session');
        }

        if (data.url) {
          // Redirect to Stripe checkout page
          window.location.href = data.url;
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="main-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '32px' }}>
      {/* Title */}
      <div style={{ textAlign: 'center', maxWidth: '600px' }}>
        <h1 style={{ fontSize: '2.5rem', fontFamily: 'Outfit', marginBottom: '12px' }}>Choose Your Credits Plan</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Buy credits to generate videos. Every rendering costs 10 credits. Start immediately or select your purchase gateway below.
        </p>
      </div>

      {/* Gateway selector toggle */}
      <div className="glass-panel" style={{
        display: 'flex',
        padding: '6px',
        borderRadius: 'var(--radius-md)',
        maxWidth: '360px',
        width: '100%',
        gap: '4px'
      }}>
        <button
          onClick={() => setPurchaseType('mock')}
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: purchaseType === 'mock' ? 'var(--grad-primary)' : 'transparent',
            color: purchaseType === 'mock' ? '#fff' : 'var(--text-muted)',
            fontWeight: '600',
            cursor: 'pointer',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'var(--transition)'
          }}
        >
          <Coins size={14} /> Mock Gateway (Instant)
        </button>
        <button
          onClick={() => setPurchaseType('stripe')}
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: purchaseType === 'stripe' ? 'var(--grad-primary)' : 'transparent',
            color: purchaseType === 'stripe' ? '#fff' : 'var(--text-muted)',
            fontWeight: '600',
            cursor: 'pointer',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'var(--transition)'
          }}
        >
          <CreditCard size={14} /> Stripe Checkout
        </button>
      </div>

      {/* Messages */}
      {error && <div style={{ color: '#ef4444', fontSize: '0.9rem', maxWidth: '400px', textAlign: 'center' }}>⚠️ {error}</div>}
      {success && <div style={{ color: '#10b981', fontSize: '0.9rem', fontWeight: 'bold' }}>✅ {success}</div>}

      {/* Plans display grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '32px',
        width: '100%',
        maxWidth: '1050px',
        marginTop: '16px'
      }}>
        {plans.map((plan) => (
          <div 
            key={plan.id} 
            className="glass-panel" 
            style={{ 
              padding: '40px 32px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '24px',
              position: 'relative',
              border: plan.popular ? '2px solid var(--color-primary)' : '1px solid var(--border-glass)',
              boxShadow: plan.popular ? '0 0 25px rgba(124, 58, 237, 0.15)' : 'var(--shadow-card)'
            }}
          >
            {plan.popular && (
              <span className="badge-neon" style={{
                position: 'absolute',
                top: '-12px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'var(--grad-primary)',
                color: '#fff',
                borderColor: 'var(--color-primary)',
                padding: '4px 12px'
              }}>
                Most Popular
              </span>
            )}

            {/* Plan title details */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
              <div>
                <h3 style={{ fontSize: '1.5rem', fontFamily: 'Outfit' }}>{plan.name}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>{plan.description}</p>
              </div>
              <div style={{
                background: 'rgba(255,255,255,0.03)',
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid rgba(255,255,255,0.05)'
              }}>
                {plan.icon}
              </div>
            </div>

            {/* Price detail */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ fontSize: '2.5rem', fontWeight: '800', fontFamily: 'Outfit' }}>{plan.price}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>/ one-time</span>
            </div>

            <div style={{
              background: 'rgba(139, 92, 246, 0.05)',
              border: '1px solid rgba(139, 92, 246, 0.15)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              color: '#8b5cf6',
              fontWeight: '700',
              fontSize: '0.9rem'
            }}>
              <Coins size={16} />
              <span>Grants {plan.credits} Credits (~{Math.round(plan.credits / 10)} videos)</span>
            </div>

            {/* Features List */}
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
              {plan.features.map((feature, idx) => (
                <li key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  <Check size={16} color="var(--color-secondary)" style={{ flexShrink: 0 }} />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {/* Checkout Action Button */}
            <button 
              onClick={() => handlePurchase(plan.id)}
              disabled={loadingPlan !== null}
              className="btn-primary" 
              style={{ 
                width: '100%', 
                justifyContent: 'center', 
                background: plan.popular ? 'var(--grad-primary)' : 'rgba(255,255,255,0.03)',
                border: plan.popular ? 'none' : '1px solid var(--border-glass)',
                boxShadow: plan.popular ? 'var(--shadow-glow)' : 'none'
              }}
            >
              {loadingPlan === plan.id ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Connecting...
                </>
              ) : (
                <>
                  Get Started
                </>
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
