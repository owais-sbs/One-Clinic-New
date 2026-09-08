import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb, PDFName, PDFString, PDFDict, PDFArray, PDFRef } from 'pdf-lib';
import { supabase } from '@/lib/supabase';
import { sendPrescriptionOnWhatsApp } from '@/lib/prescription-whatsapp';
import { parseHtmlToSegments, htmlToPlainText } from '@/lib/html-to-pdf-text';
import path from 'path';
import fs from 'fs';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function getDoctorSignature(doctorId: number) {
  if (!supabaseUrl || !supabaseAnonKey) return null;

  const headers = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
    'Accept-Profile': 'doctor_booking_system',
  };

  const url = `${supabaseUrl}/rest/v1/doctors?id=eq.${doctorId}&select=doctor_name,specialization,signature_path`;
  const response = await fetch(url, { headers });
  if (!response.ok) {
    console.error('Failed to fetch doctor for signature');
    return null;
  }
  const rows = await response.json();
  return rows[0] || null;
}

function getTimingBreakdown(dosage: string, timingRelation: string): string {
  const d = (dosage || '').trim();
  const tr = (timingRelation || '').trim();
  const parts = d.split('-').map(p => p.trim());
  if (parts.length === 3) {
    const [m, a, n] = parts;
    const timingParts = [];
    if (tr === 'After Food' || tr === 'After meals') {
      if (m && m !== '0') timingParts.push(`${m} After breakfast`);
      if (a && a !== '0') timingParts.push(`${a} After lunch`);
      if (n && n !== '0') timingParts.push(`${n} After dinner`);
    } else if (tr === 'Before Food' || tr === 'Before meals') {
      if (m && m !== '0') timingParts.push(`${m} Before breakfast`);
      if (a && a !== '0') timingParts.push(`${a} Before lunch`);
      if (n && n !== '0') timingParts.push(`${n} Before dinner`);
    } else if (tr === 'Empty Stomach') {
      if (m && m !== '0') timingParts.push(`${m} Empty Stomach`);
      if (a && a !== '0') timingParts.push(`${a} Empty Stomach`);
      if (n && n !== '0') timingParts.push(`${n} Empty Stomach`);
    } else if (tr === 'With Food') {
      if (m && m !== '0') timingParts.push(`${m} With breakfast`);
      if (a && a !== '0') timingParts.push(`${a} With lunch`);
      if (n && n !== '0') timingParts.push(`${n} With dinner`);
    } else {
      if (m && m !== '0') timingParts.push(`${m} - Morning`);
      if (a && a !== '0') timingParts.push(`${a} - Afternoon`);
      if (n && n !== '0') timingParts.push(`${n} - Night`);
    }
    return timingParts.join(', ');
  }
  return '';
}

function parsePrescriptionText(prescriptionText: string): any[] {
  const beforeNotes = (prescriptionText || '').split(/\n\s*Additional Instructions\s*:?/i)[0] ?? prescriptionText;
  const lines = beforeNotes.split('\n').filter(l => l.trim());
  const items: any[] = [];
  for (const line of lines) {
    if (line.includes(' | ')) {
      const lineWithoutNumber = line.replace(/^\d+[\.\)]\s*/, "");
      const parts = lineWithoutNumber.split(' | ');
      if (parts.length >= 5) {
        const [name, dosage, timingRelation, frequency, duration, composition = '', notes = ''] = parts;
        items.push({
          name: name.trim(),
          dosage: dosage.trim(),
          timingRelation: timingRelation.trim(),
          frequency: frequency.trim(),
          duration: duration.trim(),
          composition: composition.trim(),
          notes: notes.trim(),
        });
      }
    } else {
      const lineRe = /^\d+[\.\)]\s*(.+?)\s*-\s*(.+?),\s*(.+?),\s*for\s*(.+)$/;
      const m = line.match(lineRe);
      if (m) {
        const [, name, quantity, freqPart, durPart] = m;
        items.push({
          name: name.trim(),
          dosage: quantity.trim(),
          timingRelation: 'After Food',
          frequency: freqPart.trim(),
          duration: durPart.trim(),
          composition: '',
          notes: '',
        });
      } else {
        items.push({
          name: line.trim(),
          dosage: '',
          timingRelation: '',
          frequency: '',
          duration: '',
          composition: '',
          notes: '',
        });
      }
    }
  }
  return items;
}

