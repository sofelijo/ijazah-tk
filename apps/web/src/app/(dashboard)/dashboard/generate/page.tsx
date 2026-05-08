'use client';

import { useEffect, useState, useRef } from 'react';
import api from '@/lib/api';
import { io, Socket } from 'socket.io-client';

interface Template { id: string; name: string; }
interface Student { id: string; fullName: string; nisn: string | null; className: string | null; }
interface Job {
  id: string;
  status: string;
  totalCount: number;
  processedCount: number;
  failedCount: number;
  outputZipUrl: string | null;
  createdAt: string;
  template: { name: string };
}

export default function GeneratePage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    loadData();
    
    // Connect to WebSocket
    const token = localStorage.getItem('token');
    const socketUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    
    const socket = io(socketUrl, {
      auth: { token }, // if backend requires it
    });
    
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Connected to WebSocket for real-time progress');
    });

    socket.on('job-progress', (data: any) => {
      setJobs(prevJobs => prevJobs.map(job => {
        if (job.id === data.jobId) {
          return { ...job, processedCount: data.processedCount, failedCount: data.failedCount };
        }
        return job;
      }));
    });

    socket.on('job-completed', (data: any) => {
      // Reload fully to get outputZipUrl
      loadData();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const loadData = async () => {
    try {
      const [tpl, std, jbs] = await Promise.all([
        api.get('/api/templates'),
        api.get('/api/students?limit=500'),
        api.get('/api/generate/jobs'),
      ]);
      setTemplates(tpl.templates || []);
      setStudents(std.students || []);
      setJobs(jbs.jobs || []);
    } catch {
      console.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const toggleStudent = (id: string) => {
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectAll) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map((s) => s.id));
    }
    setSelectAll(!selectAll);
  };

  const handleGenerate = async () => {
    if (!selectedTemplate || selectedStudents.length === 0) {
      alert('Pilih template dan minimal 1 siswa');
      return;
    }

    setGenerating(true);
    try {
      const data = await api.post('/api/generate', {
        templateId: selectedTemplate,
        studentIds: selectedStudents,
      });
      alert(`Proses generate dimulai! Job ID: ${data.jobId}`);
      
      // Join WebSocket room for this specific job to get live updates
      if (socketRef.current) {
        socketRef.current.emit('join-job', data.jobId);
      }
      
      loadData(); // Refresh jobs
    } catch (err: any) {
      alert(err.message || 'Gagal memulai generate');
    } finally {
      setGenerating(false);
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: 'badge-warning',
      processing: 'badge-primary',
      completed: 'badge-success',
      failed: 'badge-error',
    };
    const labelMap: Record<string, string> = {
      pending: '⏳ Menunggu',
      processing: '🔄 Proses',
      completed: '✅ Selesai',
      failed: '❌ Gagal',
    };
    return <span className={`badge ${map[status] || ''}`}>{labelMap[status] || status}</span>;
  };

  if (loading) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p className="animate-pulse" style={{ color: 'var(--text-muted)' }}>Memuat...</p>
      </div>
    );
  }

  return (
    <div className="page-content animate-fadeIn">
      <div className="page-header">
        <div>
          <h1>Generate Ijazah</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            Buat ijazah PDF massal untuk siswa
          </p>
        </div>
      </div>

      {/* Step 1: Pick Template */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="card-header">
          <h3>1️⃣ Pilih Template</h3>
        </div>
        <div className="card-body">
          {templates.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Belum ada template. Buat template terlebih dahulu.</p>
          ) : (
            <select className="form-select" value={selectedTemplate} onChange={(e) => setSelectedTemplate(e.target.value)} style={{ maxWidth: '400px' }}>
              <option value="">-- Pilih Template --</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Step 2: Pick Students */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="card-header">
          <h3>2️⃣ Pilih Siswa ({selectedStudents.length} dipilih)</h3>
          <button className="btn btn-ghost btn-sm" onClick={toggleAll}>
            {selectAll ? 'Batal Semua' : 'Pilih Semua'}
          </button>
        </div>
        <div className="card-body" style={{ maxHeight: '300px', overflowY: 'auto' }}>
          {students.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Belum ada data siswa. Import data terlebih dahulu.</p>
          ) : (
            students.map((s) => (
              <label key={s.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                transition: 'background var(--transition-fast)',
                background: selectedStudents.includes(s.id) ? 'var(--primary-50)' : 'transparent',
              }}>
                <input type="checkbox" checked={selectedStudents.includes(s.id)} onChange={() => toggleStudent(s.id)} />
                <span style={{ fontWeight: 500 }}>{s.fullName}</span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  {s.nisn && `NISN: ${s.nisn}`} {s.className && `• ${s.className}`}
                </span>
              </label>
            ))
          )}
        </div>
      </div>

      {/* Generate Button */}
      <div style={{ marginBottom: '32px' }}>
        <button
          className="btn btn-primary btn-lg"
          onClick={handleGenerate}
          disabled={generating || !selectedTemplate || selectedStudents.length === 0}
        >
          {generating ? '⏳ Memproses...' : `🚀 Generate ${selectedStudents.length} Ijazah`}
        </button>
      </div>

      {/* Job History */}
      <div className="card">
        <div className="card-header">
          <h3>📋 Riwayat Generate</h3>
        </div>
        <div className="table-wrapper" style={{ border: 'none' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Template</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Tanggal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Belum ada riwayat generate</td></tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id}>
                    <td style={{ fontWeight: 500 }}>{job.template.name}</td>
                    <td>{statusBadge(job.status)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div className="progress-bar" style={{ width: '100px' }}>
                          <div className="progress-bar-fill" style={{ width: `${job.totalCount > 0 ? (job.processedCount / job.totalCount) * 100 : 0}%` }} />
                        </div>
                        <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                          {job.processedCount}/{job.totalCount}
                        </span>
                      </div>
                    </td>
                    <td style={{ fontSize: '0.8125rem' }}>
                      {new Date(job.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td>
                      {job.status === 'completed' && job.outputZipUrl && (
                        <a href={job.outputZipUrl} className="btn btn-secondary btn-sm" download>
                          📥 Download
                        </a>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
