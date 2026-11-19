import {
  collection,
  doc,
  setDoc,
  getDocs,
  onSnapshot,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './googleAuth';
import {
  User,
  PatientProfile,
  DoctorProfile,
  Department,
  AppointmentType,
  Appointment,
  DoctorSchedule,
  NotificationItem,
  AuditLogEntry,
  SystemSettingsConfig,
  MedicalCertificate,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_DOCTORS,
  INITIAL_DEPARTMENTS,
  INITIAL_APPOINTMENT_TYPES,
  INITIAL_SCHEDULES,
  INITIAL_SYSTEM_SETTINGS,
} from './mockData';

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, any> = {};
    for (const key of Object.keys(value as Record<string, any>)) {
      const val = (value as Record<string, any>)[key];
      if (val !== undefined) {
        cleaned[key] = stripUndefined(val);
      }
    }
    return cleaned as T;
  }
  return value;
}

export async function seedInitialFirestoreData(): Promise<void> {
  try {
    const [usersSnap, docsSnap, deptsSnap, typesSnap, schedSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'doctors')),
      getDocs(collection(db, 'departments')),
      getDocs(collection(db, 'appointmentTypes')),
      getDocs(collection(db, 'schedules')),
    ]);

    const existingUserIds = new Set(usersSnap.docs.map((d) => d.id));
    const existingDocIds = new Set(docsSnap.docs.map((d) => d.id));
    const existingDeptIds = new Set(deptsSnap.docs.map((d) => d.id));
    const existingTypeIds = new Set(typesSnap.docs.map((d) => d.id));
    const existingSchedIds = new Set(schedSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let writeCount = 0;

    for (const u of INITIAL_USERS) {
      if (!existingUserIds.has(u.id)) {
        batch.set(doc(db, 'users', u.id), stripUndefined(u));
        writeCount++;
      }
    }

    for (const d of INITIAL_DOCTORS) {
      if (!existingDocIds.has(d.id)) {
        batch.set(doc(db, 'doctors', d.id), stripUndefined(d));
        writeCount++;
      }
    }

    for (const dept of INITIAL_DEPARTMENTS) {
      if (!existingDeptIds.has(dept.id)) {
        batch.set(doc(db, 'departments', dept.id), stripUndefined(dept));
        writeCount++;
      }
    }

    for (const t of INITIAL_APPOINTMENT_TYPES) {
      if (!existingTypeIds.has(t.id)) {
        batch.set(doc(db, 'appointmentTypes', t.id), stripUndefined(t));
        writeCount++;
      }
    }

    for (const sKey of Object.keys(INITIAL_SCHEDULES)) {
      const sched = INITIAL_SCHEDULES[sKey];
      if (!existingSchedIds.has(sched.doctorId)) {
        batch.set(doc(db, 'schedules', sched.doctorId), stripUndefined(sched));
        writeCount++;
      }
    }

    if (docsSnap.empty) {
      batch.set(doc(db, 'settings', 'main'), stripUndefined(INITIAL_SYSTEM_SETTINGS));
      writeCount++;
    }

    if (writeCount > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialFirestoreData');
  }
}

export async function saveUserToDb(user: User): Promise<void> {
  try {
    await setDoc(doc(db, 'users', user.id), stripUndefined(user));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
  }
}

export async function savePatientToDb(patient: PatientProfile): Promise<void> {
  try {
    await setDoc(doc(db, 'patients', patient.id), stripUndefined(patient));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `patients/${patient.id}`);
  }
}

export async function saveDoctorToDb(doctor: DoctorProfile): Promise<void> {
  try {
    await setDoc(doc(db, 'doctors', doctor.id), stripUndefined(doctor));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `doctors/${doctor.id}`);
  }
}

export async function deleteDoctorFromDb(doctorId: string, userId?: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'doctors', doctorId));
    batch.delete(doc(db, 'schedules', doctorId));
    if (userId) {
      batch.delete(doc(db, 'users', userId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `doctors/${doctorId}`);
  }
}

export async function saveScheduleToDb(schedule: DoctorSchedule): Promise<void> {
  try {
    await setDoc(doc(db, 'schedules', schedule.doctorId), stripUndefined(schedule));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `schedules/${schedule.doctorId}`);
  }
}

export async function saveAppointmentToDb(appointment: Appointment): Promise<void> {
  try {
    await setDoc(doc(db, 'appointments', appointment.id), stripUndefined(appointment));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `appointments/${appointment.id}`);
  }
}

export async function saveDepartmentToDb(dept: Department): Promise<void> {
  try {
    await setDoc(doc(db, 'departments', dept.id), stripUndefined(dept));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `departments/${dept.id}`);
  }
}

export async function saveAppointmentTypeToDb(aptType: AppointmentType): Promise<void> {
  try {
    await setDoc(doc(db, 'appointmentTypes', aptType.id), stripUndefined(aptType));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `appointmentTypes/${aptType.id}`);
  }
}

export async function saveNotificationToDb(notif: NotificationItem): Promise<void> {
  try {
    await setDoc(doc(db, 'notifications', notif.id), stripUndefined(notif));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `notifications/${notif.id}`);
  }
}

export async function saveAuditLogToDb(log: AuditLogEntry): Promise<void> {
  try {
    await setDoc(doc(db, 'auditLogs', log.id), stripUndefined(log));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `auditLogs/${log.id}`);
  }
}

export async function saveSystemSettingsToDb(settings: SystemSettingsConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'main'), stripUndefined(settings));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/main');
  }
}

export async function saveMedicalCertificateToDb(cert: MedicalCertificate): Promise<void> {
  try {
    await setDoc(doc(db, 'medicalCertificates', cert.id), stripUndefined(cert));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `medicalCertificates/${cert.id}`);
  }
}

export function subscribeToCollection<T>(
  collectionName: string,
  onData: (items: T[]) => void
): () => void {
  return onSnapshot(
    collection(db, collectionName),
    (snapshot) => {
      const list: T[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as T);
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, collectionName);
    }
  );
}
