import * as Minio from 'minio';
import fs from 'fs';
import path from 'path';

class StorageService {
  private minioClient: Minio.Client | null = null;
  private bucketName: string;
  private isLocalFallback: boolean;
  private localUploadDir: string;

  constructor() {
    this.bucketName = process.env.STORAGE_BUCKET || 'ijazah-tk';
    this.localUploadDir = process.env.UPLOAD_DIR || './uploads';

    if (process.env.STORAGE_ENDPOINT && process.env.STORAGE_ENDPOINT !== 'localhost' && process.env.STORAGE_ACCESS_KEY) {
      this.isLocalFallback = false;
      this.minioClient = new Minio.Client({
        endPoint: process.env.STORAGE_ENDPOINT,
        port: parseInt(process.env.STORAGE_PORT || '9000'),
        useSSL: process.env.STORAGE_USE_SSL === 'true',
        accessKey: process.env.STORAGE_ACCESS_KEY,
        secretKey: process.env.STORAGE_SECRET_KEY,
      });
      this.initializeBucket();
    } else {
      this.isLocalFallback = true;
      console.log('⚠️ Storage endpoint not configured properly. Falling back to local disk storage.');
      // Ensure local dir exists
      if (!fs.existsSync(this.localUploadDir)) {
        fs.mkdirSync(this.localUploadDir, { recursive: true });
      }
    }
  }

  private async initializeBucket() {
    if (!this.minioClient) return;
    try {
      const exists = await this.minioClient.bucketExists(this.bucketName);
      if (!exists) {
        await this.minioClient.makeBucket(this.bucketName);
        console.log(`✅ MinIO Bucket '${this.bucketName}' created.`);
        
        // Make bucket public read
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${this.bucketName}/*`],
            },
          ],
        };
        await this.minioClient.setBucketPolicy(this.bucketName, JSON.stringify(policy));
      }
    } catch (err) {
      console.error('❌ Failed to initialize MinIO bucket:', err);
      // Fallback to local
      this.isLocalFallback = true;
      if (!fs.existsSync(this.localUploadDir)) {
        fs.mkdirSync(this.localUploadDir, { recursive: true });
      }
    }
  }

  /**
   * Upload a file buffer to storage
   * @returns URL path to the file
   */
  async uploadBuffer(buffer: Buffer, filename: string, mimetype: string): Promise<string> {
    if (this.isLocalFallback || !this.minioClient) {
      const filePath = path.join(this.localUploadDir, filename);
      fs.writeFileSync(filePath, buffer);
      return `/uploads/${filename}`;
    }

    try {
      await this.minioClient.putObject(this.bucketName, filename, buffer, undefined, {
        'Content-Type': mimetype,
      });
      
      const protocol = process.env.STORAGE_USE_SSL === 'true' ? 'https' : 'http';
      const endpoint = process.env.STORAGE_ENDPOINT;
      const port = process.env.STORAGE_PORT ? `:${process.env.STORAGE_PORT}` : '';
      
      return `${protocol}://${endpoint}${port}/${this.bucketName}/${filename}`;
    } catch (err) {
      console.error('Upload to MinIO failed, falling back to local:', err);
      const filePath = path.join(this.localUploadDir, filename);
      fs.writeFileSync(filePath, buffer);
      return `/uploads/${filename}`;
    }
  }

  /**
   * Get buffer from a given URL (local or remote)
   */
  async getBufferFromUrl(fileUrl: string): Promise<Buffer> {
    if (fileUrl.startsWith('/uploads/')) {
      const filename = path.basename(fileUrl);
      return fs.readFileSync(path.join(this.localUploadDir, filename));
    }
    
    // For MinIO or external URLs, fetch via HTTP
    const response = await fetch(fileUrl);
    if (!response.ok) throw new Error(`Failed to fetch file: ${response.statusText}`);
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}

export const storageService = new StorageService();
