import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verifikasi Ijazah - Ijazah TK',
  description: 'Verifikasi keaslian ijazah/sertifikat melalui QR Code',
};

async function getCertificate(code: string) {
  try {
    const res = await fetch(`${process.env.API_URL || 'http://localhost:4000'}/verify/${code}`, {
      cache: 'no-store',
    });
    return res.json();
  } catch {
    return { valid: false, message: 'Gagal menghubungi server verifikasi' };
  }
}

export default async function VerifyPage({ params }: { params: { code: string } }) {
  const data = await getCertificate(params.code);

  return (
    <div className="verify-page">
      <div className="verify-card animate-fadeIn">
        {/* Header */}
        <div className={`verify-header ${data.valid ? 'verify-valid' : 'verify-invalid'}`}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>
            {data.valid ? '✅' : '❌'}
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '4px' }}>
            {data.valid ? 'IJAZAH VALID' : 'TIDAK VALID'}
          </h1>
          <p style={{ opacity: 0.9, fontSize: '0.875rem' }}>
            {data.message}
          </p>
        </div>

        {/* Body */}
        <div className="verify-body">
          {data.valid && data.certificate ? (
            <>
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>Kode Verifikasi</p>
                <p style={{ fontFamily: 'monospace', fontSize: '1.125rem', fontWeight: 700, color: 'var(--primary-600)' }}>
                  {data.certificate.uniqueCode}
                </p>
              </div>

              <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '16px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Data Siswa
              </h3>

              <div className="verify-row">
                <span className="verify-label">Nama Lengkap</span>
                <span className="verify-value">{data.certificate.student?.fullName}</span>
              </div>
              <div className="verify-row">
                <span className="verify-label">NISN</span>
                <span className="verify-value">{data.certificate.student?.nisn || '-'}</span>
              </div>
              <div className="verify-row">
                <span className="verify-label">Tempat, Tgl Lahir</span>
                <span className="verify-value">
                  {data.certificate.student?.birthPlace || '-'}, {data.certificate.student?.birthDate ? new Date(data.certificate.student.birthDate).toLocaleDateString('id-ID') : '-'}
                </span>
              </div>
              <div className="verify-row">
                <span className="verify-label">Orang Tua</span>
                <span className="verify-value">{data.certificate.student?.parentName || '-'}</span>
              </div>

              <h3 style={{ fontSize: '0.875rem', fontWeight: 600, margin: '24px 0 16px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Info Sekolah
              </h3>

              <div className="verify-row">
                <span className="verify-label">Sekolah</span>
                <span className="verify-value">{data.certificate.school?.name}</span>
              </div>
              <div className="verify-row">
                <span className="verify-label">NPSN</span>
                <span className="verify-value">{data.certificate.school?.npsn || '-'}</span>
              </div>
              <div className="verify-row">
                <span className="verify-label">Tanggal Terbit</span>
                <span className="verify-value">
                  {data.certificate.issuedDate ? new Date(data.certificate.issuedDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}
                </span>
              </div>
              <div className="verify-row">
                <span className="verify-label">No. Ijazah</span>
                <span className="verify-value">{data.certificate.certificateNumber || '-'}</span>
              </div>

              <div style={{ textAlign: 'center', marginTop: '24px', padding: '16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Telah diverifikasi {data.certificate.verifiedCount} kali
                </p>
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px' }}>
              <p style={{ color: 'var(--text-muted)' }}>
                Kode verifikasi tidak ditemukan dalam sistem. Ijazah ini mungkin palsu atau kode QR salah.
              </p>
            </div>
          )}

          {/* Footer */}
          <div style={{ textAlign: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              🎓 Powered by Ijazah TK — Sistem Verifikasi Digital
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
