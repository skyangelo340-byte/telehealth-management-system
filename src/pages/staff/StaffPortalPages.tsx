import React, { useState, useMemo } from 'react';
import {
  FileCheck2,
  FileText,
  Printer,
  Download,
  PlusCircle,
  Search,
  Users,
  CheckCircle2,
  Clock,
  Activity,
  Stethoscope,
  Send,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  User,
  PatientProfile,
  DoctorProfile,
  Appointment,
  MedicalCertificate,
  NotificationItem,
  ScreenId,
} from '../../types';
import { DEMO_TODAY, formatReadableDate } from '../../services/mockData';
import {
  NeuCard,
  NeuButton,
  NeuInput,
  NeuSelect,
  NeuTextarea,
} from '../../components/ui/NeumorphicPrimitives';
import {
  downloadMedicalCertificatePdf,
  printMedicalCertificatePdf,
} from '../../utils/medicalCertificatePdf';

interface StaffPortalPagesProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  staffUser: User;
  patients: PatientProfile[];
  doctors: DoctorProfile[];
  appointments: Appointment[];
  medicalCertificates: MedicalCertificate[];
  onSaveMedicalCertificate: (cert: MedicalCertificate) => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
}

const PURPOSES: MedicalCertificate['purpose'][] = [
  'Pre-Employment / Work',
  'Fit-to-Work Clearance',
  'School / OJT Requirement',
  'Sick Leave / Medical Excuse',
  'Immunization / Vaccine Clearance',
  'TB DOTS Treatment Clearance',
  'Anti-Rabies Completion Clearance',
  'Travel / Sports Clearance',
  'General Medical Clearance',
];

