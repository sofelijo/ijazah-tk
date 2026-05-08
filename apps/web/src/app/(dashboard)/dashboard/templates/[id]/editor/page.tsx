'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { AlignCenter, AlignLeft, AlignRight, Image as ImageIcon, QrCode } from 'lucide-react';
import api from '@/lib/api';

// Dynamically import Konva (no SSR)
const KonvaEditor = dynamic(() => import('@/components/editor/KonvaEditor'), { ssr: false });

const TEMPLATE_VARIABLES = [
  { variable: 'nama_siswa', label: 'Nama Siswa', sample: 'Ahmad Rizky Pratama' },
  { variable: 'nisn', label: 'NISN', sample: '3001234001' },
  { variable: 'nis', label: 'NIS', sample: '001' },
  { variable: 'tempat_lahir', label: 'Tempat Lahir', sample: 'Jakarta' },
  { variable: 'tanggal_lahir', label: 'Tanggal Lahir', sample: '15 Maret 2019' },
  { variable: 'jenis_kelamin', label: 'Jenis Kelamin', sample: 'Laki-laki' },
  { variable: 'nama_orang_tua', label: 'Nama Orang Tua', sample: 'Budi Pratama' },
  { variable: 'tahun_ajaran', label: 'Tahun Ajaran', sample: '2025/2026' },
  { variable: 'kelas', label: 'Kelas', sample: 'B1' },
  { variable: 'nama_sekolah', label: 'Nama Sekolah', sample: 'TK Harapan Bangsa' },
  { variable: 'kepala_sekolah', label: 'Kepala Sekolah', sample: 'Ibu Sri Wahyuni, S.Pd' },
  { variable: 'nomor_ijazah', label: 'Nomor Ijazah', sample: 'TK.01/2026/001' },
  { variable: 'tanggal_terbit', label: 'Tanggal Terbit', sample: '20 Juni 2026' },
];

const ALIGNMENT_OPTIONS = [
  { value: 'left', label: 'Kiri', Icon: AlignLeft },
  { value: 'center', label: 'Tengah', Icon: AlignCenter },
  { value: 'right', label: 'Kanan', Icon: AlignRight },
] as const;

interface FieldConfig {
  id: string;
  type?: string;
  variable: string;
  label: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  imageUrl?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontColor: string;
  textAlign: string;
  maxWidth: number;
  rotation: number;
}

