'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { 
  Sparkles, Image as ImageIcon, Video, Film, Monitor, Clock, 
  Upload, Send, RefreshCw, Eye, Download, Share2, Clipboard, Loader2, Check
} from 'lucide-react';

export default function Dashboard() {
  const { user, token, refreshUser, API_URL } = useAuth();
  const router = useRouter();

  // Active generating tab
  const [activeTab, setActiveTab] = useState('text'); // 'text', 'image', or 'text-to-image'

  // Input states
  const [prompt, setPrompt] = useState('');
  const [ratio, setRatio] = useState('16:9');
  const [duration, setDuration] = useState('5');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const fileInputRef = useRef(null);

  // Status and logs
  const [jobs, setJobs] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [activeJobId, setActiveJobId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Selected video modal detail
  const [selectedJob, setSelectedJob] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!token && !localStorage.getItem('token')) {
      router.push('/login');
    } else {
      fetchHistory();
    }
  }, [token, router]);

  // Polling for pending/processing jobs
  useEffect(() => {
    const activeJobs = jobs.filter(j => j.status === 'PENDING' || j.status === 'PROCESSING');
    if (activeJobs.length > 0) {
      const interval = setInterval(() => {
        fetchHistory();
        refreshUser(); // Refresh credits in Header
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [jobs]);

  const fetchHistory = async () => {
    try {
      const currentToken = token || localStorage.getItem('token');
      const response = await fetch(`${API_URL}/videos/history`, {
        headers: {
          'Authorization': `Bearer ${currentToken}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs);
      }
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setGenerating(true);

    if (!prompt.trim()) {
      setError('Please provide a prompt describing the video.');
      setGenerating(false);
      return;
    }

    if (activeTab === 'image' && !imageFile) {
      setError('Please upload a source image for Image-to-Video generation.');
      setGenerating(false);
      return;
    }

    const currentToken = token || localStorage.getItem('token');

    try {
      const formData = new FormData();
      formData.append('prompt', prompt);
      formData.append('ratio', ratio);
      formData.append('duration', duration);
      formData.append('type', activeTab === 'text-to-image' ? 'TEXT_TO_IMAGE' : activeTab === 'image' ? 'IMAGE_TO_VIDEO' : 'TEXT_TO_VIDEO');
      
      if (activeTab === 'image' && imageFile) {
        formData.append('image', imageFile);
      }

      const response = await fetch(`${API_URL}/videos/generate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${currentToken}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to initiate video generation');
      }

      setSuccessMsg('Video task queued! Processing has started.');
      setPrompt('');
      setImageFile(null);
      setImagePreview('');
      fetchHistory();
      refreshUser();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleShare = (jobId) => {
    const shareUrl = `${window.location.origin}/share/${jobId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="main-container" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Workspace Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontFamily: 'Outfit' }}>AI Video Studio</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Create cinematic clips using state of the art models</p>
        </div>
        <button onClick={fetchHistory} className="btn-secondary" style={{ padding: '8px 12px' }}>
          <RefreshCw size={14} /> Refresh Gallery
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '32px',
        alignItems: 'start'
      }}>
        {/* Generation Form Control Panel */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Tab Selector */}
          <div style={{
            display: 'flex',
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid var(--border-glass)',
            padding: '4px',
            borderRadius: 'var(--radius-md)'
          }}>
            <button
              onClick={() => { setActiveTab('text'); setError(''); }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: activeTab === 'text' ? 'var(--grad-primary)' : 'transparent',
                color: activeTab === 'text' ? '#fff' : 'var(--text-muted)',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'var(--transition)'
              }}
            >
              <Video size={16} /> Text-to-Video
            </button>
            <button
              onClick={() => { setActiveTab('image'); setError(''); }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: activeTab === 'image' ? 'var(--grad-primary)' : 'transparent',
                color: activeTab === 'image' ? '#fff' : 'var(--text-muted)',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'var(--transition)'
              }}
            >
              <ImageIcon size={16} /> Image-to-Video
            </button>
            <button
              onClick={() => { setActiveTab('text-to-image'); setError(''); }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: activeTab === 'text-to-image' ? 'var(--grad-primary)' : 'transparent',
                color: activeTab === 'text-to-image' ? '#fff' : 'var(--text-muted)',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'var(--transition)'
              }}
            >
              <ImageIcon size={16} /> Text-to-Image
            </button>
          </div>

          {/* Image Drag & Drop (Only for Image-to-Video) */}
          {activeTab === 'image' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)' }}>Input Image Source</label>
              
              {imagePreview ? (
                <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-glass)' }}>
                  <img src={imagePreview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Upload Preview" />
                  <button 
                    onClick={() => { setImageFile(null); setImagePreview(''); }}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: 'rgba(239,68,68,0.85)',
                      color: '#fff',
                      border: 'none',
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      fontSize: '0.75rem'
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div 
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current.click()}
                  style={{
                    border: '2px dashed var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                    padding: '32px 16px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                    background: 'rgba(255,255,255,0.01)',
                    transition: 'var(--transition)'
                  }}
                  className="upload-dropzone"
                >
                  <Upload size={32} color="var(--text-dark)" />
                  <div style={{ fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--color-primary)', fontWeight: '600' }}>Click to upload</span> or drag and drop
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dark)' }}>PNG, JPG or WEBP (Max 10MB)</span>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageChange} 
                    accept="image/*" 
                    style={{ display: 'none' }} 
                  />
                </div>
              )}
            </div>
          )}

          {/* Prompt description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)' }}>
              Video Prompt Description
            </label>
            <textarea
              rows={4}
              placeholder={activeTab === 'text' 
                ? "Describe the video you want to generate. E.g. 'A slow cinematic pan of a gorgeous space station orbiting a blue planet, hyper-detailed, sci-fi'" 
                : activeTab === 'text-to-image'
                  ? "Describe the image you want to generate. E.g. 'A gorgeous space station orbiting a blue planet, hyper-detailed, sci-fi'"
                  : "Describe how you want to animate the image. E.g. 'Animate the waves crashing against the rocks with mist rising, slow motion, detailed'"
              }
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="glass-input"
              style={{ resize: 'none', width: '100%', fontFamily: 'inherit', fontSize: '0.9rem' }}
            />
          </div>

          {/* Aspect Ratio and Duration Controls */}
          <div style={{ display: 'grid', gridTemplateColumns: activeTab === 'text-to-image' ? '1fr' : '1fr 1fr', gap: '16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Monitor size={14} /> Aspect Ratio
              </label>
              <select 
                value={ratio} 
                onChange={(e) => setRatio(e.target.value)} 
                className="glass-input"
                style={{ width: '100%', background: 'var(--bg-secondary)', cursor: 'pointer' }}
              >
                <option value="16:9">16:9 (Landscape)</option>
                <option value="9:16">9:16 (Portrait/Reels)</option>
                <option value="1:1">1:1 (Square)</option>
              </select>
            </div>

            {activeTab !== 'text-to-image' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} /> Duration
                </label>
                <select 
                  value={duration} 
                  onChange={(e) => setDuration(e.target.value)} 
                  className="glass-input"
                  style={{ width: '100%', background: 'var(--bg-secondary)', cursor: 'pointer' }}
                >
                  <option value="5">5 Seconds</option>
                  <option value="10">10 Seconds (Pro)</option>
                </select>
              </div>
            )}
          </div>

          {/* Errors/Success alerts */}
          {error && <div style={{ color: '#ef4444', fontSize: '0.85rem' }}>⚠️ {error}</div>}
          {successMsg && <div style={{ color: '#10b981', fontSize: '0.85rem' }}>✅ {successMsg}</div>}

          {/* Generation trigger */}
          <button 
            onClick={handleGenerate} 
            disabled={generating || !prompt.trim() || (activeTab === 'image' && !imageFile)} 
            className="btn-primary" 
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {generating ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Enqueuing...
              </>
            ) : (
              <>
                <Send size={16} /> Generate {activeTab === 'text-to-image' ? 'Image' : 'Video'} (10 Credits)
              </>
            )}
          </button>
        </div>

        {/* Video Job Queue and Gallery List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h2 style={{ fontSize: '1.25rem', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Film size={18} color="var(--color-primary)" /> Job Queue & Gallery
          </h2>

          {jobs.length === 0 ? (
            <div className="glass-panel" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <Video size={40} color="var(--text-dark)" />
              <div style={{ fontSize: '0.95rem', fontWeight: '600' }}>No generations yet</div>
              <p style={{ fontSize: '0.85rem', maxWidth: '300px' }}>Input a prompt on the left panel to trigger your very first video generation!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {jobs.map((job) => {
                const isProcessing = job.status === 'PENDING' || job.status === 'PROCESSING';
                const isFailed = job.status === 'FAILED';

                return (
                  <div 
                    key={job.id} 
                    className="glass-panel" 
                    style={{ 
                      padding: '16px', 
                      display: 'grid', 
                      gridTemplateColumns: '80px 1fr auto', 
                      gap: '16px',
                      alignItems: 'center',
                      borderLeft: isProcessing 
                        ? '4px solid var(--color-primary)' 
                        : isFailed 
                        ? '4px solid #ef4444' 
                        : '1px solid var(--border-glass)'
                    }}
                  >
                    {/* Thumbnail box */}
                    <div style={{ 
                      aspectRatio: '1', 
                      borderRadius: 'var(--radius-sm)', 
                      background: '#000', 
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid rgba(255,255,255,0.05)'
                    }}>
                      {job.status === 'COMPLETED' ? (
                        job.type === 'TEXT_TO_IMAGE' ? (
                          <img src={job.videoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={job.prompt} />
                        ) : (
                          <video src={job.videoUrl} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        )
                      ) : isProcessing ? (
                        <Loader2 className="animate-spin" size={20} color="var(--color-primary)" />
                      ) : (
                        <div style={{ color: '#ef4444', fontSize: '0.7rem', fontWeight: 'bold' }}>FAILED</div>
                      )}
                    </div>

                    {/* Details */}
                    <div style={{ overflow: 'hidden' }}>
                      <p style={{ 
                        fontSize: '0.85rem', 
                        fontWeight: '600', 
                        whiteSpace: 'nowrap', 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis',
                        marginBottom: '4px'
                      }}>
                        {job.prompt}
                      </p>
                      
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="badge-neon" style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' }}>
                          {job.type === 'IMAGE_TO_VIDEO' ? 'Img-to-Vid' : job.type === 'TEXT_TO_IMAGE' ? 'Txt-to-Img' : 'Txt-to-Vid'}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dark)' }}>
                          {job.ratio} {job.type !== 'TEXT_TO_IMAGE' && `• ${job.duration}s`}
                        </span>
                      </div>
                    </div>

                    {/* Action */}
                    <div>
                      {job.status === 'COMPLETED' ? (
                        <button 
                          onClick={() => setSelectedJob(job)} 
                          className="btn-secondary" 
                          style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
                        >
                          <Eye size={14} />
                        </button>
                      ) : isProcessing ? (
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-primary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span className="animate-pulse">Rendering...</span>
                        </div>
                      ) : (
                        <button 
                          onClick={() => alert(`Error detail: ${job.error || 'Unknown failure'}`)}
                          className="btn-secondary" 
                          style={{ padding: '8px', borderRadius: 'var(--radius-sm)', color: '#ef4444' }}
                        >
                          Info
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Video Detail Modal Overlay */}
      {selectedJob && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          zIndex: 200,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px'
        }}>
          <div className="glass-panel" style={{
            width: '100%',
            maxWidth: '680px',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Video Viewport */}
            <div style={{ position: 'relative', width: '100%', aspectRatio: selectedJob.ratio === '9:16' ? '9/16' : selectedJob.ratio === '1:1' ? '1/1' : '16/9', background: '#000', maxHeight: '50vh', display: 'flex', justifyContent: 'center' }}>
              {selectedJob.type === 'TEXT_TO_IMAGE' ? (
                <img 
                  src={selectedJob.videoUrl} 
                  alt={selectedJob.prompt}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                />
              ) : (
                <video 
                  src={selectedJob.videoUrl} 
                  controls 
                  autoPlay 
                  loop
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                />
              )}
            </div>

            {/* Content Metadata */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--color-primary)', textTransform: 'uppercase' }}>Prompt used</span>
                <p style={{ fontSize: '0.95rem', lineHeight: '1.4', fontStyle: 'italic' }}>
                  "{selectedJob.prompt}"
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-dark)' }}>
                  Generated on {new Date(selectedJob.createdAt).toLocaleDateString()}
                </span>
                
                {/* Operations */}
                <div style={{ display: 'flex', gap: '12px' }}>
                  <a 
                    href={selectedJob.videoUrl} 
                    download={selectedJob.type === 'TEXT_TO_IMAGE' ? `aura-image-${selectedJob.id}.png` : `aura-video-${selectedJob.id}.mp4`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary" 
                    style={{ padding: '10px 16px', fontSize: '0.85rem' }}
                  >
                    <Download size={14} /> {selectedJob.type === 'TEXT_TO_IMAGE' ? 'Download Image' : 'Download MP4'}
                  </a>
                  
                  <button 
                    onClick={() => handleShare(selectedJob.id)} 
                    className="btn-secondary" 
                    style={{ padding: '10px 16px', fontSize: '0.85rem' }}
                  >
                    {copiedLink ? <Check size={14} color="#10b981" /> : <Share2 size={14} />}
                    {copiedLink ? 'Copied URL!' : 'Share Video'}
                  </button>

                  <button 
                    onClick={() => setSelectedJob(null)} 
                    className="btn-secondary" 
                    style={{ padding: '10px 16px', fontSize: '0.85rem' }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .upload-dropzone:hover {
          border-color: var(--border-glass-focus) !important;
          background: rgba(255, 255, 255, 0.03) !important;
        }
      `}</style>
    </div>
  );
}
