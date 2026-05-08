'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';

interface Template {
  id: string;
  name: string;
  description: string | null;
  backgroundImageUrl: string | null;
  pageOrientation: string;
  isActive: boolean;
  createdAt: string;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const data = await api.get('/api/templates');
      setTemplates(data.templates || []);
    } catch (err) {
      console.error('Failed to load templates:', err);
    } finally {
      setLoading(false);
    }
  };

  const createTemplate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await api.post('/api/templates', { name: newName });
      setNewName('');
      setShowModal(false);
      loadTemplates();
    } catch (err) {
      console.error('Failed to create template:', err);
    } finally {
      setCreating(false);
    }
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm('Hapus template ini?')) return;
    try {
      await api.delete(`/api/templates/${id}`);
      loadTemplates();
    } catch (err) {
      console.error('Failed to delete template:', err);
    }
  };

  return (
    <div className="page-content animate-fadeIn">
      <div className="page-header">
        <div>
          <h1>Template Ijazah</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            Kelola desain template ijazah
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Buat Template
        </button>
      </div>

      {loading ? (
        <div className="empty-state animate-pulse">
          <p>Memuat template...</p>
        </div>
      ) : templates.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🎨</div>
            <h3>Belum Ada Template</h3>
            <p>Buat template ijazah pertama Anda dengan visual editor</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              + Buat Template Baru
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {templates.map((t) => (
            <div key={t.id} className="card" style={{ overflow: 'hidden' }}>
              {/* Preview area */}
              <div style={{
                height: '160px',
                background: t.backgroundImageUrl
                  ? `url(${t.backgroundImageUrl}) center/cover`
                  : 'linear-gradient(135deg, var(--primary-100), var(--primary-50))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary-400)',
                fontSize: '3rem',
              }}>
                {!t.backgroundImageUrl && '📜'}
              </div>
              <div className="card-body">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <h4>{t.name}</h4>
                  <span className={`badge ${t.isActive ? 'badge-success' : 'badge-warning'}`}>
                    {t.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                  {t.description || 'Belum ada deskripsi'}
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Link href={`/dashboard/templates/${t.id}/editor`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                    ✏️ Edit Desain
                  </Link>
                  <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteTemplate(t.id)} title="Hapus">
                    🗑
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px',
        }} onClick={() => setShowModal(false)}>
          <div className="card animate-fadeIn" style={{ maxWidth: '440px', width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3>Buat Template Baru</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Nama Template</label>
                <input
                  className="form-input"
                  placeholder="contoh: Ijazah TK 2025/2026"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="card-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={createTemplate} disabled={creating || !newName.trim()}>
                {creating ? 'Membuat...' : 'Buat Template'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
