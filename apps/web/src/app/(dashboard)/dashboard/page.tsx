'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';

export default function DashboardPage() {
  const { tenant } = useAuthStore();
  const [stats, setStats] = useState({
    templates: 0,
    students: 0,
    certificates: 0,
    jobs: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [templatesRes, studentsRes, jobsRes] = await Promise.allSettled([
        api.get('/api/templates'),
        api.get('/api/students?limit=1'),
        api.get('/api/generate/jobs'),
      ]);

      setStats({
        templates: templatesRes.status === 'fulfilled' ? templatesRes.value.templates?.length || 0 : 0,
        students: studentsRes.status === 'fulfilled' ? studentsRes.value.pagination?.total || 0 : 0,
        certificates: 0,
        jobs: jobsRes.status === 'fulfilled' ? jobsRes.value.jobs?.length || 0 : 0,
      });
    } catch {
      // Stats will remain at 0
    }
  };

  return (
    <div className="page-content animate-fadeIn">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            Selamat datang di {tenant?.name || 'Ijazah TK'}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">🎨</div>
          <div>
            <div className="stat-value">{stats.templates}</div>
            <div className="stat-label">Template Ijazah</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">👨‍🎓</div>
          <div>
            <div className="stat-value">{stats.students}</div>
            <div className="stat-label">Data Siswa</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon amber">📄</div>
          <div>
            <div className="stat-value">{stats.certificates}</div>
            <div className="stat-label">Ijazah Tergenerate</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon red">📋</div>
          <div>
            <div className="stat-value">{stats.jobs}</div>
            <div className="stat-label">Riwayat Generate</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3>Mulai Cepat</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <Link href="/dashboard/templates" className="card" style={{
              padding: '24px',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              cursor: 'pointer',
            }}>
              <span style={{ fontSize: '2rem' }}>🎨</span>
              <div>
                <h4 style={{ marginBottom: '4px' }}>Buat Template</h4>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  Desain template ijazah dengan drag & drop editor
                </p>
              </div>
            </Link>

            <Link href="/dashboard/students" className="card" style={{
              padding: '24px',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              cursor: 'pointer',
            }}>
              <span style={{ fontSize: '2rem' }}>📊</span>
              <div>
                <h4 style={{ marginBottom: '4px' }}>Import Data Siswa</h4>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  Upload file Excel berisi data siswa
                </p>
              </div>
            </Link>

            <Link href="/dashboard/generate" className="card" style={{
              padding: '24px',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              cursor: 'pointer',
            }}>
              <span style={{ fontSize: '2rem' }}>🚀</span>
              <div>
                <h4 style={{ marginBottom: '4px' }}>Generate Ijazah</h4>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  Cetak ijazah massal dalam format PDF
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
