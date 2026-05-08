import fs from 'fs';
import path from 'path';
import fontkit from '@pdf-lib/fontkit';
import { degrees, PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib';
import { storageService } from './storage.service';

export interface FieldConfig {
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
  padding?: number;
}

export class PdfService {
  private static resolveSystemFont(fontFamily: string, fontWeight: string): string | null {
    const isBold = fontWeight === 'bold';
    const windowsFontsDir = path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts');
    const fontMap: Record<string, string[]> = {
      'Times New Roman': isBold ? ['timesbd.ttf'] : ['times.ttf'],
      Arial: isBold ? ['arialbd.ttf'] : ['arial.ttf'],
      Helvetica: isBold ? ['arialbd.ttf'] : ['arial.ttf'],
      Georgia: isBold ? ['georgiab.ttf'] : ['georgia.ttf'],
      'Courier New': isBold ? ['courbd.ttf'] : ['cour.ttf'],
    };

    const candidates = fontMap[fontFamily] || fontMap.Arial;
    for (const filename of candidates) {
      const fontPath = path.join(windowsFontsDir, filename);
      if (fs.existsSync(fontPath)) return fontPath;
    }

    return null;
  }

  /**
   * Helper to parse hex colors like #FF0000 to rgb values 0-1
   */
  private static parseHexColor(hex: string) {
    hex = hex.replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex.split('').map(c => c + c).join('');
    }
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    return rgb(r, g, b);
  }

  /**
   * Loads the appropriate StandardFont
   */
  private static async getFont(pdfDoc: PDFDocument, fontFamily: string, fontWeight: string): Promise<PDFFont> {
    const systemFontPath = this.resolveSystemFont(fontFamily, fontWeight);
    if (systemFontPath) {
      return pdfDoc.embedFont(fs.readFileSync(systemFontPath), { subset: true });
    }

    const isBold = fontWeight === 'bold';
    let fontToEmbed = StandardFonts.Helvetica;

    switch (fontFamily) {
      case 'Times New Roman':
        fontToEmbed = isBold ? StandardFonts.TimesRomanBold : StandardFonts.TimesRoman;
        break;
      case 'Courier New':
        fontToEmbed = isBold ? StandardFonts.CourierBold : StandardFonts.Courier;
        break;
      case 'Arial':
      case 'Helvetica':
      default:
        fontToEmbed = isBold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica;
        break;
    }

    return pdfDoc.embedStandardFont(fontToEmbed);
  }

  /**
   * Generates a single PDF certificate based on the template and student data
   */
  static async generateCertificate(
    backgroundUrl: string,
    fieldsConfig: FieldConfig[],
    studentData: Record<string, any>,
    qrCodeBuffer: Buffer
  ): Promise<Buffer> {
    
    // 1. Fetch background image buffer
    const bgBuffer = await storageService.getBufferFromUrl(backgroundUrl);
    
    // 2. Create new PDF Document
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);
    
    // 3. Embed background image
    let bgImage;
    if (backgroundUrl.toLowerCase().endsWith('.png')) {
      bgImage = await pdfDoc.embedPng(bgBuffer);
    } else {
      bgImage = await pdfDoc.embedJpg(bgBuffer);
    }
    
    const { width: bgWidth, height: bgHeight } = bgImage.scale(1);
    const isLandscape = bgWidth > bgHeight;
    const CANVAS_WIDTH = isLandscape ? 800 : 565;
    const CANVAS_HEIGHT = isLandscape ? 565 : 800;
    const width = CANVAS_WIDTH;
    const height = CANVAS_HEIGHT;
    const page = pdfDoc.addPage([width, height]);
    
    page.drawImage(bgImage, {
      x: 0,
      y: 0,
      width,
      height,
    });

    // The editor stores every field in this fixed canvas coordinate space.
    const scaleX = 1;
    const scaleY = 1;

    // 4. Draw fields
    for (const field of fieldsConfig) {
      if (field.type === 'border') {
        const p = (field.padding || 30) * scaleX;
        const color = this.parseHexColor(field.fontColor || '#1e3a8a');
        
        // Outer border
        page.drawRectangle({
          x: p,
          y: p,
          width: width - p * 2,
          height: height - p * 2,
          borderWidth: 4 * scaleX,
          borderColor: color,
        });

        // Inner border
        const innerP = p + (6 * scaleX);
        page.drawRectangle({
          x: innerP,
          y: innerP,
          width: width - innerP * 2,
          height: height - innerP * 2,
          borderWidth: 1 * scaleX,
          borderColor: color,
        });
        continue;
      }

      if (field.type === 'image') {
        if (!field.imageUrl) continue;

        const imageBuffer = await storageService.getBufferFromUrl(field.imageUrl);
        const image = field.imageUrl.toLowerCase().endsWith('.png')
          ? await pdfDoc.embedPng(imageBuffer)
          : await pdfDoc.embedJpg(imageBuffer);
        const imageWidth = (field.width || 90) * scaleX;
        const imageHeight = (field.height || 90) * scaleY;

        page.drawImage(image, {
          x: field.x * scaleX,
          y: height - (field.y * scaleY) - imageHeight,
          width: imageWidth,
          height: imageHeight,
          rotate: degrees(field.rotation || 0),
        });
        continue;
      }

      if (field.type === 'qrcode') {
        const qrImage = await pdfDoc.embedPng(qrCodeBuffer);
        const qrWidth = (field.width || field.height || 100) * scaleX;
        const qrHeight = (field.height || field.width || 100) * scaleY;

        page.drawImage(qrImage, {
          x: field.x * scaleX,
          y: height - (field.y * scaleY) - qrHeight,
          width: qrWidth,
          height: qrHeight,
          rotate: degrees(field.rotation || 0),
        });
        continue;
      }

      const value = studentData[field.variable] || '';
      if (!value) continue;

      const fontSize = field.fontSize * scaleY;
      const font = await this.getFont(pdfDoc, field.fontFamily, field.fontWeight);
      const textWidth = font.widthOfTextAtSize(value, fontSize);
      
      // Konva editor treats `x` as the left edge of a text box with `width=maxWidth`.
      // Keep the same box model in PDF so generated output matches editor placement.
      const xBase = field.x * scaleX;
      const maxWidth = (field.maxWidth || 0) * scaleX;
      let xPos = xBase;
      if (field.textAlign === 'center' && maxWidth > 0) {
        xPos = xBase + ((maxWidth - textWidth) / 2);
      } else if (field.textAlign === 'right' && maxWidth > 0) {
        xPos = xBase + (maxWidth - textWidth);
      }

      const yPos = height - (field.y * scaleY) - fontSize;

      page.drawText(value, {
        x: xPos,
        y: yPos,
        size: fontSize,
        font: font,
        color: this.parseHexColor(field.fontColor),
      });
    }

    // 5. Draw QR Code in default position for old templates without a QR field.
    if (!fieldsConfig.some((field) => field.type === 'qrcode')) {
      const qrImage = await pdfDoc.embedPng(qrCodeBuffer);
      const qrSize = 100 * scaleX;
      page.drawImage(qrImage, {
        x: width - qrSize - (40 * scaleX),
        y: 40 * scaleY,
        width: qrSize,
        height: qrSize,
      });
    }

    // 6. Save and return buffer
    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }
}
