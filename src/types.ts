/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TeacherProfile {
  name: string;
  nip: string;
  email: string;
  phone: string;
  photoUrl: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  level: string;
  academicYear: string;
}

export interface Student {
  id: string;
  nis: string;
  fullName: string;
  gender: 'Laki-laki' | 'Perempuan';
  birthPlace: string;
  birthDate: string;
  address: string;
  parentPhone: string;
  classId: string; // Foreign key to SchoolClass
  email?: string;
  password?: string;
  isVerified?: boolean;
  photoUrl?: string;
}

export interface Grade {
  id: string;
  studentNis: string;
  classId: string;
  subjectId: string;
  assignmentScore: number;
  dailyScore: number;
  ptsScore: number;
  pasScore: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D' | 'E';
  assignmentFileName?: string;
  assignmentFileUrl?: string;
}

export interface Attendance {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  classId: string;
  studentNis: string;
  status: 'Hadir' | 'Izin' | 'Sakit' | 'Alfa';
}

export interface TeachingJournal {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  classId: string;
  sessionTime: string; // e.g., "07:30 - 09:00"
  topic: string;
  method: string;
  attendingCount: number;
  notes: string;
  attachmentName?: string;
  attachmentUrl?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  category: 'master' | 'academic' | 'profile' | 'auth';
  message: string;
}

export interface TeachingResource {
  id: string;
  title: string;
  description?: string;
  classId: string;
  subjectId: string;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
}

export interface AssignmentSubmission {
  id: string;
  studentNis: string;
  studentName: string;
  status: 'Belum Selesai' | 'Diserahkan' | 'Dinilai';
  submittedFileUrl?: string;
  submittedFileName?: string;
  submittedAt?: string;
  score?: number;
  feedback?: string;
}

export interface StudentAssignment {
  id: string;
  title: string;
  description?: string;
  classId: string;
  subjectId: string;
  dueDate: string;
  maxScore: number;
  fileName?: string;
  fileUrl?: string;
  submissions: AssignmentSubmission[];
  createdAt: string;
}

export interface ParentFeedbackChat {
  id: string;
  senderId: string; // 'teacher' or student's NIS
  senderName: string;
  senderRole: 'teacher' | 'parent';
  studentNis?: string; // context student if parent
  studentName?: string; // name of context student if parent
  message: string;
  timestamp: string; // ISO format string
}

export interface KepsekAccount {
  id: string;
  name: string;
  nip: string;
  email: string;
  password?: string;
  phone: string;
  photoUrl?: string;
}

export interface GuruAccount {
  id: string;
  name: string;
  nip: string;
  email: string;
  password?: string;
  phone: string;
  photoUrl?: string;
  subjectIds?: string[];
  classIds?: string[];
}

export interface PerwalianAccount {
  id: string;
  parentName: string;
  studentNis: string;
  studentName: string;
  email: string;
  password?: string;
  phone: string;
  photoUrl?: string;
  gender?: 'Laki-laki' | 'Perempuan';
  birthPlace?: string;
  birthDate?: string;
  address?: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  photoUrl?: string;
}



