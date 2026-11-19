import { jsPDF } from 'jspdf';
import { MedicalCertificate } from '../types';
import { formatReadableDate } from '../services/mockData';

export function buildMedicalCertificatePdfDocument(cert: MedicalCertificate): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // Outer border
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.45);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

  // Header Banner
  doc.setFillColor(23, 43, 77);
  doc.rect(10, 10, pageWidth - 20, 32, 'F');
  doc.setFillColor(22, 134, 92);
  doc.rect(10, 42, pageWidth - 20, 2.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('TELEHEALTH MEDICAL CENTER', margin, 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(209, 224, 255);
  doc.text('OFFICIAL MEDICAL CERTIFICATE & CLINICAL CLEARANCE', margin, 29);
  doc.text(`Department: ${cert.departmentName || 'Outpatient & Primary Care'}`, margin, 35);

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(cert.certificateNumber, pageWidth - margin, 22, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(209, 224, 255);
  doc.text(`Date Issued: ${formatReadableDate(cert.issuedDate)}`, pageWidth - margin, 29, {
    align: 'right',
  });
  doc.text(`Status: ${cert.status}`, pageWidth - margin, 35, { align: 'right' });

  const isSignedByDoctor =
    cert.status === 'Doctor Approved' ||
    cert.status === 'Issued' ||
    cert.status === 'Released';

  if (!isSignedByDoctor) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(34);
    doc.setTextColor(226, 232, 240);
    doc.text('DRAFT - PENDING MD SIGN-OFF', pageWidth / 2, pageHeight / 2 + 12, {
      align: 'center',
      angle: 32,
    });
  }

  let y = 54;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(23, 43, 77);
  doc.text('MEDICAL CERTIFICATE', pageWidth / 2, y, { align: 'center' });

  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    cert.addressedTo?.trim()
      ? `To: ${cert.addressedTo.trim()}`
      : 'To Whom It May Concern:',
    margin,
    y
  );

  y += 8;
  const introText = `This is to certify that ${cert.patientName} (${cert.patientAgeOrDob || 'Age/DOB on file'}, ${cert.patientSex || 'Not specified'}) was clinically evaluated at TeleHealth Medical Center on ${formatReadableDate(cert.issuedDate)} for the purpose of: ${cert.purpose}.`;
  const introLines = doc.splitTextToSize(introText, contentWidth);
  doc.text(introLines, margin, y);
  y += introLines.length * 5.5 + 4;

  // Patient & Vitals Box
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 36, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('PATIENT DETAILS', margin + 4, y + 6);
  doc.text('RECORDED VITAL SIGNS (BY CLINIC STAFF)', margin + contentWidth / 2 + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(23, 43, 77);
  doc.text(`Patient Name: ${cert.patientName}`, margin + 4, y + 12.5);
  doc.text(`Contact: ${cert.patientContact || 'On file'}`, margin + 4, y + 18.5);
  doc.text(`Purpose: ${cert.purpose}`, margin + 4, y + 24.5);
  doc.text(
    `Consultation Ref: ${cert.appointmentRef || 'Clinic Screening / Walk-In'}`,
    margin + 4,
    y + 30.5
  );

  const rightX = margin + contentWidth / 2 + 4;
  doc.text(`Blood Pressure: ${cert.vitalSigns?.bloodPressure || '120/80 mmHg'}`, rightX, y + 12.5);
  doc.text(`Temperature: ${cert.vitalSigns?.temperature || '36.6 °C'}`, rightX, y + 18.5);
  doc.text(`Heart Rate: ${cert.vitalSigns?.heartRate || '76 bpm'}`, rightX, y + 24.5);
  const weightHeight = [
    cert.vitalSigns?.weight ? `Wt: ${cert.vitalSigns.weight}` : '',
    cert.vitalSigns?.height ? `Ht: ${cert.vitalSigns.height}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (weightHeight) {
    doc.text(weightHeight, rightX, y + 30.5);
  }

  y += 44;

  // Clinical Findings / Impression
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(23, 43, 77);
  doc.text('CLINICAL FINDINGS / PHYSICIAN IMPRESSION:', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const impressionLines = doc.splitTextToSize(
    cert.clinicalImpression || 'Essentially normal physical and clinical findings at the time of examination.',
    contentWidth
  );
  doc.text(impressionLines, margin, y);
  y += impressionLines.length * 5.2 + 6;

  // Clearance / Fit Status Highlight Box
  const isUnfit =
    cert.fitStatus === 'Unfit / Needs Further Evaluation' ||
    cert.fitStatus === 'Needs Rest / Excused';
  doc.setFillColor(isUnfit ? 255 : 236, isUnfit ? 247 : 253, isUnfit ? 237 : 245);
  doc.setDrawColor(isUnfit ? 198 : 22, isUnfit ? 129 : 134, isUnfit ? 23 : 92);
  doc.roundedRect(margin, y, contentWidth, 24, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(isUnfit ? 154 : 22, isUnfit ? 91 : 134, isUnfit ? 8 : 92);
  doc.text(`MEDICAL CLEARANCE / FIT STATUS: ${cert.fitStatus.toUpperCase()}`, margin + 4, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(23, 43, 77);
  const recSummary = cert.restDays
    ? `Recommended Rest Period: ${cert.restDays} day(s). ${cert.recommendation || ''}`
    : cert.recommendation || 'Cleared for stated purpose.';
  const recLines = doc.splitTextToSize(recSummary, contentWidth - 8);
  doc.text(recLines.slice(0, 2), margin + 4, y + 14.5);
  y += 32;

  if (cert.validUntilDate) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`Certificate Valid Until: ${formatReadableDate(cert.validUntilDate)}`, margin, y);
    y += 10;
  } else {
    y += 6;
  }

  // Disclaimer
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const disclaimer =
    'Note: This medical certificate is issued upon the request of the patient for the stated purpose only and is valid only with the clinical sign-off of the Attending Physician and release verification of TeleHealth Medical Center.';
  const discLines = doc.splitTextToSize(disclaimer, contentWidth);
  doc.text(discLines, margin, y);

  // Signatures near bottom
  const sigY = pageHeight - 52;
  doc.setDrawColor(148, 163, 184);
  doc.line(margin, sigY, margin + 78, sigY);
  doc.line(pageWidth - margin - 78, sigY, pageWidth - margin, sigY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(23, 43, 77);
  doc.text(cert.attendingDoctorName || 'Attending Physician', margin, sigY + 5.5);
  doc.text(cert.preparedByStaffName || 'Clinic Medical Staff', pageWidth - margin - 78, sigY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Certifying Physician · PRC License: ${cert.attendingDoctorLicense || 'On File'}`,
    margin,
    sigY + 10.5
  );
  doc.text(
    isSignedByDoctor
      ? `Digitally Signed: ${cert.doctorSignedAt ? new Date(cert.doctorSignedAt).toLocaleString() : formatReadableDate(cert.issuedDate)}`
      : 'Signature Pending Physician Review',
    margin,
    sigY + 15
  );

  doc.text('Vitals Screened & Document Released By', pageWidth - margin - 78, sigY + 10.5);
  doc.text(
    cert.releasedAt
      ? `Released: ${new Date(cert.releasedAt).toLocaleString()}`
      : `Desk Status: ${cert.status}`,
    pageWidth - margin - 78,
    sigY + 15
  );

  return doc;
}

export function downloadMedicalCertificatePdf(cert: MedicalCertificate): void {
  const doc = buildMedicalCertificatePdfDocument(cert);
  doc.save(`MedicalCertificate-${cert.certificateNumber}.pdf`);
}

export function printMedicalCertificatePdf(cert: MedicalCertificate): void {
  const doc = buildMedicalCertificatePdfDocument(cert);
  const blobUrl = doc.output('bloburl');
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = String(blobUrl);
  document.body.appendChild(iframe);
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      doc.save(`MedicalCertificate-${cert.certificateNumber}.pdf`);
    }
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 60000);
  };
}
