'use client';

import { useEffect, useState, FormEvent } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';

export default function SettingsPage() {
  const { tenant } = useAuthStore();
  const [form, setForm] = useState({
    name: '', npsn: '', address: '', phone: '', email: '', headMasterName: '', headMasterNip: '', logoUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await api.get('/api/tenants/profile');
      const t = data.tenant;
      setForm({
        name: t.name || '',
        npsn: t.npsn || '',
        address: t.address || '',
        phone: t.phone || '',
        email: t.email || '',
        headMasterName: t.headMasterName || '',
        headMasterNip: t.headMasterNip || '',
        logoUrl: t.logoUrl || '',
      });
    } catch {
      console.error('Failed to load profile');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await api.put('/api/tenants/profile', form);
      setMessage('Profil berhasil diperbarui!');
    } catch {
      setMessage('Gagal menyimpan profil');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('logo', file);

    setSaving(true);
    setMessage('');
    try {
      const data = await api.post('/api/tenants/profile/logo', formData);
      setForm((current) => ({ ...current, logoUrl: data.tenant.logoUrl || '' }));
      setMessage('Logo berhasil diupload!');
    } catch {
      setMessage('Gagal upload logo');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-content animate-fadeIn">
      <div className="page-header">
        <div>
          <h1>Profil Sekolah</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            Kelola informasi sekolah Anda
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '640px' }}>
        <form onSubmit={handleSubmit}>
          <div className="card-body">
            {message && (
              <div style={{
                padding: '12px 16px',
                background: message.includes('berhasil') ? 'var(--success-50)' : 'var(--error-50)',
                color: message.includes('berhasil') ? 'var(--success-600)' : 'var(--error-600)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.875rem',
                marginBottom: '20px',
              }}>
                {message}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Logo Sekolah</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '72px',
                  height: '72px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--gray-50)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}>
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="Logo sekolah" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Logo</span>
                  )}
                </div>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  Upload Logo
                  <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Nama Sekolah</label>
              <input name="name" className="form-input" value={form.name} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label className="form-label">NPSN</label>
              <input name="npsn" className="form-input" value={form.npsn} onChange={handleChange} placeholder="Nomor Pokok Sekolah Nasional" />
            </div>

            <div className="form-group">
              <label className="form-label">Alamat</label>
              <textarea name="address" className="form-textarea" value={form.address} onChange={handleChange} rows={3} style={{ resize: 'vertical' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Telepon</label>
                <input name="phone" className="form-input" value={form.phone} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Sekolah</label>
                <input name="email" type="email" className="form-input" value={form.email} onChange={handleChange} />
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '24px 0' }} />

            <div className="form-group">
              <label className="form-label">Nama Kepala Sekolah</label>
              <input name="headMasterName" className="form-input" value={form.headMasterName} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label className="form-label">NIP Kepala Sekolah</label>
              <input name="headMasterNip" className="form-input" value={form.headMasterNip} onChange={handleChange} />
            </div>
          </div>

          <div className="card-footer">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Menyimpan...' : '💾 Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
