'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';

interface Student {
  id: string;
  nisn: string | null;
  fullName: string;
  birthPlace: string | null;
  birthDate: string | null;
  gender: string | null;
  parentName: string | null;
  academicYear: string | null;
  className: string | null;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);

  const loadStudents = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      const data = await api.get(`/api/students?${params}`);
      setStudents(data.students || []);
      setPagination(data.pagination || { page: 1, total: 0, totalPages: 0 });
    } catch {
      console.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const data = await api.post('/api/students/import', formData);
      setUploadResult({ success: true, message: data.message });
      loadStudents();
    } catch (err: any) {
      setUploadResult({
        success: false,
        message: err.data?.message || err.message,
        errors: err.data?.errors,
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const deleteStudent = async (id: string) => {
    if (!confirm('Hapus data siswa ini?')) return;
    try {
      await api.delete(`/api/students/${id}`);
      loadStudents(pagination.page);
    } catch {
      alert('Gagal menghapus siswa');
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div className="page-content animate-fadeIn">
      <div className="page-header">
        <div>
          <h1>Data Siswa</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            {pagination.total} siswa terdaftar
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
            {uploading ? '⏳ Mengupload...' : '📊 Import Excel'}
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleUpload} style={{ display: 'none' }} disabled={uploading} />
          </label>
        </div>
      </div>

      {/* Upload Result */}
      {uploadResult && (
        <div className="card" style={{
          marginBottom: '20px',
          borderLeft: `4px solid ${uploadResult.success ? 'var(--success-500)' : 'var(--error-500)'}`,
        }}>
          <div className="card-body">
            <p style={{ fontWeight: 600, color: uploadResult.success ? 'var(--success-600)' : 'var(--error-600)' }}>
              {uploadResult.message}
            </p>
            {uploadResult.errors && (
              <div style={{ marginTop: '12px', maxHeight: '200px', overflowY: 'auto' }}>
                {uploadResult.errors.map((err: any, i: number) => (
                  <div key={i} style={{ fontSize: '0.8125rem', color: 'var(--error-600)', marginBottom: '4px' }}>
                    Baris {err.row}: {err.field} — {err.message}
                  </div>
                ))}
              </div>
            )}
            <button className="btn btn-ghost btn-sm" onClick={() => setUploadResult(null)} style={{ marginTop: '8px' }}>
              ✕ Tutup
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <div style={{ marginBottom: '20px' }}>
        <input
          className="form-input"
          placeholder="🔍 Cari berdasarkan nama atau NISN..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: '400px' }}
        />
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Nama Siswa</th>
              <th>NISN</th>
              <th>TTL</th>
              <th>L/P</th>
              <th>Orang Tua</th>
              <th>Kelas</th>
              <th>Thn Ajaran</th>
              <th style={{ width: '80px' }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Memuat...</td></tr>
            ) : students.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Belum ada data siswa. Import file Excel untuk memulai.</td></tr>
            ) : (
              students.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>{s.fullName}</td>
                  <td><code style={{ fontSize: '0.8125rem', background: 'var(--gray-100)', padding: '2px 6px', borderRadius: '4px' }}>{s.nisn || '-'}</code></td>
                  <td style={{ fontSize: '0.8125rem' }}>{s.birthPlace && `${s.birthPlace}, `}{formatDate(s.birthDate)}</td>
                  <td>{s.gender === 'L' ? '👦' : s.gender === 'P' ? '👧' : '-'}</td>
                  <td style={{ fontSize: '0.8125rem' }}>{s.parentName || '-'}</td>
                  <td><span className="badge badge-primary">{s.className || '-'}</span></td>
                  <td style={{ fontSize: '0.8125rem' }}>{s.academicYear || '-'}</td>
                  <td>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteStudent(s.id)} title="Hapus">
                      🗑
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
          <button className="btn btn-secondary btn-sm" disabled={pagination.page <= 1} onClick={() => loadStudents(pagination.page - 1)}>
            ← Prev
          </button>
          <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Halaman {pagination.page} dari {pagination.totalPages}
          </span>
          <button className="btn btn-secondary btn-sm" disabled={pagination.page >= pagination.totalPages} onClick={() => loadStudents(pagination.page + 1)}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