async function generatePrescriptionPdf(options: {
  prescriptionText: string;
  notes: string | null;
  complaints?: string | null;
  history?: string | null;
  image_url?: string | null;
  doctor: { doctor_name?: string; specialization?: string; signature_path?: string } | null;
  patientName?: string | null;
  bookingReference?: string | null;
  appointmentDate?: string | null;
  prescriptionNumber?: number | null;
  documentsUrl?: string | null;
  hyperlinks?: { label: string; url: string }[];
  medicine_items?: any[];
}) {
  const { prescriptionText, notes, complaints, history, image_url, doctor, patientName, bookingReference, appointmentDate, prescriptionNumber, documentsUrl, hyperlinks = [], medicine_items } = options;

  // Load letterhead PDF as background
  const letterheadPath = path.join(process.cwd(), 'public', 'assets', 'Maternita Letterhead  (1).pdf');
  let pdfDoc: PDFDocument;
  let page: ReturnType<PDFDocument['addPage']>;

  try {
    const letterheadBytes = fs.readFileSync(letterheadPath);
    const letterheadDoc = await PDFDocument.load(letterheadBytes);
    pdfDoc = await PDFDocument.create();
    const [embeddedPage] = await pdfDoc.copyPages(letterheadDoc, [0]);
    pdfDoc.addPage(embeddedPage);
    page = pdfDoc.getPages()[0];
  } catch {
    // Fallback: blank A4 if letterhead not found
    pdfDoc = await PDFDocument.create();
    page = pdfDoc.addPage([595.28, 841.89]);
  }

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = page.getWidth();
  const marginLeft = 55;
  const marginRight = 55;
  const contentWidth = pageWidth - marginLeft - marginRight;

  // Start content below the letterhead header (~top 130px used by header)
  let cursorY = 690;

  const drawText = (text: string, x: number, size = 11, bold = false, color = rgb(0.1, 0.1, 0.1)) => {
    page.drawText(text, { x, y: cursorY, size, font: bold ? fontBold : font, color });
  };

  const drawHtmlText = (html: string, x: number, size = 11, defaultColor = rgb(0.1, 0.1, 0.1)) => {
    const segments = parseHtmlToSegments(html);
    let currentX = x;
    
    for (const segment of segments) {
      if (segment.text === '\n') {
        newLine(14);
        currentX = x;
        continue;
      }
      
      const textFont = segment.bold ? fontBold : font;
      const textColor = segment.color || defaultColor;
      const textWidth = textFont.widthOfTextAtSize(segment.text, size);
      
      // Check if we need to wrap to next line
      if (currentX + textWidth > pageWidth - marginRight && currentX > x) {
        newLine(14);
        currentX = x;
      }
      
      page.drawText(segment.text, {
        x: currentX,
        y: cursorY,
        size,
        font: textFont,
        color: textColor,
      });
      
      // Draw underline if needed
      if (segment.underline) {
        page.drawLine({
          start: { x: currentX, y: cursorY - 1 },
          end: { x: currentX + textWidth, y: cursorY - 1 },
          thickness: 0.5,
          color: textColor,
        });
      }
      
      currentX += textWidth;
    }
  };

  const newLine = (gap = 16) => { cursorY -= gap; };

  // Prescription title + number
  const title = prescriptionNumber ? `Prescription #${prescriptionNumber}` : 'Prescription';
  page.drawText(title, { x: marginLeft, y: cursorY, size: 16, font: fontBold, color: rgb(0.05, 0.6, 0.65) });
  newLine(22);

  // Horizontal rule
  page.drawLine({ start: { x: marginLeft, y: cursorY }, end: { x: pageWidth - marginRight, y: cursorY }, thickness: 0.5, color: rgb(0.7, 0.7, 0.7) });
  newLine(14);

  // Patient + Doctor info row
  if (patientName) {
    drawText('Patient:', marginLeft, 9, false, rgb(0.5, 0.5, 0.5));
    drawText(patientName, marginLeft + 48, 10, true);
    newLine(14);
  }
  if (bookingReference) {
    drawText('Booking:', marginLeft, 9, false, rgb(0.5, 0.5, 0.5));
    drawText(bookingReference, marginLeft + 48, 10);
    if (appointmentDate) {
      drawText(`Date: ${appointmentDate}`, marginLeft + contentWidth / 2, 10);
    }
    newLine(14);
  }
  if (doctor?.doctor_name) {
    drawText('Doctor:', marginLeft, 9, false, rgb(0.5, 0.5, 0.5));
    drawText(doctor.doctor_name, marginLeft + 48, 10, true);
    if (doctor.specialization) {
      drawText(`(${doctor.specialization})`, marginLeft + 48 + (doctor.doctor_name.length * 5.5), 9, false, rgb(0.4, 0.4, 0.4));
    }
    newLine(18);
  }

  // Divider
  page.drawLine({ start: { x: marginLeft, y: cursorY }, end: { x: pageWidth - marginRight, y: cursorY }, thickness: 0.5, color: rgb(0.85, 0.85, 0.85) });
  newLine(14);

  // Chief Complaints
  if (complaints?.trim()) {
    drawText('Chief Complaints', marginLeft, 10, true, rgb(0.05, 0.6, 0.65));
    newLine(14);
    
    // Try to parse HTML, fallback to plain text
    try {
      const segments = parseHtmlToSegments(complaints);
      if (segments.length > 0) {
        let currentX = marginLeft + 8;
        drawText('• ', marginLeft + 8, 10);
        currentX = marginLeft + 18;
        
        for (const segment of segments) {
          if (segment.text === '\n' || segment.text.includes('\n')) {
            const lines = segment.text.split('\n');
            for (let i = 0; i < lines.length; i++) {
              if (lines[i].trim()) {
                const textFont = segment.bold ? fontBold : font;
                const textColor = segment.color || rgb(0.1, 0.1, 0.1);
                page.drawText(lines[i], { x: currentX, y: cursorY, size: 10, font: textFont, color: textColor });
              }
              if (i < lines.length - 1) {
                newLine(14);
                currentX = marginLeft + 18;
              }
            }
          } else if (segment.text.trim()) {
            const textFont = segment.bold ? fontBold : font;
            const textColor = segment.color || rgb(0.1, 0.1, 0.1);
            const textWidth = textFont.widthOfTextAtSize(segment.text, 10);
            
            if (currentX + textWidth > pageWidth - marginRight) {
              newLine(14);
              currentX = marginLeft + 18;
            }
            
            page.drawText(segment.text, { x: currentX, y: cursorY, size: 10, font: textFont, color: textColor });
            currentX += textWidth;
          }
        }
        newLine(14);
      }
    } catch (e) {
      // Fallback to plain text
      const complaintsText = htmlToPlainText(complaints) || complaints;
      for (const line of complaintsText.split('\n')) {
        if (cursorY < 160) break;
        if (line.trim()) {
          drawText(`• ${line.trim()}`, marginLeft + 8, 10);
          newLine(14);
        }
      }
    }
    newLine(4);
  }

  // Medical History
  if (history?.trim()) {
    drawText('Medical History', marginLeft, 10, true, rgb(0.05, 0.6, 0.65));
    newLine(14);
    
    // Try to parse HTML, fallback to plain text
    try {
      const segments = parseHtmlToSegments(history);
      if (segments.length > 0) {
        let currentX = marginLeft + 8;
        drawText('• ', marginLeft + 8, 10);
        currentX = marginLeft + 18;
        
        for (const segment of segments) {
          if (segment.text === '\n' || segment.text.includes('\n')) {
            const lines = segment.text.split('\n');
            for (let i = 0; i < lines.length; i++) {
              if (lines[i].trim()) {
                const textFont = segment.bold ? fontBold : font;
                const textColor = segment.color || rgb(0.1, 0.1, 0.1);
                page.drawText(lines[i], { x: currentX, y: cursorY, size: 10, font: textFont, color: textColor });
              }
              if (i < lines.length - 1) {
                newLine(14);
                currentX = marginLeft + 18;
              }
            }
          } else if (segment.text.trim()) {
            const textFont = segment.bold ? fontBold : font;
            const textColor = segment.color || rgb(0.1, 0.1, 0.1);
            const textWidth = textFont.widthOfTextAtSize(segment.text, 10);
            
            if (currentX + textWidth > pageWidth - marginRight) {
              newLine(14);
              currentX = marginLeft + 18;
            }
            
            page.drawText(segment.text, { x: currentX, y: cursorY, size: 10, font: textFont, color: textColor });
            currentX += textWidth;
          }
        }
        newLine(14);
      }
    } catch (e) {
      // Fallback to plain text
      const historyText = htmlToPlainText(history) || history;
      for (const line of historyText.split('\n')) {
        if (cursorY < 160) break;
        if (line.trim()) {
          drawText(`• ${line.trim()}`, marginLeft + 8, 10);
          newLine(14);
        }
      }
    }
    newLine(4);
  }

  // Medicines
  drawText('Medicines', marginLeft, 10, true, rgb(0.05, 0.6, 0.65));
  newLine(14);

  // Render structured medicine table headers
  page.drawLine({ start: { x: marginLeft, y: cursorY }, end: { x: pageWidth - marginRight, y: cursorY }, thickness: 0.5, color: rgb(0.6, 0.6, 0.6) });
  newLine(12);
  page.drawText('Medicine', { x: marginLeft, y: cursorY, size: 9.5, font: fontBold, color: rgb(0.2, 0.2, 0.2) });
  page.drawText('Dosage', { x: marginLeft + contentWidth * 0.52, y: cursorY, size: 9.5, font: fontBold, color: rgb(0.2, 0.2, 0.2) });
  page.drawText('Timing - Freq. - Duration', { x: marginLeft + contentWidth * 0.70, y: cursorY, size: 9.5, font: fontBold, color: rgb(0.2, 0.2, 0.2) });
  newLine(8);
  page.drawLine({ start: { x: marginLeft, y: cursorY }, end: { x: pageWidth - marginRight, y: cursorY }, thickness: 0.5, color: rgb(0.6, 0.6, 0.6) });
  newLine(16);

  let structuredItems: any[] = [];
  if (medicine_items && Array.isArray(medicine_items) && medicine_items.length > 0) {
    structuredItems = medicine_items;
  } else if (prescriptionText) {
    structuredItems = parsePrescriptionText(prescriptionText);
  }

  structuredItems.forEach((item: any, idx: number) => {
    if (cursorY < 140) return;

    const nameY = cursorY;
    const cleanName = htmlToPlainText(item.name || '');
    const nameText = cleanName.toUpperCase();
    page.drawText(nameText, { x: marginLeft + 18, y: nameY, size: 9.5, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
    page.drawText(`${idx + 1})`, { x: marginLeft, y: nameY, size: 9.5, font: font, color: rgb(0.1, 0.1, 0.1) });

    if (item.dosage) {
      const cleanDosage = htmlToPlainText(item.dosage);
      page.drawText(cleanDosage, { x: marginLeft + contentWidth * 0.52, y: nameY, size: 9.5, font: font, color: rgb(0.1, 0.1, 0.1) });
    }

    let tfdText = '';
    const tfdParts = [];
    const tr = item.timingRelation ? htmlToPlainText(item.timingRelation) : '';
    const freq = item.frequency === 'Custom' 
      ? htmlToPlainText(item.customFrequency || '') 
      : htmlToPlainText(item.frequency || '');
    const dur = item.duration === 'Custom' 
      ? htmlToPlainText(item.customDuration || '') 
      : htmlToPlainText(item.duration || '');

    if (freq || dur) {
      if (tr && tr !== 'None' && tr !== 'N/A') {
        tfdParts.push(tr);
      } else {
        tfdParts.push('');
      }
      if (freq) tfdParts.push(freq);
      if (dur) tfdParts.push(dur);
      tfdText = tfdParts.join(' - ').replace(/^ - /, '- ');
    } else if (tr && tr !== 'None' && tr !== 'N/A') {
      tfdText = tr;
    }
    page.drawText(tfdText, { x: marginLeft + contentWidth * 0.70, y: nameY, size: 9.5, font: font, color: rgb(0.1, 0.1, 0.1) });

    let subLineY = nameY;

    if (item.composition) {
      const cleanComp = htmlToPlainText(item.composition);
      subLineY -= 12;
      page.drawText(`Composition : ${cleanComp}`, { x: marginLeft + 18, y: subLineY, size: 8.5, font: font, color: rgb(0.4, 0.4, 0.4) });
    }

    const timingBreakdown = getTimingBreakdown(item.dosage || '', item.timingRelation || '');
    if (timingBreakdown) {
      subLineY -= 12;
      page.drawText(`Timing : ${timingBreakdown}`, { x: marginLeft + 18, y: subLineY, size: 8.5, font: font, color: rgb(0.4, 0.4, 0.4) });
    }

    if (item.notes) {
      const cleanNotes = htmlToPlainText(item.notes);
      subLineY -= 12;
      page.drawText(`Notes : ${cleanNotes}`, { x: marginLeft + 18, y: subLineY, size: 8.5, font: font, color: rgb(0.4, 0.4, 0.4) });
    }

    const lineY = subLineY - 10;
    page.drawLine({ start: { x: marginLeft, y: lineY }, end: { x: pageWidth - marginRight, y: lineY }, thickness: 0.3, color: rgb(0.8, 0.8, 0.8) });
    cursorY = subLineY - 24;
  });
  newLine(4);

  // Additional Instructions
  if (notes?.trim()) {
    drawText('Additional Instructions', marginLeft, 10, true, rgb(0.05, 0.6, 0.65));
    newLine(14);
    
    // Try to parse HTML, fallback to plain text
    try {
      const segments = parseHtmlToSegments(notes);
      if (segments.length > 0) {
        let currentX = marginLeft + 8;
        
        for (const segment of segments) {
          if (segment.text === '\n' || segment.text.includes('\n')) {
            const lines = segment.text.split('\n');
            for (let i = 0; i < lines.length; i++) {
              if (lines[i].trim()) {
                const textFont = segment.bold ? fontBold : font;
                const textColor = segment.color || rgb(0.1, 0.1, 0.1);
                page.drawText(lines[i], { x: currentX, y: cursorY, size: 10, font: textFont, color: textColor });
              }
              if (i < lines.length - 1) {
                newLine(14);
                currentX = marginLeft + 8;
              }
            }
          } else if (segment.text.trim()) {
            const textFont = segment.bold ? fontBold : font;
            const textColor = segment.color || rgb(0.1, 0.1, 0.1);
            const textWidth = textFont.widthOfTextAtSize(segment.text, 10);
            
            if (currentX + textWidth > pageWidth - marginRight) {
              newLine(14);
              currentX = marginLeft + 8;
            }
            
            page.drawText(segment.text, { x: currentX, y: cursorY, size: 10, font: textFont, color: textColor });
            currentX += textWidth;
          }
        }
        newLine(14);
      }
    } catch (e) {
      // Fallback to plain text
      const notesText = htmlToPlainText(notes) || notes;
      for (const line of notesText.split('\n')) {
        if (cursorY < 160) break;
        drawText(line.trim() || ' ', marginLeft + 8, 10);
        newLine(14);
      }
    }
  }

  // Attached Images — 2-column grid, fixed 160×120 pt each
  if (image_url?.trim()) {
    const urls = image_url.split(",").map((u: string) => u.trim()).filter(Boolean);
    if (urls.length > 0) {
      newLine(10);
      if (cursorY > 160) {
        drawText('Attached Images', marginLeft, 10, true, rgb(0.05, 0.6, 0.65));
        newLine(14);

        const imgW = 160;
        const imgH = 120;
        const gap = 10;
        const cols = 2;

        for (let row = 0; row < Math.ceil(urls.length / cols); row++) {
          if (cursorY - imgH < 120) break;
          for (let col = 0; col < cols; col++) {
            const urlIdx = row * cols + col;
            if (urlIdx >= urls.length) break;
            try {
              const imgRes = await fetch(urls[urlIdx]);
              if (imgRes.ok) {
                const imgBytes = await imgRes.arrayBuffer();
                const lowerUrl = urls[urlIdx].toLowerCase();
                const imgEmbed = lowerUrl.endsWith('.jpg') || lowerUrl.endsWith('.jpeg')
                  ? await pdfDoc.embedJpg(imgBytes)
                  : await pdfDoc.embedPng(imgBytes);
                const x = marginLeft + col * (imgW + gap);
                const y = cursorY - imgH;
                page.drawImage(imgEmbed, { x, y, width: imgW, height: imgH });
              }
            } catch (e) {
              console.error('Failed to embed prescription image in PDF:', e);
            }
          }
          cursorY -= imgH + gap;
        }
      }
    }
  }

  // Reference Hyperlinks
  if (hyperlinks.length > 0) {
    newLine(10);
    if (cursorY > 160) {
      drawText('Reference Links', marginLeft, 10, true, rgb(0.05, 0.6, 0.65));
      newLine(14);

      for (const link of hyperlinks) {
        if (cursorY < 160) break;
        const label = (link.label?.trim() || link.url).slice(0, 60);
        const url = link.url.trim();
        if (!url) continue;

        const linkFontSize = 10;
        const linkTextWidth = font.widthOfTextAtSize(label, linkFontSize);
        const linkX = marginLeft + 8;
        const linkY = cursorY;

        page.drawText(label, { x: linkX, y: linkY, size: linkFontSize, font, color: rgb(0.05, 0.4, 0.85) });
        page.drawLine({
          start: { x: linkX, y: linkY - 1.5 },
          end: { x: linkX + linkTextWidth, y: linkY - 1.5 },
          thickness: 0.5,
          color: rgb(0.05, 0.4, 0.85),
        });

        const linkAnnotation = pdfDoc.context.obj({
          Type: PDFName.of('Annot'),
          Subtype: PDFName.of('Link'),
          Rect: [linkX, linkY - 2, linkX + linkTextWidth, linkY + linkFontSize],
          Border: [0, 0, 0],
          A: { Type: PDFName.of('Action'), S: PDFName.of('URI'), URI: PDFString.of(url) },
        });
        const linkRef = pdfDoc.context.register(linkAnnotation);
        const annots = page.node.get(PDFName.of('Annots'));
        if (annots instanceof PDFArray) {
          annots.push(linkRef);
        } else {
          page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([linkRef]));
        }
        newLine(16);
      }
    }
  }

  // Patient Documents Link
  if (documentsUrl?.trim()) {
    newLine(10);
    if (cursorY > 160) {
      drawText('Patient Documents', marginLeft, 10, true, rgb(0.05, 0.6, 0.65));
      newLine(14);

      const linkLabel = documentsUrl;
      const linkX = marginLeft + 8;
      const linkY = cursorY;
      const linkFontSize = 10;
      const linkTextWidth = font.widthOfTextAtSize(linkLabel, linkFontSize);

      // Draw underlined blue text
      page.drawText(linkLabel, { x: linkX, y: linkY, size: linkFontSize, font, color: rgb(0.05, 0.4, 0.85) });
      page.drawLine({
        start: { x: linkX, y: linkY - 1.5 },
        end: { x: linkX + linkTextWidth, y: linkY - 1.5 },
        thickness: 0.5,
        color: rgb(0.05, 0.4, 0.85),
      });

      // Add clickable URI annotation
      const linkAnnotation = pdfDoc.context.obj({
        Type: PDFName.of('Annot'),
        Subtype: PDFName.of('Link'),
        Rect: [linkX, linkY - 2, linkX + linkTextWidth, linkY + linkFontSize],
        Border: [0, 0, 0],
        A: {
          Type: PDFName.of('Action'),
          S: PDFName.of('URI'),
          URI: PDFString.of(documentsUrl),
        },
      });
      const linkRef = pdfDoc.context.register(linkAnnotation);
      const annots = page.node.get(PDFName.of('Annots'));
      if (annots instanceof PDFArray) {
        annots.push(linkRef);
      } else {
        page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([linkRef]));
      }

      newLine(16);
    }
  }

  // Doctor Signature (bottom right, above footer ~120px from bottom)
  if (doctor?.signature_path) {
    try {
      const sigRes = await fetch(doctor.signature_path);
      if (sigRes.ok) {
        const sigBytes = await sigRes.arrayBuffer();
        const sigImage = doctor.signature_path.toLowerCase().endsWith('.jpg') ||
          doctor.signature_path.toLowerCase().endsWith('.jpeg')
          ? await pdfDoc.embedJpg(sigBytes)
          : await pdfDoc.embedPng(sigBytes);

        const sigWidth = 140;
        const sigHeight = (sigImage.height / sigImage.width) * sigWidth;
        const sigX = pageWidth - sigWidth - marginRight;
        const sigY = 145;

        page.drawImage(sigImage, { x: sigX, y: sigY, width: sigWidth, height: sigHeight });
        page.drawText('Doctor Signature', { x: sigX, y: sigY - 12, size: 9, font, color: rgb(0.4, 0.4, 0.4) });
      }
    } catch (e) {
      console.error('Failed to embed signature image in PDF:', e);
    }
  }

  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
}

