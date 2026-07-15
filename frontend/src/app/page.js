'use client';

import React from 'react';
import Link from 'next/link';
import { Play, Sparkles, Image as ImageIcon, Share2, Shield, ArrowRight } from 'lucide-react';
import { useAuth } from './context/AuthContext';

export default function Home() {
  const { user } = useAuth();

  // Stock loops representing generated AI results
  const DEMO_VIDEOS = [
    {
      prompt: "A futuristic cyberpunk train arriving at a neon station, 3d render, raytracing, unreal engine 5",
      url: "https://assets.mixkit.co/videos/preview/mixkit-futuristic-subway-station-with-neon-lights-43950-large.mp4"
    },
    {
      prompt: "Flying cars passing between massive glass skyscrapers in a space city, high detail cinematic, 8k",
      url: "https://assets.mixkit.co/videos/preview/mixkit-animation-of-a-futuristic-city-with-flying-vehicles-44024-large.mp4"
    },
    {
      prompt: "A mystical deep forest covered in low fog with floating blue geometric pyramids, fantasy style",
      url: "https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-a-foggy-forest-with-geometric-shapes-44031-large.mp4"
    }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Hero Section */}
      <section style={{
        padding: '160px 24px 80px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative'
      }}>
        {/* Glow behind hero */}
        <div className="animate-glow" style={{
          position: 'absolute',
          top: '10%',
          width: '300px',
          height: '300px',
          borderRadius: '999px',
          background: 'var(--color-primary-glow)',
          filter: 'blur(100px)',
          zIndex: -1
        }} />

        <div className="badge-neon" style={{ marginBottom: '24px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={12} />
          <span>Powered by State-of-the-Art Video Models</span>
        </div>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
          lineHeight: '1.1',
          maxWidth: '900px',
          marginBottom: '24px',
          fontWeight: '800',
          background: 'linear-gradient(to right, #ffffff, #c084fc, #818cf8)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Transform Your Ideas Into Stunning AI Videos
        </h1>

        <p style={{
          fontSize: 'clamp(1rem, 2vw, 1.25rem)',
          color: 'var(--text-muted)',
          maxWidth: '650px',
          marginBottom: '40px',
          lineHeight: '1.6'
        }}>
          Generate cinematic prompt-to-video or upload images to initiate stunning transitions. Get started instantly with 50 free credits. No credit card required.
        </p>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link href={user ? "/dashboard" : "/signup"} className="btn-primary" style={{ fontSize: '1rem', padding: '14px 32px' }}>
            {user ? 'Enter Workspace' : 'Start Creating for Free'}
            <ArrowRight size={18} />
          </Link>
          <Link href="/pricing" className="btn-secondary" style={{ fontSize: '1rem', padding: '14px 32px' }}>
            View Plans
          </Link>
        </div>
      </section>

      {/* Video Showcase Section */}
      <section style={{ maxWidth: '1200px', margin: '0 auto 100px', width: '100%', padding: '0 24px' }}>
        <h2 style={{
          fontSize: '2rem',
          fontFamily: 'Outfit',
          textAlign: 'center',
          marginBottom: '16px'
        }}>
          Cinematic Showcase
        </h2>
        <p style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          marginBottom: '48px'
        }}>
          Hover or play the videos to see the AI models in action
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '32px'
        }}>
          {DEMO_VIDEOS.map((video, idx) => (
            <div key={idx} className="glass-panel" style={{
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#000' }}>
                <video 
                  src={video.url}
                  autoPlay
                  loop
                  muted
                  playsInline
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={14} color="var(--color-primary)" />
                  <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                    Prompt input
                  </span>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', fontStyle: 'italic', lineHeight: '1.4' }}>
                  "{video.prompt}"
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section style={{ 
        background: 'rgba(255, 255, 255, 0.01)', 
        borderTop: '1px solid rgba(255, 255, 255, 0.03)', 
        borderBottom: '1px solid rgba(255, 255, 255, 0.03)', 
        padding: '100px 24px'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
          <h2 style={{ fontSize: '2.25rem', textAlign: 'center', marginBottom: '48px', fontFamily: 'Outfit' }}>
            Production-Ready Features
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '32px'
          }}>
            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                background: 'rgba(139, 92, 246, 0.1)',
                width: '48px',
                height: '48px',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#8b5cf6'
              }}>
                <Play size={24} fill="#8b5cf6" />
              </div>
              <h3 style={{ fontSize: '1.25rem' }}>Prompt-To-Video</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.5' }}>
                Write detailed prompts describing settings, movement, and camera directions, and watch them render to life.
              </p>
            </div>

            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                background: 'rgba(6, 182, 212, 0.1)',
                width: '48px',
                height: '48px',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#06b6d4'
              }}>
                <ImageIcon size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem' }}>Image-To-Video</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.5' }}>
                Upload source images and specify descriptions. The model interpolates and generates dynamic cinematic panning/motions.
              </p>
            </div>

            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                background: 'rgba(236, 72, 153, 0.1)',
                width: '48px',
                height: '48px',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ec4899'
              }}>
                <Share2 size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem' }}>Download & Share</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.5' }}>
                Export your clips in high-definition formats or copy shareable web links to showcase your creation directly.
              </p>
            </div>

            <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                background: 'rgba(16, 185, 129, 0.1)',
                width: '48px',
                height: '48px',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10b981'
              }}>
                <Shield size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem' }}>Admin Configuration</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.5' }}>
                Full system management dashboard to adjust user accounts, monitor credits, and toggle model settings instantly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        marginTop: 'auto',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        padding: '32px 24px',
        textAlign: 'center',
        color: 'var(--text-dark)',
        fontSize: '0.85rem'
      }}>
        <p>© 2026 AuraVideo AI. All rights reserved. Created for premium video production.</p>
      </footer>
    </div>
  );
}
