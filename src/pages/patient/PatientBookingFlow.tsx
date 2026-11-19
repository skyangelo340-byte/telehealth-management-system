import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Clock,
  UserCheck,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Stethoscope,
  Sparkles,
  Info,
} from 'lucide-react';
import {
  PatientProfile,
  Department,
  AppointmentType,
  DoctorProfile,
  DoctorSchedule,
  Appointment,
  SystemSettingsConfig,
  ScreenId,
} from '../../types';
import {
  DEMO_TODAY,
  calculateAgeFromDob,
  computeDoctorAvailabilityForDate,
  formatReadableDate,
} from '../../services/mockData';
import { validateSlotCanBeBooked, generateAppointmentReference } from '../../services/api';
import { identifyQualifiedDoctorForSymptoms } from '../../services/symptomTriageService';
import {
  NeuCard,
  NeuButton,
  NeuInput,
  NeuSelect,
  NeuTextarea,
  StatusIndicator,
} from '../../components/ui/NeumorphicPrimitives';
import { DoctorAvailabilityCalendar } from '../../components/calendar/DoctorAvailabilityCalendar';

export interface BookingDraftState {
  fullName: string;
  dateOfBirth: string;
  sex: PatientProfile['sex'];
  contactNumber: string;
  email: string;
  knownAllergies: string;
  currentMedications: string;
  existingMedicalConditions: string;
  previousMedicalHistory: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  departmentId: string;
  doctorId: string;
  appointmentTypeId: string;
  consultationMode?: 'Online Appointment' | 'Walk-In';
  date: string;
  startTime: string;
  endTime: string;
  timeLabel: string;
  reasonForVisit: string;
  agreedToTerms: boolean;
}

interface PatientBookingFlowProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  patientProfile: PatientProfile;
  departments: Department[];
  appointmentTypes: AppointmentType[];
  doctors: DoctorProfile[];
  schedules: Record<string, DoctorSchedule>;
  appointments: Appointment[];
  draft: BookingDraftState;
  setDraft: React.Dispatch<React.SetStateAction<BookingDraftState>>;
  onSubmitBooking: () => Promise<{ success: boolean; appointment?: Appointment; error?: string }>;
  lastBookedAppointment: Appointment | null;
  onOpenPrivacyModal: () => void;
  onOpenTermsModal: () => void;
  onViewAppointmentDetails: (apt: Appointment) => void;
  systemSettings?: SystemSettingsConfig;
}

