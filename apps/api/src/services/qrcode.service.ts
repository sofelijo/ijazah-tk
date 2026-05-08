import QRCode from 'qrcode';

export class QrcodeService {
  /**
   * Generate QR Code buffer representing a Verification URL
   * @param verificationUrl The URL that the QR code points to
   * @returns Buffer containing the PNG image of the QR Code
   */
  static async generateVerificationQR(verificationUrl: string): Promise<Buffer> {
    try {
      const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 150, // standard width 150x150 pixels
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      });

      // Remove the data:image/png;base64, part
      const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, '');
      return Buffer.from(base64Data, 'base64');
    } catch (err) {
      console.error('Error generating QR code:', err);
      throw new Error('Gagal meng-generate QR Code');
    }
  }
}