export const StaffPortalPages: React.FC<StaffPortalPagesProps> = ({
  currentScreen,
  onNavigate,
  staffUser,
  patients,
  doctors,
  appointments,
  medicalCertificates,
  onSaveMedicalCertificate,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) => {
  const activeDoctors = useMemo(
    () => doctors.filter((d) => d.status !== 'Inactive' && d.status !== 'Resigned'),
    [doctors]
  );

  const defaultDoc = activeDoctors[0] || doctors[0];

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [formToast, setFormToast] = useState('');
  const [formError, setFormError] = useState('');

  // Form state for Staff Intake, Vitals & Endorsement / Release
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientAgeOrDob, setPatientAgeOrDob] = useState('');
  const [patientSex, setPatientSex] = useState('Female');
  const [patientContact, setPatientContact] = useState('');
  const [addressedTo, setAddressedTo] = useState('');
  const [purpose, setPurpose] = useState<MedicalCertificate['purpose']>('Pre-Employment / Work');
  const [attendingDoctorId, setAttendingDoctorId] = useState(defaultDoc?.id || '');
  const [bp, setBp] = useState('120/80 mmHg');
  const [temp, setTemp] = useState('36.5 °C');
  const [hr, setHr] = useState('76 bpm');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [staffIntakeNotes, setStaffIntakeNotes] = useState('');

  const staffNotifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.recipientRole === 'staff' &&
          (!n.recipientId || n.recipientId === staffUser.id || n.recipientId === 'staff-all')
      ),
    [notifications, staffUser.id]
  );

  const editingCert = useMemo(
    () => (editingCertId ? medicalCertificates.find((c) => c.id === editingCertId) : undefined),
    [editingCertId, medicalCertificates]
  );

  const incomingRequests = medicalCertificates.filter(
    (c) =>
      c.status === 'Pending Request' ||
      c.status === 'Staff Screening' ||
      c.status === 'Processing'
  );
  const awaitingDoctorReview = medicalCertificates.filter(
    (c) => c.status === 'Pending Doctor Review'
  );
  const readyToRelease = medicalCertificates.filter(
    (c) => c.status === 'Doctor Approved'
  );
  const releasedCertificates = medicalCertificates.filter(
    (c) => c.status === 'Issued' || c.status === 'Released'
  );

  const showToast = (msg: string) => {
    setFormToast(msg);
    setTimeout(() => setFormToast(''), 4000);
  };

  const resetForm = () => {
    setEditingCertId(null);
    setSelectedPatientId('');
    setSelectedAppointmentId('');
    setPatientName('');
    setPatientAgeOrDob('');
    setPatientSex('Female');
    setPatientContact('');
    setAddressedTo('');
    setPurpose('Pre-Employment / Work');
    setAttendingDoctorId(defaultDoc?.id || '');
    setBp('120/80 mmHg');
    setTemp('36.5 °C');
    setHr('76 bpm');
    setWeight('');
    setHeight('');
    setStaffIntakeNotes('');
    setFormError('');
  };

  const loadCertificateIntoForm = (cert: MedicalCertificate) => {
    setEditingCertId(cert.id);
    setSelectedPatientId(cert.patientId || '');
    setSelectedAppointmentId(cert.appointmentId || '');
    setPatientName(cert.patientName);
    setPatientAgeOrDob(cert.patientAgeOrDob);
    setPatientSex(cert.patientSex);
    setPatientContact(cert.patientContact);
    setAddressedTo(cert.addressedTo || '');
    setPurpose(cert.purpose);
    setAttendingDoctorId(cert.attendingDoctorId || defaultDoc?.id || '');
    setBp(
      cert.vitalSigns?.bloodPressure && cert.vitalSigns.bloodPressure !== 'Pending Staff Vitals'
        ? cert.vitalSigns.bloodPressure
        : '120/80 mmHg'
    );
    setTemp(
      cert.vitalSigns?.temperature && cert.vitalSigns.temperature !== 'Pending Staff Vitals'
        ? cert.vitalSigns.temperature
        : '36.5 °C'
    );
    setHr(
      cert.vitalSigns?.heartRate && cert.vitalSigns.heartRate !== 'Pending Staff Vitals'
        ? cert.vitalSigns.heartRate
        : '76 bpm'
    );
    setWeight(cert.vitalSigns?.weight || '');
    setHeight(cert.vitalSigns?.height || '');
    setStaffIntakeNotes(cert.staffIntakeNotes || cert.patientRequestNotes || '');
    setFormError('');
  };

  const prefillFromPatient = (pat: PatientProfile, linkedApt?: Appointment) => {
    resetForm();
    setSelectedPatientId(pat.id);
    setPatientName(pat.fullName);
    setPatientAgeOrDob(pat.dateOfBirth);
    setPatientSex(pat.sex);
    setPatientContact(pat.contactNumber || pat.email);
    if (linkedApt) {
      setSelectedAppointmentId(linkedApt.id);
      setAttendingDoctorId(linkedApt.doctorId);
      setStaffIntakeNotes(
        `Linked Visit ${linkedApt.referenceNumber} (${linkedApt.status}): ${linkedApt.reasonForVisit}`
      );
    }
    onNavigate('staff-medical-certificates');
  };

  const buildDraftRecord = (
    targetStatus: MedicalCertificate['status']
  ): MedicalCertificate | null => {
    if (!patientName.trim()) {
      setFormError('Ilagay ang buong pangalan ng pasyente (Patient Full Name is required).');
      return null;
    }
    const chosenDoctor =
      doctors.find((d) => d.id === attendingDoctorId) || defaultDoc;
    if (!chosenDoctor) {
      setFormError('Pumili ng certifying physician na mag-a-approve ng Medical Certificate.');
      return null;
    }

    const nowIso = new Date().toISOString();
    const certNumber =
      editingCert?.certificateNumber ||
      `MC-2026-${String(1001 + medicalCertificates.length).padStart(4, '0')}`;
    const linkedApt = appointments.find((a) => a.id === selectedAppointmentId);

    return {
      id: editingCert?.id || `mc-${Date.now()}`,
      certificateNumber: certNumber,
      patientId: selectedPatientId || editingCert?.patientId || undefined,
      patientName: patientName.trim(),
      patientAgeOrDob: patientAgeOrDob.trim() || 'On File',
      patientSex,
      patientContact: patientContact.trim() || 'On File',
      patientAddress: editingCert?.patientAddress,
      addressedTo: addressedTo.trim() || undefined,
      purpose,
      appointmentId: linkedApt?.id || editingCert?.appointmentId,
      appointmentRef: linkedApt?.referenceNumber || editingCert?.appointmentRef,
      patientRequestNotes: editingCert?.patientRequestNotes,
      staffIntakeNotes:
        staffIntakeNotes.trim() ||
        'Vital signs and patient identity verified at clinic desk.',
      attendingDoctorId: chosenDoctor.id,
      attendingDoctorName: chosenDoctor.fullName,
      attendingDoctorLicense: chosenDoctor.licenseNumber,
      departmentName: chosenDoctor.departmentName,
      vitalSigns: {
        bloodPressure: bp.trim() || '120/80 mmHg',
        temperature: temp.trim() || '36.5 °C',
        heartRate: hr.trim() || '76 bpm',
        weight: weight.trim() || undefined,
        height: height.trim() || undefined,
      },
      clinicalImpression:
        editingCert?.clinicalImpression &&
        (editingCert.status === 'Doctor Approved' ||
          editingCert.status === 'Issued' ||
          editingCert.status === 'Released')
          ? editingCert.clinicalImpression
          : linkedApt?.consultationSummary ||
            `Pending physician clinical review. Staff Screening Notes: ${
              staffIntakeNotes.trim() || 'Vitals recorded at desk.'
            }`,
      recommendation:
        editingCert?.recommendation || 'Pending Attending Physician sign-off.',
      fitStatus: editingCert?.fitStatus || 'Fit to Work / Study',
      restDays: editingCert?.restDays,
      validUntilDate: editingCert?.validUntilDate,
      issuedDate: editingCert?.issuedDate || DEMO_TODAY,
      preparedByStaffName: staffUser.fullName,
      doctorSignedAt: editingCert?.doctorSignedAt,
      doctorDeclineReason: editingCert?.doctorDeclineReason,
      releasedAt: targetStatus === 'Released' ? nowIso : editingCert?.releasedAt,
      status: targetStatus,
      createdAt: editingCert?.createdAt || nowIso,
      updatedAt: nowIso,
    };
  };

  const handleSaveScreeningDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const record = buildDraftRecord('Staff Screening');
    if (!record) return;
    onSaveMedicalCertificate(record);
    setFormError('');
    showToast(
      `Saved ${record.certificateNumber} as Staff Screening draft for ${record.patientName}.`
    );
    loadCertificateIntoForm(record);
  };

  const handleEndorseToDoctor = () => {
    const record = buildDraftRecord('Pending Doctor Review');
    if (!record) return;
    onSaveMedicalCertificate(record);
    setFormError('');
    showToast(
      `Endorsed ${record.certificateNumber} to ${record.attendingDoctorName} for clinical review & digital signature.`
    );
    resetForm();
  };

  const handleReleaseSignedCertificate = (cert: MedicalCertificate) => {
    if (cert.status !== 'Doctor Approved') return;
    const nowIso = new Date().toISOString();
    const released: MedicalCertificate = {
      ...cert,
      preparedByStaffName: staffUser.fullName,
      releasedAt: nowIso,
      status: 'Released',
      updatedAt: nowIso,
    };
    onSaveMedicalCertificate(released);
    showToast(
      `Official Medical Certificate ${released.certificateNumber} released to ${released.patientName}!`
    );
    if (editingCertId === cert.id) resetForm();
  };

  // STAFF NOTIFICATIONS SCREEN
  if (currentScreen === 'staff-notifications') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">Staff Notifications</h1>
            <p className="text-xs text-[#64748B]">
              Alerts for incoming patient Medical Certificate requests and physician sign-offs ready for release.
            </p>
          </div>
          {staffNotifications.some((n) => !n.read) && (
            <NeuButton size="sm" onClick={onMarkAllNotificationsRead}>
              Mark All as Read
            </NeuButton>
          )}
        </div>

        <div className="space-y-3">
          {staffNotifications.length === 0 ? (
            <NeuCard className="text-center py-10 text-xs text-[#64748B]">
              No Medical Certificate notifications right now.
            </NeuCard>
          ) : (
            staffNotifications.map((n) => (
              <NeuCard
                key={n.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#3478F6]">{n.type}</span>
                    {!n.read && (
                      <span className="px-2 py-0.5 rounded-full bg-[#16865C]/15 text-[#16865C] font-bold">
                        New
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-[#172B4D]">{n.title}</div>
                  <p className="text-xs text-[#64748B]">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <NeuButton
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      onMarkNotificationRead(n.id);
                      onNavigate('staff-medical-certificates');
                    }}
                  >
                    Open MedCert Desk
                  </NeuButton>
                </div>
              </NeuCard>
            ))
          )}
        </div>
      </div>
    );
  }

  // STAFF PATIENTS & CONSULTATIONS LOOKUP SCREEN
  if (currentScreen === 'staff-patients') {
    const filteredPatients = patients.filter(
      (p) =>
        !searchQuery.trim() ||
        p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">
              Patient &amp; Consultation Lookup
            </h1>
            <p className="text-xs text-[#64748B]">
              Verify a patient’s completed consultation and start Staff Vitals Screening before endorsing to the Physician.
            </p>
          </div>
          <NeuButton
            variant="primary"
            icon={<PlusCircle className="w-4 h-4" />}
            onClick={() => {
              resetForm();
              onNavigate('staff-medical-certificates');
            }}
          >
            New Walk-In Screening
          </NeuButton>
        </div>

        <NeuCard>
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
            <input
              type="search"
              placeholder="Search patient by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="neu-inset w-full rounded-xl pl-10 pr-4 py-2 text-sm text-[#172B4D]"
            />
          </div>
        </NeuCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredPatients.length === 0 ? (
            <NeuCard className="lg:col-span-2 text-center py-10 text-xs text-[#64748B]">
              No matching patient profiles found. You can still encode walk-in patient details directly on the Medical Certificate Desk.
            </NeuCard>
          ) : (
            filteredPatients.map((pat) => {
              const patApts = appointments.filter((a) => a.patientId === pat.id);
              const latestCompleted =
                patApts.find((a) => a.status === 'Completed') || patApts[0];
              return (
                <NeuCard key={pat.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-base font-bold text-[#172B4D]">{pat.fullName}</div>
                      <div className="text-xs text-[#64748B]">
                        DOB: {pat.dateOfBirth} · {pat.sex} · {pat.contactNumber || pat.email}
                      </div>
                    </div>
                    <NeuButton
                      size="sm"
                      variant="primary"
                      onClick={() => prefillFromPatient(pat, latestCompleted)}
                    >
                      Start MedCert Screening
                    </NeuButton>
                  </div>
                  {latestCompleted && (
                    <div className="neu-inset rounded-xl p-3 text-xs space-y-1">
                      <div className="font-semibold text-[#3478F6]">
                        Latest Visit: {latestCompleted.referenceNumber} · {latestCompleted.doctorName} ({latestCompleted.status})
                      </div>
                      <div className="text-[#64748B] line-clamp-2">
                        {latestCompleted.consultationSummary || latestCompleted.reasonForVisit}
                      </div>
                    </div>
                  )}
                </NeuCard>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // STAFF MEDICAL CERTIFICATE INTAKE, VITALS & RELEASE DESK
  if (currentScreen === 'staff-medical-certificates') {
    const filteredCerts = medicalCertificates.filter((c) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'INCOMING' &&
          (c.status === 'Pending Request' ||
            c.status === 'Staff Screening' ||
            c.status === 'Processing')) ||
        (statusFilter === 'DOCTOR' && c.status === 'Pending Doctor Review') ||
        (statusFilter === 'APPROVED' && c.status === 'Doctor Approved') ||
        (statusFilter === 'RELEASED' &&
          (c.status === 'Released' || c.status === 'Issued'));
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        c.certificateNumber.toLowerCase().includes(q) ||
        c.patientName.toLowerCase().includes(q) ||
        c.purpose.toLowerCase().includes(q) ||
        c.attendingDoctorName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    const isEditingSignedOrReleased =
      editingCert &&
      (editingCert.status === 'Doctor Approved' ||
        editingCert.status === 'Issued' ||
        editingCert.status === 'Released');

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">
              Medical Certificate Intake, Vitals &amp; Release Desk
            </h1>
            <p className="text-xs text-[#64748B]">
              Realistic Clinical Governance: Staff collects patient vitals &amp; links consultation → Attending Physician evaluates &amp; signs → Staff prints &amp; releases official PDF.
            </p>
          </div>
          <NeuButton size="sm" onClick={resetForm} icon={<PlusCircle className="w-4 h-4" />}>
            New Walk-In Screening
          </NeuButton>
        </div>

        {formToast && (
          <div className="neu-raised rounded-xl p-3 text-xs font-semibold text-[#16865C] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{formToast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Staff Intake & Vitals Form (or Release Panel if Doctor already signed) */}
          <NeuCard className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/5">
              <h2 className="text-base font-bold text-[#172B4D] flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#3478F6]" />
                <span>
                  {editingCert
                    ? `${editingCert.certificateNumber} · ${editingCert.status}`
                    : 'Step 1: Patient Intake & Vitals Screening'}
                </span>
              </h2>
              {editingCertId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-[#3478F6] font-semibold hover:underline cursor-pointer"
                >
                  Clear / New Screening
                </button>
              )}
            </div>

            {isEditingSignedOrReleased && editingCert ? (
              <div className="space-y-4">
                <div className="neu-inset rounded-xl p-4 bg-[#16865C]/10 border border-[#16865C]/25 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#16865C]">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      Physician Signed &amp; Certified by {editingCert.attendingDoctorName} (PRC:{' '}
                      {editingCert.attendingDoctorLicense})
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#172B4D]">
                    {editingCert.patientName} — {editingCert.purpose}
                  </div>
                  <div className="text-xs text-[#475569]">
                    <strong>Clinical Findings:</strong> {editingCert.clinicalImpression}
                  </div>
                  <div className="text-xs text-[#475569]">
                    <strong>Fit Status:</strong> {editingCert.fitStatus}
                    {editingCert.restDays ? ` · Rest Days: ${editingCert.restDays} day(s)` : ''} ·{' '}
                    <strong>Recommendation:</strong> {editingCert.recommendation}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Vital Signs: BP {editingCert.vitalSigns.bloodPressure} · Temp{' '}
                    {editingCert.vitalSigns.temperature} · HR {editingCert.vitalSigns.heartRate}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-black/5">
                  <NeuButton
                    icon={<Printer className="w-4 h-4" />}
                    onClick={() => printMedicalCertificatePdf(editingCert)}
                  >
                    Print Physical Copy
                  </NeuButton>
                  <NeuButton
                    icon={<Download className="w-4 h-4" />}
                    onClick={() => downloadMedicalCertificatePdf(editingCert)}
                  >
                    Download PDF
                  </NeuButton>
                  {editingCert.status === 'Doctor Approved' && (
                    <NeuButton
                      variant="primary"
                      icon={<CheckCircle2 className="w-4 h-4" />}
                      onClick={() => handleReleaseSignedCertificate(editingCert)}
                    >
                      Mark Released &amp; Notify Patient
                    </NeuButton>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveScreeningDraft} className="space-y-4" noValidate>
                {editingCert?.patientRequestNotes && (
                  <div className="neu-inset rounded-xl p-3 text-xs space-y-1 bg-[#3478F6]/5">
                    <div className="font-bold text-[#3478F6]">Patient Request Notes:</div>
                    <p className="text-[#172B4D]">{editingCert.patientRequestNotes}</p>
                  </div>
                )}

                {editingCert?.status === 'Declined / Needs Check-Up' && (
                  <div className="neu-inset rounded-xl p-3 text-xs space-y-1 bg-[#C63D4D]/10 text-[#C63D4D]">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Returned by Physician (Needs Check-Up / Re-Verification)</span>
                    </div>
                    <p>{editingCert.doctorDeclineReason}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <NeuSelect
                    label="Select Registered Patient (Optional)"
                    value={selectedPatientId}
                    onChange={(e) => {
                      const pId = e.target.value;
                      setSelectedPatientId(pId);
                      const pat = patients.find((p) => p.id === pId);
                      if (pat) {
                        setPatientName(pat.fullName);
                        setPatientAgeOrDob(pat.dateOfBirth);
                        setPatientSex(pat.sex);
                        setPatientContact(pat.contactNumber || pat.email);
                      }
                    }}
                    options={[
                      { value: '', label: '-- Manual / Walk-In Patient --' },
                      ...patients.map((p) => ({
                        value: p.id,
                        label: `${p.fullName} (${p.email})`,
                      })),
                    ]}
                  />

                  <NeuSelect
                    label="Link Consultation / Check-Up Record"
                    value={selectedAppointmentId}
                    onChange={(e) => {
                      const aId = e.target.value;
                      setSelectedAppointmentId(aId);
                      const apt = appointments.find((a) => a.id === aId);
                      if (apt) {
                        setSelectedPatientId(apt.patientId);
                        setPatientName(apt.patientName);
                        setPatientAgeOrDob(apt.patientDob);
                        setPatientSex(apt.patientSex);
                        setPatientContact(apt.patientContact || apt.patientEmail);
                        setAttendingDoctorId(apt.doctorId);
                        if (!staffIntakeNotes.trim()) {
                          setStaffIntakeNotes(
                            `Linked Consultation ${apt.referenceNumber} (${apt.status}): ${apt.reasonForVisit}`
                          );
                        }
                      }
                    }}
                    options={[
                      { value: '', label: '-- Walk-In Screening (No Linked Visit) --' },
                      ...appointments
                        .filter((a) => !selectedPatientId || a.patientId === selectedPatientId)
                        .map((a) => ({
                          value: a.id,
                          label: `${a.referenceNumber} · ${a.patientName} (${a.status} · ${a.doctorName})`,
                        })),
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <NeuInput
                    label="Patient Full Name"
                    required
                    placeholder="e.g., Juan Dela Cruz"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                  />
                  <NeuInput
                    label="Age or Date of Birth"
                    placeholder="e.g., 28 yrs / 1998-05-12"
                    value={patientAgeOrDob}
                    onChange={(e) => setPatientAgeOrDob(e.target.value)}
                  />
                  <NeuSelect
                    label="Sex"
                    value={patientSex}
                    onChange={(e) => setPatientSex(e.target.value)}
                    options={[
                      { value: 'Female', label: 'Female' },
                      { value: 'Male', label: 'Male' },
                      { value: 'Intersex / Other', label: 'Intersex / Other' },
                    ]}
                  />
                  <NeuInput
                    label="Contact Number / Email"
                    placeholder="09171234567"
                    value={patientContact}
                    onChange={(e) => setPatientContact(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <NeuSelect
                    label="Purpose of Medical Certificate"
                    required
                    value={purpose}
                    onChange={(e) =>
                      setPurpose(e.target.value as MedicalCertificate['purpose'])
                    }
                    options={PURPOSES.map((p) => ({ value: p, label: p }))}
                  />
                  <NeuSelect
                    label="Endorse to Certifying Physician"
                    required
                    value={attendingDoctorId}
                    onChange={(e) => setAttendingDoctorId(e.target.value)}
                    options={activeDoctors.map((d) => ({
                      value: d.id,
                      label: `${d.fullName} — ${d.specialty}`,
                    }))}
                  />
                </div>

                <NeuInput
                  label="Addressed To (Company / HR / School — Optional)"
                  placeholder="e.g., To Whom It May Concern / ABC Corp HR"
                  value={addressedTo}
                  onChange={(e) => setAddressedTo(e.target.value)}
                />

                {/* Vital Signs Collected by Staff */}
                <div className="neu-inset rounded-xl p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[#172B4D] flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#3478F6]" />
                    <span>Vital Signs Taken by Clinic Staff</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <NeuInput
                      label="BP"
                      value={bp}
                      onChange={(e) => setBp(e.target.value)}
                      placeholder="120/80 mmHg"
                    />
                    <NeuInput
                      label="Temp"
                      value={temp}
                      onChange={(e) => setTemp(e.target.value)}
                      placeholder="36.5 °C"
                    />
                    <NeuInput
                      label="Heart Rate"
                      value={hr}
                      onChange={(e) => setHr(e.target.value)}
                      placeholder="76 bpm"
                    />
                    <NeuInput
                      label="Weight"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="62 kg"
                    />
                    <NeuInput
                      label="Height"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="168 cm"
                    />
                  </div>
                </div>

                <NeuTextarea
                  label="Staff Intake / Triage Notes for Physician"
                  rows={2}
                  placeholder="e.g., Patient presents with valid ID and completed CBC/X-ray for pre-employment clearance; endorsed for doctor clinical evaluation and signature."
                  value={staffIntakeNotes}
                  onChange={(e) => setStaffIntakeNotes(e.target.value)}
                />

                <div className="neu-inset rounded-xl p-3 text-[11px] text-[#64748B] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#3478F6] shrink-0 mt-0.5" />
                  <span>
                    <strong>Clinical Governance Rule:</strong> Clinic Staff records patient intake and vital signs, then endorses the request to the Attending Physician. Only the licensed Physician can certify clinical findings and sign off before Staff releases the official PDF.
                  </span>
                </div>

                {formError && (
                  <p className="text-xs font-semibold text-[#C63D4D]">{formError}</p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-black/5">
                  <NeuButton type="submit" size="sm">
                    Save Screening Draft
                  </NeuButton>
                  <NeuButton
                    type="button"
                    variant="primary"
                    icon={<Send className="w-4 h-4" />}
                    onClick={handleEndorseToDoctor}
                  >
                    Endorse to Doctor for Review &amp; Sign-Off
                  </NeuButton>
                </div>
              </form>
            )}
          </NeuCard>

          {/* RIGHT: Requests & Pipeline Queue */}
          <div className="lg:col-span-5 space-y-4">
            <NeuCard size="sm" className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-2.5" />
                <input
                  type="search"
                  placeholder="Search MC number, patient, doctor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="neu-inset w-full rounded-xl pl-10 pr-4 py-2 text-xs text-[#172B4D]"
                />
              </div>
              <div className="neu-inset p-1 rounded-xl grid grid-cols-5 gap-1 text-[10.5px] font-semibold">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'INCOMING', label: 'Intake' },
                  { id: 'DOCTOR', label: 'With MD' },
                  { id: 'APPROVED', label: 'Signed' },
                  { id: 'RELEASED', label: 'Released' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`py-1.5 rounded-lg transition-all cursor-pointer truncate px-1 ${
                      statusFilter === tab.id
                        ? 'bg-[#3478F6] text-white'
                        : 'text-[#64748B] hover:text-[#172B4D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </NeuCard>

            <div className="space-y-3 max-h-[700px] overflow-y-auto pr-1">
              {filteredCerts.length === 0 ? (
                <NeuCard className="text-center py-10 space-y-2">
                  <FileText className="w-7 h-7 text-[#64748B] mx-auto" />
                  <div className="text-sm font-bold text-[#172B4D]">
                    No Certificates in This Queue
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Patient requests or walk-in intakes will appear here across each clinical stage.
                  </p>
                </NeuCard>
              ) : (
                filteredCerts.map((cert) => {
                  const isDoctorSigned = cert.status === 'Doctor Approved';
                  const isReleased = cert.status === 'Released' || cert.status === 'Issued';
                  const isDeclined = cert.status === 'Declined / Needs Check-Up';

                  return (
                    <NeuCard key={cert.id} className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono-tabular font-bold text-[#3478F6]">
                          {cert.certificateNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            isReleased
                              ? 'bg-[#16865C]/15 text-[#16865C]'
                              : isDoctorSigned
                                ? 'bg-[#3478F6]/15 text-[#3478F6]'
                                : isDeclined
                                  ? 'bg-[#C63D4D]/15 text-[#C63D4D]'
                                  : 'bg-[#C68117]/15 text-[#C68117]'
                          }`}
                        >
                          {cert.status}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#172B4D]">{cert.patientName}</div>
                        <div className="text-xs text-[#64748B]">
                          {cert.purpose} · MD: {cert.attendingDoctorName}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          Vitals: {cert.vitalSigns?.bloodPressure || 'Pending'} ·{' '}
                          {formatReadableDate(cert.issuedDate)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/5">
                        {!isDoctorSigned && !isReleased && (
                          <NeuButton
                            size="sm"
                            variant="primary"
                            onClick={() => loadCertificateIntoForm(cert)}
                          >
                            Screen / Endorse to MD
                          </NeuButton>
                        )}
                        {isDoctorSigned && (
                          <>
                            <NeuButton
                              size="sm"
                              variant="primary"
                              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              onClick={() => handleReleaseSignedCertificate(cert)}
                            >
                              Release to Patient
                            </NeuButton>
                            <NeuButton
                              size="sm"
                              icon={<Printer className="w-3.5 h-3.5" />}
                              onClick={() => printMedicalCertificatePdf(cert)}
                            >
                              Print
                            </NeuButton>
                          </>
                        )}
                        {isReleased && (
                          <>
                            <NeuButton
                              size="sm"
                              icon={<Printer className="w-3.5 h-3.5" />}
                              onClick={() => printMedicalCertificatePdf(cert)}
                            >
                              Print
                            </NeuButton>
                            <NeuButton
                              size="sm"
                              variant="primary"
                              icon={<Download className="w-3.5 h-3.5" />}
                              onClick={() => downloadMedicalCertificatePdf(cert)}
                            >
                              PDF
                            </NeuButton>
                          </>
                        )}
                      </div>
                    </NeuCard>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // DEFAULT: STAFF DASHBOARD
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#3478F6]">
            Clinic Staff Workspace · Medical Certificate Services
          </div>
          <h1 className="text-2xl font-bold text-[#172B4D]">
            Welcome, {staffUser.fullName}
          </h1>
          <p className="text-xs text-[#64748B]">
            Screen patient requests &amp; vitals, endorse to the Attending Physician for clinical sign-off, and print/release signed Medical Certificates.
          </p>
        </div>

        <NeuButton
          variant="primary"
          size="lg"
          icon={<PlusCircle className="w-4 h-4" />}
          onClick={() => onNavigate('staff-medical-certificates')}
        >
          Open MedCert Intake &amp; Release Desk
        </NeuButton>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Incoming / Staff Screening',
            value: incomingRequests.length,
            icon: <Clock className="w-5 h-5 text-[#C68117]" />,
          },
          {
            label: 'With Physician for Sign-Off',
            value: awaitingDoctorReview.length,
            icon: <Stethoscope className="w-5 h-5 text-[#3478F6]" />,
          },
          {
            label: 'Signed by MD (Ready to Release)',
            value: readyToRelease.length,
            icon: <ShieldCheck className="w-5 h-5 text-[#3478F6]" />,
          },
          {
            label: 'Released to Patients',
            value: releasedCertificates.length,
            icon: <FileCheck2 className="w-5 h-5 text-[#16865C]" />,
          },
        ].map((kpi) => (
          <NeuCard key={kpi.label} className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#64748B]">{kpi.label}</div>
              <div className="text-2xl font-extrabold text-[#172B4D] font-mono-tabular mt-1">
                {kpi.value}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl neu-inset flex items-center justify-center shrink-0">
              {kpi.icon}
            </div>
          </NeuCard>
        ))}
      </div>

      {/* Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NeuCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#172B4D]">
              Step 1: Incoming Requests for Vitals &amp; Endorsement ({incomingRequests.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('staff-medical-certificates')}
              className="text-xs font-semibold text-[#3478F6] hover:underline cursor-pointer"
            >
              Open MedCert Desk →
            </button>
          </div>

          {incomingRequests.length === 0 ? (
            <div className="neu-inset rounded-xl p-6 text-center text-xs text-[#64748B]">
              No pending patient requests awaiting Staff intake right now.
            </div>
          ) : (
            <div className="space-y-2.5">
              {incomingRequests.map((cert) => (
                <div
                  key={cert.id}
                  className="neu-inset rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#172B4D]">
                      {cert.patientName}{' '}
                      <span className="font-mono-tabular text-[#3478F6]">
                        ({cert.certificateNumber})
                      </span>
                    </div>
                    <div className="text-[#64748B]">
                      {cert.purpose} · Requested {formatReadableDate(cert.issuedDate)}
                    </div>
                  </div>
                  <NeuButton
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      loadCertificateIntoForm(cert);
                      onNavigate('staff-medical-certificates');
                    }}
                  >
                    Screen &amp; Endorse
                  </NeuButton>
                </div>
              ))}
            </div>
          )}
        </NeuCard>

        <NeuCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#172B4D]">
              Step 3: Physician-Signed &amp; Ready to Release ({readyToRelease.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('staff-medical-certificates')}
              className="text-xs font-semibold text-[#16865C] hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>

          {readyToRelease.length === 0 ? (
            <div className="neu-inset rounded-xl p-6 text-center text-xs text-[#64748B]">
              Certificates signed by Physicians will appear here so you can print and release them to patients.
            </div>
          ) : (
            <div className="space-y-2.5">
              {readyToRelease.map((cert) => (
                <div
                  key={cert.id}
                  className="neu-inset rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#172B4D]">
                      {cert.patientName} ·{' '}
                      <span className="font-mono-tabular text-[#16865C]">
                        {cert.certificateNumber}
                      </span>
                    </div>
                    <div className="text-[#64748B]">
                      Signed by {cert.attendingDoctorName} · {cert.fitStatus}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <NeuButton
                      size="sm"
                      icon={<Printer className="w-3.5 h-3.5" />}
                      onClick={() => printMedicalCertificatePdf(cert)}
                    >
                      Print
                    </NeuButton>
                    <NeuButton
                      size="sm"
                      variant="primary"
                      onClick={() => handleReleaseSignedCertificate(cert)}
                    >
                      Release
                    </NeuButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </NeuCard>
      </div>
    </div>
  );
};