async function uploadPrescriptionPdf(doctorId: number, bookingId: number, pdfBytes: Uint8Array) {
  const path = `prescriptions/doctor-${doctorId}/booking-${bookingId}-${Date.now()}.pdf`;
  const { data, error } = await supabase.storage
    .from('maternita')
    .upload(path, pdfBytes, {
      cacheControl: '3600',
      upsert: true,
      contentType: 'application/pdf',
    });

  if (error) {
    console.error('Failed to upload prescription PDF:', error);
    throw new Error('Failed to upload prescription PDF');
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('maternita').getPublicUrl(data.path);

  return publicUrl;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, booking_id, doctor_id, customer_id, prescription_file, complaints, history, notes, image_url, documents_url, hyperlinks, medicine_items } = body;

    // Validate required fields
    if (!booking_id || !doctor_id || !customer_id) {
      return NextResponse.json(
        { error: 'Missing required fields: booking_id, doctor_id, customer_id' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date().toISOString();
    const appBaseUrl =
      process.env.APP_BASE_URL?.trim() ||
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      (() => {
        const proto = request.headers.get('x-forwarded-proto') || 'http';
        const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'localhost:3000';
        return `${proto}://${host}`;
      })();
    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system',
    };

    // Always generate and upload a PDF; if this fails, return an error
    let prescriptionPdfUrl: string | null = null;
    try {
      const doctor = await getDoctorSignature(doctor_id);

      // Fetch patient name and booking details for the PDF
      const readHeaders = {
        apikey: supabaseAnonKey!,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Accept-Profile': 'doctor_booking_system',
      };
      const [customerRes, bookingRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/customers?id=eq.${customer_id}&select=name`, { headers: readHeaders }),
        fetch(`${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}&select=booking_reference,appointment_date`, { headers: readHeaders }),
      ]);
      const customerRows = customerRes.ok ? await customerRes.json() : [];
      const bookingRows = bookingRes.ok ? await bookingRes.json() : [];

      // Fetch existing prescription count for numbering
      const countRes = await fetch(`${supabaseUrl}/rest/v1/prescriptions?select=id&order=id.asc`, { headers: readHeaders });
      const countRows = countRes.ok ? await countRes.json() : [];
      const prescriptionNumber = id ? Number(id) : (countRows.length + 1);

      const pdfBytes = await generatePrescriptionPdf({
        prescriptionText: prescription_file || '',
        notes: notes || null,
        complaints: complaints || null,
        history: history || null,
        image_url: image_url || null,
        doctor,
        patientName: customerRows[0]?.name || null,
        bookingReference: bookingRows[0]?.booking_reference || null,
        appointmentDate: bookingRows[0]?.appointment_date || null,
        prescriptionNumber,
        documentsUrl: documents_url || null,
        hyperlinks: Array.isArray(hyperlinks) ? hyperlinks : [],
        medicine_items: medicine_items || null,
      });
      prescriptionPdfUrl = await uploadPrescriptionPdf(doctor_id, booking_id, pdfBytes);
    } catch (pdfError: any) {
      console.error('Failed to generate/upload prescription PDF:', pdfError);
      return NextResponse.json(
        {
          error: 'Failed to generate or upload prescription PDF',
          details: pdfError?.message || String(pdfError),
        },
        { status: 500 }
      );
    }

    const payload: any = {
      booking_id,
      doctor_id,
      customer_id,
      prescription_file,
      complaints,
      history,
      notes,
      image_url: image_url || null,
      created_at: currentDateTime,
    };

    payload.prescription_pdf_url = prescriptionPdfUrl;

    // Helper: attempt DB write, retry without image_url if column doesn't exist yet
    const doDbWrite = async (payloadToSend: any, isUpdate: boolean): Promise<{ ok: boolean; data: any; error: any }> => {
      const url = isUpdate
        ? `${supabaseUrl}/rest/v1/prescriptions?id=eq.${id}`
        : `${supabaseUrl}/rest/v1/prescriptions`;
      const method = isUpdate ? 'PATCH' : 'POST';

      let res = await fetch(url, { method, headers, body: JSON.stringify(payloadToSend) });
      if (!res.ok) {
        const err = await res.json();
        // If the error is about an unknown column (image_url not in schema yet), retry without it
        const errMsg = JSON.stringify(err).toLowerCase();
        if (errMsg.includes('image_url') || errMsg.includes('column') || errMsg.includes('unknown')) {
          const { image_url: _dropped, ...payloadWithout } = payloadToSend;
          res = await fetch(url, { method, headers, body: JSON.stringify(payloadWithout) });
          if (!res.ok) {
            const err2 = await res.json();
            return { ok: false, data: null, error: err2 };
          }
        } else {
          return { ok: false, data: null, error: err };
        }
      }
      const data = await res.json();
      return { ok: true, data, error: null };
    };

    if (id) {
      const { ok, data: prescriptionData, error } = await doDbWrite(payload, true);
      if (!ok) {
        console.error('Failed to update prescription:', error);
        return NextResponse.json(
          { error: 'Failed to update prescription', details: error },
          { status: 500 }
        );
      }
      if (prescriptionPdfUrl) {
        try {
          await sendPrescriptionOnWhatsApp({
            bookingId: Number(booking_id),
            customerId: Number(customer_id),
            pdfUrl: prescriptionPdfUrl,
            currentDateTime,
            prescriptionId: Number(prescriptionData?.[0]?.id || id),
            appBaseUrl,
          });
        } catch (waError) {
          console.error('Failed to send prescription on WhatsApp:', waError);
        }
      }
      return NextResponse.json({
        success: true,
        message: 'Prescription updated successfully',
        data: prescriptionData[0],
      });
    } else {
      const { ok, data: prescriptionData, error } = await doDbWrite(payload, false);
      if (!ok) {
        console.error('Failed to create prescription:', error);
        return NextResponse.json(
          { error: 'Failed to create prescription', details: error },
          { status: 500 }
        );
      }
      if (prescriptionPdfUrl) {
        try {
          await sendPrescriptionOnWhatsApp({
            bookingId: Number(booking_id),
            customerId: Number(customer_id),
            pdfUrl: prescriptionPdfUrl,
            currentDateTime,
            prescriptionId: Number(prescriptionData?.[0]?.id),
            appBaseUrl,
          });
        } catch (waError) {
          console.error('Failed to send prescription on WhatsApp:', waError);
        }
      }
      return NextResponse.json({
        success: true,
        message: 'Prescription created successfully',
        data: prescriptionData[0],
      });
    }
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
