/**
 * Shared Types - Sistem Ijazah TK
 */

// ============================================
// Template Field Configuration
// ============================================
export interface TemplateField {
  type?: 'text' | 'image' | 'qrcode' | 'border';
  variable: string;          // e.g. 'nama_siswa'
  label: string;             // e.g. 'Nama Siswa'
  x: number;                 // X coordinate (px)
  y: number;                 // Y coordinate (px)
  width?: number;            // Image width (px)
  height?: number;           // Image height (px)
  imageUrl?: string;         // Image URL for logo/image fields
  fontFamily: string;        // e.g. 'Times New Roman'
  fontSize: number;          // e.g. 24
  fontWeight: 'normal' | 'bold';
  fontColor: string;         // e.g. '#000000'
  textAlign: 'left' | 'center' | 'right';
  maxWidth: number;          // Max width before text wraps
  rotation: number;          // Rotation in degrees
}

// Available template variables
export const TEMPLATE_VARIABLES = [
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
  { variable: 'npsn', label: 'NPSN', sample: '12345678' },
  { variable: 'kepala_sekolah', label: 'Kepala Sekolah', sample: 'Ibu Sri Wahyuni, S.Pd' },
  { variable: 'nip_kepala_sekolah', label: 'NIP Kepala Sekolah', sample: '197501012005012001' },
  { variable: 'nomor_ijazah', label: 'Nomor Ijazah', sample: 'TK.01/2026/001' },
  { variable: 'tanggal_terbit', label: 'Tanggal Terbit', sample: '20 Juni 2026' },
] as const;

export type TemplateVariableKey = typeof TEMPLATE_VARIABLES[number]['variable'];

// ============================================
// Job Status
// ============================================
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

// ============================================
// API Response Types
// ============================================
export interface ApiResponse<T = any> {
  message?: string;
  error?: string;
  data?: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================
// WebSocket Events
// ============================================
export interface JobProgressEvent {
  jobId: string;
  processedCount: number;
  failedCount: number;
  totalCount: number;
  percentage: number;
}

export interface JobCompletedEvent {
  jobId: string;
  status: JobStatus;
  processedCount: number;
  failedCount: number;
}