export const PatientBookingFlow: React.FC<PatientBookingFlowProps> = ({
  currentScreen,
  onNavigate,
  departments,
  appointmentTypes,
  doctors,
  schedules,
  appointments,
  draft,
  setDraft,
  onSubmitBooking,
  lastBookedAppointment,
  onOpenPrivacyModal,
  onOpenTermsModal,
  onViewAppointmentDetails,
  systemSettings,
}) => {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [formStep, setFormStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  const COMMON_SYMPTOM_CHIPS = [
    'Lagnat, trangkaso, o ubo (Fever / Flu / Cough)',
    'Sakit ng ulo o pagkahilo (Headache / Dizziness)',
    'Mataas na BP o paninikip ng dibdib (High BP / Chest Pain)',
    'Pananakit ng tiyan o hyperacidity (Stomach Pain)',
    'Makating pantal o allergy sa balat (Skin Rash / Itching)',
    'Masakit o nangingilong ngipin / bagang (Toothache)',
    'Family Planning / Contraceptive counseling',
    'Bakuna / Immunization / Vaccine booster',
    'TB DOTS screening (Matagal na ubo / Plema)',
    'Kagat ng aso o pusa (Anti-Rabies / Animal Bite)',
    'Blood test, CBC, urinalysis, o ECG (Lab Workup)',
  ];

  const calculatedAge = useMemo(() => calculateAgeFromDob(draft.dateOfBirth), [draft.dateOfBirth]);

  const symptomReferral = useMemo(() => {
    if (draft.reasonForVisit.trim().length < 3) return null;
    return identifyQualifiedDoctorForSymptoms({
      symptomText: draft.reasonForVisit,
      departments,
      doctors,
      appointmentTypes,
      selectedTypeId: draft.appointmentTypeId,
    });
  }, [draft.reasonForVisit, departments, doctors, appointmentTypes, draft.appointmentTypeId]);

  const applySymptomText = (nextReason: string) => {
    setDraft((prev) => {
      if (nextReason.trim().length < 3) {
        return {
          ...prev,
          reasonForVisit: nextReason,
          departmentId: '',
          doctorId: '',
          startTime: '',
          endTime: '',
          timeLabel: '',
        };
      }

      const referral = identifyQualifiedDoctorForSymptoms({
        symptomText: nextReason,
        departments,
        doctors,
        appointmentTypes,
        selectedTypeId: prev.appointmentTypeId,
      });

      if (!referral) {
        return { ...prev, reasonForVisit: nextReason };
      }

      const doctorChanged =
        prev.doctorId !== referral.doctor.id || prev.departmentId !== referral.department.id;

      return {
        ...prev,
        reasonForVisit: nextReason,
        departmentId: referral.department.id,
        doctorId: referral.doctor.id,
        appointmentTypeId: referral.recommendedAppointmentTypeId || prev.appointmentTypeId,
        ...(doctorChanged ? { startTime: '', endTime: '', timeLabel: '' } : {}),
      };
    });

    if (nextReason.trim().length >= 3) {
      setErrors((prev) => ({
        ...prev,
        reasonForVisit: '',
        departmentId: '',
        doctorId: '',
      }));
    }
  };

  const availableTypesForDepartment = useMemo(() => {
    return appointmentTypes.filter(
      (t) =>
        t.active &&
        (t.departmentIds.length === 0 || !draft.departmentId || t.departmentIds.includes(draft.departmentId))
    );
  }, [appointmentTypes, draft.departmentId]);

  const selectedDepartment = departments.find((d) => d.id === draft.departmentId);
  const selectedDoctor = doctors.find((d) => d.id === draft.doctorId);
  const selectedType = appointmentTypes.find((t) => t.id === draft.appointmentTypeId);

  const validateBookingForm = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!draft.fullName.trim()) {
      nextErrors.fullName = 'Full Name is required.';
    }
    if (!draft.dateOfBirth) {
      nextErrors.dateOfBirth = 'Date of Birth is required.';
    } else if (draft.dateOfBirth > DEMO_TODAY) {
      nextErrors.dateOfBirth = 'Future birth dates are not valid.';
    } else if (calculatedAge !== null && (calculatedAge < 0 || calculatedAge > 125)) {
      nextErrors.dateOfBirth = 'Please enter a valid Date of Birth.';
    }

    const phoneRegex = /^[+]?[0-9\s\-()]{7,20}$/;
    if (!draft.contactNumber.trim() || !phoneRegex.test(draft.contactNumber.trim())) {
      nextErrors.contactNumber = 'Enter a valid contact number (e.g., +1 (415) 555-0194).';
    }

    if (!draft.email.trim() || !draft.email.includes('@')) {
      nextErrors.email = 'Valid email address is required.';
    }

    if (!draft.reasonForVisit.trim() || draft.reasonForVisit.trim().length < 3) {
      nextErrors.reasonForVisit =
        'Please describe your illness or symptoms (at least 3 characters) so our system can refer the right doctor.';
    } else if (!draft.departmentId || !draft.doctorId) {
      nextErrors.reasonForVisit =
        'Unable to verify a system-referred specialist. Please describe your symptoms again in Step 3.';
    }

    if (!draft.appointmentTypeId) {
      nextErrors.appointmentTypeId = 'Please select an appointment service type.';
    }
    if (!draft.date || draft.date < DEMO_TODAY) {
      nextErrors.date = 'Please choose a valid current or future date.';
    }
    if (!draft.startTime) {
      nextErrors.startTime = 'Please choose an available 1-hour time slot on the calendar.';
    } else if (draft.doctorId && draft.date) {
      const currentAvail = computeDoctorAvailabilityForDate(
        draft.doctorId,
        draft.date,
        doctors,
        schedules,
        appointments
      );
      const slotCheck = validateSlotCanBeBooked(currentAvail, draft.startTime);
      if (!slotCheck.valid) {
        nextErrors.startTime = slotCheck.error || 'Selected time slot is not available.';
      }
    }

    if (!draft.agreedToTerms) {
      nextErrors.agreedToTerms = 'You must agree to the Terms and Privacy Policy before proceeding.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep1 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!draft.fullName.trim()) {
      nextErrors.fullName = 'Full Name is required.';
    }
    if (!draft.dateOfBirth) {
      nextErrors.dateOfBirth = 'Date of Birth is required.';
    } else if (draft.dateOfBirth > DEMO_TODAY) {
      nextErrors.dateOfBirth = 'Future birth dates are not valid.';
    } else if (calculatedAge !== null && (calculatedAge < 0 || calculatedAge > 125)) {
      nextErrors.dateOfBirth = 'Please enter a valid Date of Birth.';
    }

    const phoneRegex = /^[+]?[0-9\s\-()]{7,20}$/;
    if (!draft.contactNumber.trim() || !phoneRegex.test(draft.contactNumber.trim())) {
      nextErrors.contactNumber = 'Enter a valid contact number (e.g., +1 (415) 555-0194).';
    }

    if (!draft.email.trim() || !draft.email.includes('@')) {
      nextErrors.email = 'Valid email address is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const trimmedReason = draft.reasonForVisit.trim();

    if (!trimmedReason || trimmedReason.length < 3) {
      nextErrors.reasonForVisit =
        'Please describe your illness or symptoms (at least 3 characters) so the system can refer the right doctor.';
    } else {
      const referral =
        symptomReferral ||
        identifyQualifiedDoctorForSymptoms({
          symptomText: trimmedReason,
          departments,
          doctors,
          appointmentTypes,
          selectedTypeId: draft.appointmentTypeId,
        });
      if (!referral) {
        nextErrors.reasonForVisit =
          'No active qualified physician is currently available for referral.';
      } else if (
        draft.departmentId !== referral.department.id ||
        draft.doctorId !== referral.doctor.id
      ) {
        setDraft((prev) => ({
          ...prev,
          departmentId: referral.department.id,
          doctorId: referral.doctor.id,
          appointmentTypeId: referral.recommendedAppointmentTypeId || prev.appointmentTypeId,
          startTime: '',
          endTime: '',
          timeLabel: '',
        }));
      }
    }

    if (!draft.appointmentTypeId) {
      nextErrors.appointmentTypeId = 'Please select an appointment service type.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep4 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!draft.date || draft.date < DEMO_TODAY) {
      nextErrors.date = 'Please choose a valid current or future date on the calendar.';
    } else if (draft.doctorId) {
      const currentAvail = computeDoctorAvailabilityForDate(
        draft.doctorId,
        draft.date,
        doctors,
        schedules,
        appointments
      );
      if (
        currentAvail.dayStatus === 'Past' ||
        currentAvail.dayStatus === 'Doctor Unavailable' ||
        currentAvail.dayStatus === 'Blocked / Leave'
      ) {
        nextErrors.date = `Selected date (${draft.date}) is ${currentAvail.dayStatus}. Please select an open working day.`;
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNextFormStep = () => {
    if (formStep === 1) {
      if (validateStep1()) {
        setFormStep(2);
      }
    } else if (formStep === 2) {
      setFormStep(3);
    } else if (formStep === 3) {
      if (validateStep3()) {
        setFormStep(4);
      }
    } else if (formStep === 4) {
      if (validateStep4()) {
        setFormStep(5);
      }
    }
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setConflictBanner(null);
    if (validateBookingForm()) {
      onNavigate('appointment-review');
    } else if (errors.fullName || errors.dateOfBirth || errors.contactNumber || errors.email) {
      setFormStep(1);
    } else if (errors.departmentId || errors.doctorId || errors.appointmentTypeId || errors.reasonForVisit) {
      setFormStep(3);
    } else if (errors.date) {
      setFormStep(4);
    }
  };

  const handleFinalConfirmBooking = async () => {
    setConflictBanner(null);

    setIsSubmitting(true);
    const result = await onSubmitBooking();
    setIsSubmitting(false);

    if (!result.success) {
      setConflictBanner(
        result.error ||
          'Slot conflict detected: This 1-hour slot was just reserved or blocked. Please select another available slot.'
      );
      onNavigate('book-appointment');
    } else {
      onNavigate('booking-confirmation');
    }
  };

  // SCREEN 10: APPOINTMENT REVIEW & CONFIRMATION STEP
  if (currentScreen === 'appointment-review') {
    const previewReferenceNumber = generateAppointmentReference(appointments);

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#3478F6]">Step 6 of 6 · Appointment Review &amp; Confirmation</div>
            <h1 className="text-2xl font-bold text-[#172B4D]">Appointment Review &amp; Summary</h1>
            <p className="text-xs text-[#64748B]">
              Review your clinical details, system-referred physician, and 1-hour slot before submitting your appointment request.
            </p>
          </div>
          <NeuButton
            onClick={() => onNavigate('book-appointment')}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Edit Information / Baguhin
          </NeuButton>
        </div>

        {/* Main Review Card */}
        <NeuCard size="lg" className="space-y-6">
          {/* Patient Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-black/5">
            <div>
              <div className="text-xs text-[#64748B]">Patient Name / Pangalan</div>
              <div className="text-sm font-bold text-[#172B4D]">{draft.fullName}</div>
              <div className="text-xs text-[#64748B] mt-0.5">
                DOB: <span className="font-mono-tabular">{draft.dateOfBirth}</span> ({calculatedAge ?? '—'} yrs) · {draft.sex}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64748B]">Verified Contact & Email / Kontak</div>
              <div className="text-sm font-bold text-[#172B4D] font-mono-tabular">{draft.contactNumber}</div>
              <div className="text-xs text-[#64748B] mt-0.5">{draft.email}</div>
            </div>
          </div>

          {/* Doctor & Schedule Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-black/5">
            <div>
              <div className="text-xs text-[#64748B]">
                System-Referred Department &amp; Physician / Itinalagang Doktor
              </div>
              <div className="text-sm font-bold text-[#172B4D]">
                {selectedDoctor?.fullName}{' '}
                {selectedDoctor?.specialty ? (
                  <span className="text-xs font-normal text-[#64748B]">
                    ({selectedDoctor.specialty})
                  </span>
                ) : null}
              </div>
              <div className="text-xs text-[#3478F6] font-semibold mt-0.5">{selectedDepartment?.name}</div>
            </div>
            <div>
              <div className="text-xs text-[#64748B]">Requested 1-Hour Slot / Nakatalagang Oras</div>
              <div className="text-sm font-bold text-[#172B4D]">{formatReadableDate(draft.date)}</div>
              <div className="text-xs font-mono-tabular font-semibold text-[#16865C] mt-0.5">
                {draft.timeLabel} (60-Min Window)
              </div>
            </div>
          </div>

          {/* Service & Booking Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-black/5">
            <div>
              <div className="text-xs text-[#64748B]">Appointment Service Type / Uri ng Serbisyo</div>
              <div className="text-sm font-bold text-[#172B4D]">{selectedType?.name}</div>
            </div>
            <div>
              <div className="text-xs text-[#64748B]">Consultation Mode / Paraan</div>
              <div className="text-sm font-bold text-[#3478F6]">
                {draft.consultationMode || 'Online Appointment'}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64748B]">Initial Booking Status / Estado</div>
              <div className="mt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Pending Physician Confirmation</span>
                </span>
              </div>
            </div>
          </div>

          {/* Booking Reference */}
          <div className="neu-inset rounded-2xl p-4 flex items-center justify-between text-xs">
            <span className="text-[#64748B]">Unique Booking Reference / Reperensya ng Booking:</span>
            <span className="font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20">
              {previewReferenceNumber}
            </span>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-black/5 flex flex-wrap items-center justify-between gap-3">
            <NeuButton onClick={() => onNavigate('book-appointment')}>
              ← Back to Form & Calendar / Bumalik
            </NeuButton>
            <NeuButton
              variant="primary"
              size="lg"
              loading={isSubmitting}
              onClick={handleFinalConfirmBooking}
              icon={<CheckCircle2 className="w-4 h-4" />}
            >
              Confirm &amp; Submit Appointment Request
            </NeuButton>
          </div>
        </NeuCard>
      </div>
    );
  }

  // SCREEN 11: BOOKING CONFIRMATION
  if (currentScreen === 'booking-confirmation') {
    const apt = lastBookedAppointment;

    return (
      <div className="max-w-2xl mx-auto py-4 space-y-6">
        <NeuCard size="lg" className="text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl neu-raised mx-auto flex items-center justify-center text-[#16865C]">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#16865C]">Booking Request Submitted / Naisumite Na</div>
            <h1 className="text-2xl font-bold text-[#172B4D]">Appointment Request Received</h1>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Your consultation request has been submitted and assigned reference number{' '}
              <strong className="font-mono-tabular text-[#172B4D]">{apt?.referenceNumber || 'TH-2026-8501'}</strong>.
            </p>
          </div>

          {apt && (
            <div className="neu-inset rounded-2xl p-5 text-left grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#64748B]">Reference Number / Reperensya</div>
                <div className="text-sm font-bold font-mono-tabular text-[#3478F6]">{apt.referenceNumber}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Booking Status / Estado</div>
                <div className="mt-0.5">
                  <StatusIndicator status={apt.status} />
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Doctor & Department / Doktor at Departamento</div>
                <div className="font-bold text-[#172B4D]">{apt.doctorName}</div>
                <div className="text-[#64748B]">{apt.departmentName}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Scheduled Date & Slot / Petsa at Oras</div>
                <div className="font-bold text-[#172B4D]">{formatReadableDate(apt.date)}</div>
                <div className="font-mono-tabular font-semibold text-[#16865C]">{apt.timeLabel}</div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {apt && (
              <NeuButton onClick={() => onViewAppointmentDetails(apt)}>
                View Appointment Details
              </NeuButton>
            )}
            <NeuButton variant="primary" onClick={() => onNavigate('my-appointments')}>
              Go to My Appointments
            </NeuButton>
            <NeuButton onClick={() => onNavigate('patient-dashboard')}>
              Return to Dashboard
            </NeuButton>
          </div>
        </NeuCard>
      </div>
    );
  }

  // SCREEN 9: STANDALONE DOCTOR AVAILABILITY PAGE
  if (currentScreen === 'doctor-availability') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">Real-Time Doctor Availability Calendar</h1>
            <p className="text-xs text-[#64748B]">
              Inspect 1-hour morning (7 AM–11 AM) and afternoon (1 PM–5 PM) slots across departments before booking.
            </p>
          </div>
          <NeuButton
            variant="primary"
            onClick={() => onNavigate('book-appointment')}
            icon={<Calendar className="w-4 h-4" />}
          >
            Continue to 50/50 Booking Form
          </NeuButton>
        </div>

        <DoctorAvailabilityCalendar
          departments={departments}
          doctors={doctors.filter((d) => d.status !== 'Inactive' && d.status !== 'Resigned')}
          schedules={schedules}
          appointments={appointments}
          selectedDepartmentId={draft.departmentId}
          onSelectDepartment={(deptId) => {
            const firstDoc = doctors.find(
              (d) => d.status !== 'Inactive' && d.status !== 'Resigned' && (!deptId || d.departmentId === deptId)
            );
            setDraft((prev) => ({
              ...prev,
              departmentId: deptId,
              doctorId: firstDoc ? firstDoc.id : prev.doctorId,
              startTime: '',
              endTime: '',
              timeLabel: '',
            }));
          }}
          selectedDoctorId={draft.doctorId}
          onSelectDoctor={(docId) => {
            const doc = doctors.find((d) => d.id === docId);
            setDraft((prev) => ({
              ...prev,
              doctorId: docId,
              departmentId: doc ? doc.departmentId : prev.departmentId,
              startTime: '',
              endTime: '',
              timeLabel: '',
            }));
          }}
          selectedDate={draft.date}
          onSelectDate={(dateStr) =>
            setDraft((prev) => ({ ...prev, date: dateStr, startTime: '', endTime: '', timeLabel: '' }))
          }
          selectedSlotStart={draft.startTime}
          onSelectSlot={(startTime, endTime, timeLabel) =>
            setDraft((prev) => ({ ...prev, startTime, endTime, timeLabel }))
          }
          showFilters={true}
        />
      </div>
    );
  }

  // SCREEN 8: COMPLETE APPOINTMENT BOOKING PAGE (UNIFIED 5-STEP STEPPER)
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#3478F6]">
            Authenticated Patient Booking Workflow · Saved Profile Prefilled
          </div>
          <h1 className="text-2xl font-bold text-[#172B4D]">Book a Clinical Appointment</h1>
          <p className="text-xs text-[#64748B]">
            Follow the 5-step wizard to complete your patient intake, choose a date on the calendar, and select your 1-hour time slot.
          </p>
        </div>
      </div>

      {conflictBanner && (
        <div className="neu-raised rounded-2xl p-4 border border-[#C63D4D]/30 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#C63D4D]">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Scheduling Conflict Prevented</div>
              <p className="mt-0.5 text-[#172B4D]">{conflictBanner}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConflictBanner(null)}
            className="text-xs font-bold text-[#64748B] hover:text-[#172B4D]"
          >
            ✕
          </button>
        </div>
      )}

      {/* UNIFIED 5-STEP STEPPER FORM */}
      <form
        onSubmit={handleProceedToReview}
        noValidate
        className="space-y-6"
      >
        <div className="space-y-6">
          <NeuCard className="space-y-5">
            {/* Interactive 5-Step Stepper Tabs */}
            <div className="space-y-3 pb-4 border-b border-black/5">
              <div className="neu-inset p-1.5 rounded-xl grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {[
                  { step: 1 as const, label: '1. Personal Info' },
                  { step: 2 as const, label: '2. Medical History' },
                  { step: 3 as const, label: '3. Visit Details' },
                  { step: 4 as const, label: '4. Calendar Date' },
                  { step: 5 as const, label: '5. Select Time' },
                ].map((item) => {
                  const isActive = formStep === item.step;
                  const isCompleted = formStep > item.step;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => {
                        if (item.step === 1) {
                          setFormStep(1);
                        } else if (item.step === 2 && validateStep1()) {
                          setFormStep(2);
                        } else if (item.step === 3 && validateStep1()) {
                          setFormStep(3);
                        } else if (item.step === 4 && validateStep1() && validateStep3()) {
                          setFormStep(4);
                        } else if (item.step === 5 && validateStep1() && validateStep3() && validateStep4()) {
                          setFormStep(5);
                        }
                      }}
                      className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'neu-btn-primary text-white'
                          : isCompleted
                            ? 'text-[#16865C] hover:bg-white/40'
                            : 'text-[#64748B] hover:text-[#172B4D]'
                      }`}
                    >
                      {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>
                  {formStep === 1 && 'Verify your personal and contact information.'}
                  {formStep === 2 && 'Provide allergies, active medications, and medical background.'}
                  {formStep === 3 && 'Describe your illness/symptoms so the system can identify and refer the right doctor.'}
                  {formStep === 4 && 'Pick an available date on the doctor availability calendar.'}
                  {formStep === 5 && 'Select a 1-hour appointment time slot and confirm your booking.'}
                </span>
                <span className="font-mono-tabular font-semibold text-[#3478F6] shrink-0">
                  Step {formStep} of 5
                </span>
              </div>
            </div>

            {/* STEP 1: PERSONAL & CONTACT INFORMATION */}
            {formStep === 1 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#172B4D] flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#3478F6]" />
                    <span>Personal & Contact Information</span>
                  </h2>
                  <span className="text-[11px] font-semibold text-[#16865C]">Editable</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <NeuInput
                    label="Full Name"
                    required
                    value={draft.fullName}
                    onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))}
                    error={errors.fullName}
                  />

                  <NeuInput
                    label="Date of Birth"
                    type="date"
                    required
                    max={DEMO_TODAY}
                    value={draft.dateOfBirth}
                    onChange={(e) => setDraft((p) => ({ ...p, dateOfBirth: e.target.value }))}
                    error={errors.dateOfBirth}
                    rightElement={
                      calculatedAge !== null && calculatedAge >= 0 ? (
                        <span className="text-[11px] font-mono-tabular font-semibold text-[#3478F6]">
                          Calculated Age: {calculatedAge} yrs
                        </span>
                      ) : null
                    }
                  />

                  <NeuSelect
                    label="Sex (Clinic Policy Options)"
                    required
                    value={draft.sex}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, sex: e.target.value as PatientProfile['sex'] }))
                    }
                    options={[
                      { value: 'Female', label: 'Female' },
                      { value: 'Male', label: 'Male' },
                      { value: 'Intersex / Other', label: 'Intersex / Other' },
                      { value: 'Prefer not to disclose', label: 'Prefer not to disclose' },
                    ]}
                  />

                  <NeuInput
                    id="input-contact-number"
                    label="Contact Number"
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={11}
                    required
                    placeholder="09171234567"
                    value={draft.contactNumber ? draft.contactNumber.replace(/\D/g, '').slice(0, 11) : ''}
                    onKeyDown={(e) => {
                      if (
                        e.ctrlKey ||
                        e.metaKey ||
                        e.altKey ||
                        [
                          'Backspace',
                          'Delete',
                          'ArrowLeft',
                          'ArrowRight',
                          'ArrowUp',
                          'ArrowDown',
                          'Tab',
                          'Enter',
                          'Escape',
                          'Home',
                          'End',
                        ].includes(e.key)
                      ) {
                        return;
                      }
                      if (!/^\d$/.test(e.key)) {
                        e.preventDefault();
                        return;
                      }
                      const input = e.currentTarget;
                      const selectionLength = (input.selectionEnd ?? 0) - (input.selectionStart ?? 0);
                      if (selectionLength === 0 && input.value.length >= 11) {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasted = e.clipboardData.getData('text') || '';
                      const pastedDigits = pasted.replace(/\D/g, '');
                      const input = e.currentTarget;
                      const start = input.selectionStart ?? (draft.contactNumber?.length || 0);
                      const end = input.selectionEnd ?? (draft.contactNumber?.length || 0);
                      const current = (draft.contactNumber || '').replace(/\D/g, '');
                      const combined = (current.slice(0, start) + pastedDigits + current.slice(end))
                        .replace(/\D/g, '')
                        .slice(0, 11);
                      setDraft((p) => ({ ...p, contactNumber: combined }));
                    }}
                    onChange={(e) => {
                      const numericValue = e.target.value.replace(/\D/g, '').slice(0, 11);
                      setDraft((p) => ({ ...p, contactNumber: numericValue }));
                    }}
                    error={errors.contactNumber}
                  />
                </div>

                <NeuInput
                  label="Verified Email Address"
                  type="email"
                  required
                  value={draft.email}
                  onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                  error={errors.email}
                  helperText="Prefilled from your verified authentication identity."
                />

                <div className="flex items-center justify-end pt-3 border-t border-black/5">
                  <NeuButton
                    type="button"
                    variant="primary"
                    onClick={handleNextFormStep}
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Next: Medical History
                  </NeuButton>
                </div>
              </div>
            )}

            {/* STEP 2: MEDICAL BACKGROUND & SAFETY */}
            {formStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#172B4D]">
                    Clinical Safety & Medical Background
                  </h2>
                  <span className="text-[11px] text-[#64748B]">Saved Profile Prefilled</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <NeuInput
                    label="Known Allergies"
                    placeholder="e.g., Penicillin, Latex, or NKDA"
                    value={draft.knownAllergies}
                    onChange={(e) => setDraft((p) => ({ ...p, knownAllergies: e.target.value }))}
                  />
                  <NeuInput
                    label="Current Medications"
                    placeholder="e.g., Lisinopril 10mg daily"
                    value={draft.currentMedications}
                    onChange={(e) => setDraft((p) => ({ ...p, currentMedications: e.target.value }))}
                  />
                </div>

                <NeuInput
                  label="Existing Medical Conditions"
                  placeholder="e.g., Stage 1 Hypertension, Asthma"
                  value={draft.existingMedicalConditions}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, existingMedicalConditions: e.target.value }))
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <NeuInput
                    label="Previous Medical History (Optional)"
                    placeholder="Past surgeries or hospitalizations"
                    value={draft.previousMedicalHistory}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, previousMedicalHistory: e.target.value }))
                    }
                  />
                  <NeuInput
                    label="Emergency Contact (Optional)"
                    placeholder="Name & phone number"
                    value={draft.emergencyContactName}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, emergencyContactName: e.target.value }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-black/5">
                  <NeuButton
                    type="button"
                    onClick={() => setFormStep(1)}
                    icon={<ArrowLeft className="w-4 h-4" />}
                  >
                    Back
                  </NeuButton>
                  <NeuButton
                    type="button"
                    variant="primary"
                    onClick={handleNextFormStep}
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Next: Visit Details
                  </NeuButton>
                </div>
              </div>
            )}

            {/* STEP 3: SYMPTOMS & AUTOMATIC DOCTOR REFERRAL */}
            {formStep === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[#172B4D] flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-[#3478F6]" />
                    <span>Symptoms &amp; Automatic Doctor Referral</span>
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Describe your illness or symptoms below — hindi na kailangang pumili ng doktor; awtomatikong tutukuyin at irerefer ka ng system sa pinakakarapat-dapat na doktor para sa iyong kondisyon.
                  </p>
                </div>

                {/* Online Appointment or Walk-In Mode Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#172B4D] block">
                    Appointment Mode <span className="text-[#C63D4D]">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['Online Appointment', 'Walk-In'] as const).map((mode) => {
                      const activeMode = draft.consultationMode || 'Online Appointment';
                      const isSelected = activeMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setDraft((p) => ({ ...p, consultationMode: mode }))}
                          className={`py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'neu-btn-primary text-white'
                              : 'neu-btn text-[#172B4D]'
                          }`}
                        >
                          {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                          <span>{mode}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Symptom Suggestions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#172B4D] dark:text-[#F1F5F9] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#3478F6]" />
                      <span>Common Illness &amp; Symptom Suggestions (Tap to add)</span>
                    </label>
                    <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      Auto-Refers Specialist
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_SYMPTOM_CHIPS.map((sym, idx) => {
                      const isAdded = draft.reasonForVisit
                        .toLowerCase()
                        .includes(sym.toLowerCase().slice(0, 15));
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (isAdded) {
                              const regex = new RegExp(
                                `(^|,\\s*)${sym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
                                'gi'
                              );
                              const cleaned = draft.reasonForVisit
                                .replace(regex, '')
                                .replace(/^,\s*/, '')
                                .trim();
                              applySymptomText(cleaned);
                            } else {
                              const separator = draft.reasonForVisit.trim() ? ', ' : '';
                              applySymptomText(draft.reasonForVisit.trim() + separator + sym);
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                            isAdded
                              ? 'bg-[#3478F6] text-white shadow-xs'
                              : 'neu-btn text-[#475569] dark:text-[#CBD5E1] hover:text-[#172B4D] hover:bg-white/40'
                          }`}
                        >
                          <span>{isAdded ? '✓' : '+'}</span>
                          <span>{sym}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Illness / Symptoms Textarea */}
                <NeuTextarea
                  label="Ano ang iyong sakit o nararamdamang sintomas? / Chief Complaint"
                  required
                  rows={3}
                  placeholder="Halimbawa: Sumasakit ang dibdib at mataas ang blood pressure ko, may lagnat at ubo nang 3 araw, masakit ang ngipin, o makating pantal sa balat..."
                  value={draft.reasonForVisit}
                  onChange={(e) => applySymptomText(e.target.value)}
                  error={errors.reasonForVisit}
                  helperText="Ilagay ang iyong sintomas o sakit. Awtomatikong tutugma ang system sa tamang departamento at kwalipikadong doktor."
                />

                {/* Live System-Identified Doctor Referral Card */}
                {symptomReferral ? (
                  <div className="neu-raised rounded-2xl p-4 sm:p-5 border border-[#3478F6]/35 bg-gradient-to-br from-blue-50/80 via-white/70 to-emerald-50/60 dark:from-blue-950/35 dark:via-[#142038] dark:to-emerald-950/25 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-black/5 dark:border-white/10">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8] dark:text-[#60A5FA] uppercase tracking-wide">
                        <ShieldCheck className="w-4 h-4 text-[#16865C] shrink-0" />
                        <span>System-Identified Doctor Referral</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#16865C]/15 text-[#16865C] dark:text-[#34D399] border border-[#16865C]/30">
                        {symptomReferral.confidenceLabel}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          Identified Condition Category:{' '}
                          <span className="text-[#172B4D] dark:text-[#F1F5F9] font-bold">
                            {symptomReferral.matchedConditionLabel}
                          </span>
                        </div>
                        <div className="text-lg font-extrabold text-[#172B4D] dark:text-white flex flex-wrap items-center gap-2">
                          <span>{symptomReferral.doctor.fullName}</span>
                          <StatusIndicator status={symptomReferral.doctor.status} />
                        </div>
                        <div className="text-xs font-bold text-[#3478F6] dark:text-[#60A5FA]">
                          {symptomReferral.department.name} · {symptomReferral.doctor.title}
                        </div>
                        <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                          Specialty: <strong>{symptomReferral.doctor.specialty}</strong>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#172B4D] dark:text-[#E2E8F0] leading-relaxed neu-inset rounded-xl p-3">
                      {symptomReferral.referralReason}
                    </p>

                    {symptomReferral.matchedKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          Detected clinical terms:
                        </span>
                        {symptomReferral.matchedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded-lg bg-[#3478F6]/12 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="neu-inset rounded-2xl p-4 border border-dashed border-[#3478F6]/35 flex items-start gap-3 text-xs">
                    <Stethoscope className="w-5 h-5 text-[#3478F6] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-bold text-[#172B4D] dark:text-[#F1F5F9]">
                        Automatic Specialist Assignment (Walang Manu-manong Pagpili ng Doktor)
                      </div>
                      <p className="text-[#64748B] dark:text-[#A7B4CC] leading-relaxed">
                        Ilagay muna ang iyong sakit o sintomas sa itaas (o pumili sa mga mungkahi). Kapag nailagay mo na ito, awtomatikong tutukuyin at itatalaga ng ating system ang tamang departamento at pinakakarapat-dapat na doktor para sa iyong pagpapakonsulta.
                      </p>
                    </div>
                  </div>
                )}

                {/* Selectable Appointment Type Cards (Filtered to Referred Department) */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[#172B4D] block">
                    Appointment Type / Clinical Service <span className="text-[#C63D4D]">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {availableTypesForDepartment.map((type) => {
                      const isSelected = draft.appointmentTypeId === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => setDraft((p) => ({ ...p, appointmentTypeId: type.id }))}
                          className={`p-3 rounded-xl text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'neu-btn-primary text-white'
                              : 'neu-btn text-[#172B4D]'
                          }`}
                        >
                          <div className="text-sm font-bold">{type.name}</div>
                          <div
                            className={`text-xs mt-0.5 line-clamp-2 break-words ${
                              isSelected ? 'text-white/85' : 'text-[#64748B]'
                            }`}
                          >
                            {type.durationMinutes} mins · {type.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {errors.appointmentTypeId && (
                    <p className="text-xs text-[#C63D4D] font-semibold">{errors.appointmentTypeId}</p>
                  )}
                </div>

                {/* Clinical Disclaimer Callout */}
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/40 text-[11px] text-blue-900 dark:text-blue-200">
                  <Info className="w-4 h-4 shrink-0 text-[#3478F6] mt-0.5" />
                  <div>
                    <strong>Clinical Disclaimer:</strong> System-based symptom triage and doctor referral are provided for scheduling guidance only and do not diagnose medical conditions or replace a licensed clinician&apos;s evaluation.
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-black/5">
                  <NeuButton
                    type="button"
                    onClick={() => setFormStep(2)}
                    icon={<ArrowLeft className="w-4 h-4" />}
                  >
                    Back
                  </NeuButton>
                  <NeuButton
                    type="button"
                    variant="primary"
                    onClick={handleNextFormStep}
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Next: Choose Calendar Date
                  </NeuButton>
                </div>
              </div>
            )}

            {/* STEP 4: CALENDAR DATE SELECTION */}
            {formStep === 4 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#172B4D] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#3478F6]" />
                    <span>Step 4: Select Appointment Date on Calendar</span>
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Choose an available working day for your system-referred physician: {selectedDoctor?.fullName || 'Attending Specialist'}.
                  </p>
                </div>

                {selectedDoctor && (
                  <div className="neu-inset rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Stethoscope className="w-4 h-4 text-[#3478F6] shrink-0" />
                      <div>
                        <span className="text-[#64748B]">System-Referred Physician: </span>
                        <strong className="text-[#172B4D]">{selectedDoctor.fullName}</strong>
                        <span className="text-[#3478F6] font-semibold">
                          {' '}· {selectedDepartment?.name}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormStep(3)}
                      className="text-[#3478F6] font-semibold hover:underline cursor-pointer"
                    >
                      Edit Symptoms
                    </button>
                  </div>
                )}

                <DoctorAvailabilityCalendar
                  departments={departments}
                  doctors={doctors}
                  schedules={schedules}
                  appointments={appointments}
                  selectedDepartmentId={draft.departmentId}
                  onSelectDepartment={(deptId) => {
                    const firstDoc = doctors.find((d) => !deptId || d.departmentId === deptId);
                    setDraft((prev) => ({
                      ...prev,
                      departmentId: deptId,
                      doctorId: firstDoc ? firstDoc.id : prev.doctorId,
                      startTime: '',
                      endTime: '',
                      timeLabel: '',
                    }));
                  }}
                  selectedDoctorId={draft.doctorId}
                  onSelectDoctor={(docId) => {
                    const doc = doctors.find((d) => d.id === docId);
                    setDraft((prev) => ({
                      ...prev,
                      doctorId: docId,
                      departmentId: doc ? doc.departmentId : prev.departmentId,
                      startTime: '',
                      endTime: '',
                      timeLabel: '',
                    }));
                  }}
                  selectedDate={draft.date}
                  onSelectDate={(dateStr) => {
                    if (dateStr < DEMO_TODAY) {
                      setErrors((prev) => ({
                        ...prev,
                        date: 'Hindi pwedeng mag-book sa nakaraang petsa (Past Date). Pumili ng kasalukuyan o susunod na araw.',
                      }));
                      return;
                    }
                    setDraft((prev) => ({
                      ...prev,
                      date: dateStr,
                      startTime: '',
                      endTime: '',
                      timeLabel: '',
                    }));
                    setErrors((prev) => ({ ...prev, date: '' }));
                  }}
                  selectedSlotStart={draft.startTime}
                  onSelectSlot={(startTime, endTime, timeLabel) => {
                    setDraft((prev) => ({ ...prev, startTime, endTime, timeLabel }));
                    setErrors((prev) => ({ ...prev, startTime: '' }));
                  }}
                  showFilters={false}
                  displaySection="calendar"
                />

                {errors.date && (
                  <p className="text-xs text-[#C63D4D] font-semibold">{errors.date}</p>
                )}

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-black/5">
                  <NeuButton
                    type="button"
                    onClick={() => setFormStep(3)}
                    icon={<ArrowLeft className="w-4 h-4" />}
                  >
                    Back
                  </NeuButton>
                  <NeuButton
                    type="button"
                    variant="primary"
                    onClick={handleNextFormStep}
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Next: Select Time Slot
                  </NeuButton>
                </div>
              </div>
            )}

            {/* STEP 5: TIME SLOT SELECTION & TERMS CONFIRMATION */}
            {formStep === 5 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#172B4D] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#3478F6]" />
                    <span>Step 5: Select Time Slot & Confirm Agreement</span>
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Choose your preferred 1-hour clinic slot with {selectedDoctor?.fullName || 'your referred physician'} on {formatReadableDate(draft.date)} and review the terms to proceed.
                  </p>
                </div>

                {selectedDoctor && (
                  <div className="neu-inset rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Stethoscope className="w-4 h-4 text-[#3478F6] shrink-0" />
                      <div>
                        <span className="text-[#64748B]">System-Referred Physician: </span>
                        <strong className="text-[#172B4D]">{selectedDoctor.fullName}</strong>
                        <span className="text-[#3478F6] font-semibold">
                          {' '}· {selectedDepartment?.name}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormStep(3)}
                      className="text-[#3478F6] font-semibold hover:underline cursor-pointer"
                    >
                      Edit Symptoms
                    </button>
                  </div>
                )}

                <DoctorAvailabilityCalendar
                  departments={departments}
                  doctors={doctors}
                  schedules={schedules}
                  appointments={appointments}
                  selectedDepartmentId={draft.departmentId}
                  onSelectDepartment={(deptId) => {
                    const firstDoc = doctors.find((d) => !deptId || d.departmentId === deptId);
                    setDraft((prev) => ({
                      ...prev,
                      departmentId: deptId,
                      doctorId: firstDoc ? firstDoc.id : prev.doctorId,
                      startTime: '',
                      endTime: '',
                      timeLabel: '',
                    }));
                  }}
                  selectedDoctorId={draft.doctorId}
                  onSelectDoctor={(docId) => {
                    const doc = doctors.find((d) => d.id === docId);
                    setDraft((prev) => ({
                      ...prev,
                      doctorId: docId,
                      departmentId: doc ? doc.departmentId : prev.departmentId,
                      startTime: '',
                      endTime: '',
                      timeLabel: '',
                    }));
                  }}
                  selectedDate={draft.date}
                  onSelectDate={(dateStr) =>
                    setDraft((prev) => ({
                      ...prev,
                      date: dateStr,
                      startTime: '',
                      endTime: '',
                      timeLabel: '',
                    }))
                  }
                  selectedSlotStart={draft.startTime}
                  onSelectSlot={(startTime, endTime, timeLabel) => {
                    setDraft((prev) => ({ ...prev, startTime, endTime, timeLabel }));
                    setErrors((prev) => ({ ...prev, startTime: '' }));
                  }}
                  showFilters={false}
                  displaySection="slots"
                />

                {/* Live Mini Summary & Mandatory Unchecked Agreement Checkbox */}
                <div className="neu-inset rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#172B4D]">Selected Date & 1-Hour Slot:</span>
                    <span className="font-mono-tabular font-semibold text-[#3478F6]">
                      {draft.date ? formatReadableDate(draft.date) : 'No date'} ·{' '}
                      {draft.timeLabel || 'Select a time slot above'}
                    </span>
                  </div>
                  {errors.startTime && (
                    <p className="text-xs text-[#C63D4D] font-semibold">{errors.startTime}</p>
                  )}

                  <label className="flex items-start gap-2.5 text-xs text-[#172B4D] cursor-pointer pt-2 border-t border-black/5">
                    <input
                      type="checkbox"
                      checked={draft.agreedToTerms}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, agreedToTerms: e.target.checked }))
                      }
                      className="mt-0.5 w-4 h-4 accent-[#3478F6]"
                    />
                    <span>
                      I have reviewed my appointment details and agree to the{' '}
                      <button
                        type="button"
                        onClick={onOpenTermsModal}
                        className="text-[#3478F6] font-semibold underline cursor-pointer"
                      >
                        Terms & Conditions
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={onOpenPrivacyModal}
                        className="text-[#3478F6] font-semibold underline cursor-pointer"
                      >
                        Privacy Policy
                      </button>
                      . <span className="text-[#C63D4D]">*</span>
                    </span>
                  </label>
                  {errors.agreedToTerms && (
                    <p className="text-xs text-[#C63D4D] font-semibold">{errors.agreedToTerms}</p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/5">
                  <NeuButton
                    type="button"
                    onClick={() => setFormStep(4)}
                    icon={<ArrowLeft className="w-4 h-4" />}
                  >
                    Back to Calendar
                  </NeuButton>
                  <NeuButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Review Appointment Summary
                  </NeuButton>
                </div>
              </div>
            )}
          </NeuCard>
        </div>
      </form>
    </div>
  );
};