export default function TemplateEditorPage() {
  const params = useParams();
  const router = useRouter();
  const templateId = params.id as string;

  const [template, setTemplate] = useState<any>(null);
  const [templateName, setTemplateName] = useState('');
  const [fields, setFields] = useState<any[]>([]);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTemplate();
  }, [templateId]);

  const loadTemplate = async () => {
    try {
      const data = await api.get(`/api/templates/${templateId}`);
      setTemplate(data.template);
      setTemplateName(data.template.name || '');
      setBackgroundUrl(data.template.backgroundImageUrl);
      setFields(data.template.fieldsConfig || []);
      setOrientation(data.template.pageOrientation || 'landscape');
      const profile = await api.get('/api/tenants/profile');
      setLogoUrl(profile.tenant.logoUrl || null);
    } catch {
      router.push('/dashboard/templates');
    } finally {
      setLoading(false);
    }
  };

  const addField = (variable: typeof TEMPLATE_VARIABLES[number]) => {
    const newField = {
      id: `field_${Date.now()}`,
      type: 'text',
      variable: variable.variable,
      label: variable.label,
      x: orientation === 'landscape' ? 400 : 300,
      y: orientation === 'landscape' ? 300 : 400,
      fontFamily: 'Times New Roman',
      fontSize: 20,
      fontWeight: 'normal',
      fontColor: '#000000',
      textAlign: 'center',
      maxWidth: 300,
      rotation: 0,
    };
    setFields([...fields, newField]);
    setSelectedField(newField.id);
  };

  const toggleBorder = () => {
    const hasBorder = fields.some(f => f.type === 'border');
    if (hasBorder) {
      setFields(fields.filter(f => f.type !== 'border'));
    } else {
      setFields([...fields, {
        id: `border_${Date.now()}`,
        type: 'border',
        variable: '',
        label: 'Border',
        x: 0, y: 0,
        fontFamily: '', fontSize: 0, fontWeight: '', fontColor: '#1e3a8a', textAlign: '', maxWidth: 0, rotation: 0,
        padding: 30
      } as any]);
    }
  };

  const addLogo = () => {
    if (!logoUrl) {
      alert('Upload logo sekolah dulu di menu Profil Sekolah');
      return;
    }

    const newField = {
      id: `logo_${Date.now()}`,
      type: 'image',
      variable: 'logo_sekolah',
      label: 'Logo Sekolah',
      x: orientation === 'landscape' ? 350 : 240,
      y: 80,
      width: 90,
      height: 90,
      imageUrl: logoUrl,
      fontFamily: '',
      fontSize: 0,
      fontWeight: '',
      fontColor: '#000000',
      textAlign: 'left',
      maxWidth: 0,
      rotation: 0,
    };

    setFields([...fields, newField]);
    setSelectedField(newField.id);
  };

  const addQrCode = () => {
    const existingQr = fields.find((field) => field.type === 'qrcode');
    if (existingQr) {
      setSelectedField(existingQr.id);
      return;
    }

    const newField = {
      id: `qrcode_${Date.now()}`,
      type: 'qrcode',
      variable: 'qr_verifikasi',
      label: 'QR Verifikasi',
      x: orientation === 'landscape' ? 660 : 420,
      y: orientation === 'landscape' ? 420 : 660,
      width: 100,
      height: 100,
      fontFamily: '',
      fontSize: 0,
      fontWeight: '',
      fontColor: '#000000',
      textAlign: 'left',
      maxWidth: 0,
      rotation: 0,
    };

    setFields([...fields, newField]);
    setSelectedField(newField.id);
  };

  const updateField = (id: string, updates: Partial<FieldConfig>) => {
    setFields(fields.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const removeField = (id: string) => {
    setFields(fields.filter((f) => f.id !== id));
    if (selectedField === id) setSelectedField(null);
  };

  const saveTemplate = async () => {
    const name = templateName.trim();
    if (!name) {
      alert('Nama desain wajib diisi');
      return;
    }

    setSaving(true);
    try {
      const data = await api.put(`/api/templates/${templateId}`, {
        name,
        fieldsConfig: fields,
        pageOrientation: orientation,
      });
      setTemplate(data.template);
      setTemplateName(data.template.name || name);
      alert('Template berhasil disimpan!');
    } catch (err) {
      alert('Gagal menyimpan template');
    } finally {
      setSaving(false);
    }
  };

  const handleBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('background', file);

    try {
      const data = await api.post(`/api/templates/${templateId}/background`, formData);
      setBackgroundUrl(data.template.backgroundImageUrl);
    } catch {
      alert('Gagal upload background');
    }
  };

  const selected = fields.find((f) => f.id === selectedField);

  if (loading) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p className="animate-pulse" style={{ color: 'var(--text-muted)' }}>Memuat editor...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 0px)', overflow: 'hidden' }}>
      {/* Left Panel - Variables */}
      <div style={{
        width: '240px',
        background: 'var(--bg-card)',
        borderRight: '1px solid var(--border-color)',
        overflowY: 'auto',
        flexShrink: 0,
      }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => router.back()} style={{ marginBottom: '12px' }}>
            ← Kembali
          </button>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Nama Desain</label>
            <input
              className="form-input"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Nama desain template"
            />
          </div>
        </div>

        <div style={{ padding: '12px' }}>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', padding: '0 4px' }}>
            Variabel Tersedia
          </div>
          {TEMPLATE_VARIABLES.map((v) => {
            const isAdded = fields.some((f) => f.variable === v.variable);
            return (
              <button
                key={v.variable}
                onClick={() => !isAdded && addField(v)}
                disabled={isAdded}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 10px',
                  fontSize: '0.8125rem',
                  background: isAdded ? 'var(--gray-100)' : 'transparent',
                  border: '1px solid transparent',
                  borderRadius: 'var(--radius-sm)',
                  cursor: isAdded ? 'default' : 'pointer',
                  color: isAdded ? 'var(--text-muted)' : 'var(--text-primary)',
                  marginBottom: '2px',
                  transition: 'all var(--transition-fast)',
                  fontFamily: 'var(--font-sans)',
                }}
                onMouseEnter={(e) => { if (!isAdded) (e.target as any).style.background = 'var(--primary-50)'; }}
                onMouseLeave={(e) => { if (!isAdded) (e.target as any).style.background = 'transparent'; }}
              >
                <span style={{ fontWeight: 600 }}>{`{{${v.variable}}}`}</span>
                <br />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ padding: '12px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Background
          </div>
          <label className="btn btn-secondary btn-sm" style={{ width: '100%', cursor: 'pointer' }}>
            📷 Upload Gambar
            <input type="file" accept="image/*" onChange={handleBackgroundUpload} style={{ display: 'none' }} />
          </label>
        </div>

        <div style={{ padding: '12px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Logo Sekolah
          </div>
          <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={addLogo} disabled={!logoUrl}>
            <ImageIcon size={16} />
            Tambah Logo
          </button>
          {!logoUrl && (
            <p style={{ marginTop: '8px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Upload logo di Profil Sekolah.
            </p>
          )}
        </div>

        <div style={{ padding: '12px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
            QR Verifikasi
          </div>
          <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={addQrCode}>
            <QrCode size={16} />
            {fields.some((field) => field.type === 'qrcode') ? 'Pilih QR' : 'Tambah QR'}
          </button>
        </div>
      </div>

      {/* Center - Canvas */}
      <div style={{ flex: 1, background: 'var(--gray-200)', overflow: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <KonvaEditor
          fields={fields}
          backgroundUrl={backgroundUrl}
          selectedField={selectedField}
          onSelect={setSelectedField}
          onFieldMove={(id, x, y) => updateField(id, { x, y })}
          onFieldUpdate={updateField}
          templateVariables={TEMPLATE_VARIABLES}
          orientation={orientation}
        />
      </div>

      {/* Right Panel - Properties */}
      <div style={{
        width: '280px',
        background: 'var(--bg-card)',
        borderLeft: '1px solid var(--border-color)',
        overflowY: 'auto',
        flexShrink: 0,
      }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '8px' }}>
          <button className="btn btn-primary btn-sm" onClick={saveTemplate} disabled={saving} style={{ flex: 1 }}>
            {saving ? 'Menyimpan...' : '💾 Simpan'}
          </button>
        </div>

        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
          <h4 style={{ fontSize: '0.875rem', marginBottom: '16px', fontWeight: 600 }}>Pengaturan Kertas</h4>
          <div className="form-group">
            <label className="form-label">Orientasi</label>
            <select className="form-select" value={orientation} onChange={(e) => setOrientation(e.target.value as any)}>
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
          <button className="btn btn-secondary btn-sm" style={{ width: '100%', marginTop: '8px' }} onClick={toggleBorder}>
            {fields.some(f => f.type === 'border') ? '🗑 Hapus Border Default' : '🔲 Tambah Border Garis'}
          </button>
        </div>

        {selected && (selected.type === 'image' || selected.type === 'qrcode') ? (
          <div style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '0.875rem', marginBottom: '16px' }}>
              Properti: {selected.label}
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div className="form-group">
                <label className="form-label">X</label>
                <input type="number" className="form-input" value={Math.round(selected.x)} onChange={(e) => updateField(selected.id, { x: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label">Y</label>
                <input type="number" className="form-input" value={Math.round(selected.y)} onChange={(e) => updateField(selected.id, { y: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lebar</label>
                <input type="number" className="form-input" value={Math.round(selected.width || 90)} onChange={(e) => updateField(selected.id, { width: Math.max(10, parseInt(e.target.value) || 10) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tinggi</label>
                <input type="number" className="form-input" value={Math.round(selected.height || 90)} onChange={(e) => updateField(selected.id, { height: Math.max(10, parseInt(e.target.value) || 10) })} />
              </div>
            </div>

            <button className="btn btn-danger btn-sm" onClick={() => removeField(selected.id)} style={{ width: '100%', marginTop: '12px' }}>
              {selected.type === 'qrcode' ? 'Hapus QR' : 'Hapus Logo'}
            </button>
          </div>
        ) : selected && selected.type !== 'border' ? (
          <div style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '0.875rem', marginBottom: '16px' }}>
              Properti: {selected.label}
            </h4>

            <div className="form-group">
              <label className="form-label">Font Family</label>
              <select className="form-select" value={selected.fontFamily} onChange={(e) => updateField(selected.id, { fontFamily: e.target.value })}>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Arial">Arial</option>
                <option value="Helvetica">Helvetica</option>
                <option value="Georgia">Georgia</option>
                <option value="Courier New">Courier New</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Ukuran Font ({selected.fontSize}px)</label>
              <input type="range" min="8" max="72" value={selected.fontSize} onChange={(e) => updateField(selected.id, { fontSize: parseInt(e.target.value) })} style={{ width: '100%' }} />
            </div>

            <div className="form-group">
              <label className="form-label">Tebal</label>
              <select className="form-select" value={selected.fontWeight} onChange={(e) => updateField(selected.id, { fontWeight: e.target.value })}>
                <option value="normal">Normal</option>
                <option value="bold">Bold</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Warna</label>
              <input type="color" value={selected.fontColor} onChange={(e) => updateField(selected.id, { fontColor: e.target.value })} style={{ width: '100%', height: '36px', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }} />
            </div>

            <div className="form-group">
              <label className="form-label">Perataan</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                {ALIGNMENT_OPTIONS.map(({ value, label, Icon }) => {
                  const active = selected.textAlign === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      title={`Rata ${label}`}
                      aria-label={`Rata ${label}`}
                      onClick={() => updateField(selected.id, { textAlign: value })}
                      style={{
                        height: '38px',
                        border: `1px solid ${active ? 'var(--primary-500)' : 'var(--border-color)'}`,
                        borderRadius: 'var(--radius-sm)',
                        background: active ? 'var(--primary-50)' : 'var(--bg-card)',
                        color: active ? 'var(--primary-700)' : 'var(--text-secondary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Icon size={18} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Lebar Area Teks ({Math.round(selected.maxWidth || 0)}px)</label>
              <input
                type="range"
                min="50"
                max={orientation === 'landscape' ? 800 : 565}
                value={selected.maxWidth || 300}
                onChange={(e) => updateField(selected.id, { maxWidth: parseInt(e.target.value) })}
                style={{ width: '100%' }}
              />
              <input
                type="number"
                className="form-input"
                value={Math.round(selected.maxWidth || 0)}
                onChange={(e) => updateField(selected.id, { maxWidth: Math.max(50, parseInt(e.target.value) || 50) })}
                style={{ marginTop: '8px' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div className="form-group">
                <label className="form-label">X</label>
                <input type="number" className="form-input" value={Math.round(selected.x)} onChange={(e) => updateField(selected.id, { x: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label">Y</label>
                <input type="number" className="form-input" value={Math.round(selected.y)} onChange={(e) => updateField(selected.id, { y: parseInt(e.target.value) || 0 })} />
              </div>
            </div>

            <button className="btn btn-danger btn-sm" onClick={() => removeField(selected.id)} style={{ width: '100%', marginTop: '12px' }}>
              🗑 Hapus Field
            </button>
          </div>
        ) : (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            <p>Klik variabel di kiri untuk menambahkan, lalu klik pada canvas untuk mengedit propertinya.</p>
          </div>
        )}

        {/* Fields list */}
        <div style={{ padding: '16px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Field Aktif ({fields.length})
          </div>
          {fields.map((f) => (
            <div
              key={f.id}
              onClick={() => setSelectedField(f.id)}
              style={{
                padding: '8px 10px',
                fontSize: '0.8125rem',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                background: selectedField === f.id ? 'var(--primary-50)' : 'transparent',
                border: selectedField === f.id ? '1px solid var(--primary-200)' : '1px solid transparent',
                marginBottom: '4px',
                transition: 'all var(--transition-fast)',
              }}
            >
              {f.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
