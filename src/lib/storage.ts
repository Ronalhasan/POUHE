/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { 
  TeacherProfile, 
  Subject, 
  SchoolClass, 
  Student, 
  Grade, 
  Attendance, 
  TeachingJournal, 
  ActivityLog,
  TeachingResource,
  StudentAssignment,
  AssignmentSubmission,
  ParentFeedbackChat,
  KepsekAccount,
  GuruAccount,
  PerwalianAccount,
  AdminAccount
} from '../types';
import defaultSchoolLogo from '../assets/images/school_logo_1784686263773.jpg';

// Simple unique ID generator
export const generateId = () => Math.random().toString(36).substr(2, 9);

// Initial Seed Data
const initialProfile: TeacherProfile = {
  name: "Ronal Hasan, S.Pd.",
  nip: "202400197231",
  email: "ronalhasan644@gmail.com",
  phone: "081234567890",
  photoUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200",
};

const initialSubjects: Subject[] = [
  { id: "sub-1", code: "MAT-10", name: "Matematika Wajib" },
  { id: "sub-tl", code: "MAT-TL", name: "Matematika Tingkat Lanjut" },
];

const initialClasses: SchoolClass[] = [
  { id: "cls-1", name: "XI 1", level: "XI", academicYear: "2025/2026" },
  { id: "cls-2", name: "XI 2", level: "XI", academicYear: "2025/2026" },
  { id: "cls-3", name: "XI 3", level: "XI", academicYear: "2025/2026" },
  { id: "cls-4", name: "XI 4", level: "XI", academicYear: "2025/2026" },
  { id: "cls-xii2", name: "XII 2", level: "XII", academicYear: "2025/2026" },
];

const initialStudents: Student[] = [
  { id: "std-1", nis: "10201", fullName: "Aditya Pratama", gender: "Laki-laki", birthPlace: "Jakarta", birthDate: "2010-05-12", address: "Jl. Merdeka No. 12, Jakarta", parentPhone: "08123456001", classId: "cls-1", email: "aditya@pouhe.id", password: "password123", isVerified: true },
  { id: "std-2", nis: "10202", fullName: "Anisa Rahmawati", gender: "Perempuan", birthPlace: "Bandung", birthDate: "2010-09-24", address: "Jl. Diponegoro No. 45, Jakarta", parentPhone: "08123456002", classId: "cls-1" },
  { id: "std-3", nis: "10203", fullName: "Bagus Setiawan", gender: "Laki-laki", birthPlace: "Surabaya", birthDate: "2010-02-18", address: "Perum Indah Lestari Blok B3, Jakarta", parentPhone: "08123456003", classId: "cls-1" },
  { id: "std-4", nis: "10204", fullName: "Citra Kirana", gender: "Perempuan", birthPlace: "Semarang", birthDate: "2010-11-05", address: "Jl. Sudirman Gg. Melati No. 8, Jakarta", parentPhone: "08123456004", classId: "cls-1" },
  { id: "std-5", nis: "10205", fullName: "Dwi Haryanto", gender: "Laki-laki", birthPlace: "Yogyakarta", birthDate: "2010-07-30", address: "Jl. Veteran No. 99, Jakarta", parentPhone: "08123456005", classId: "cls-1" },
  
  { id: "std-6", nis: "11301", fullName: "Farhan Nugraha", gender: "Laki-laki", birthPlace: "Bogor", birthDate: "2009-04-14", address: "Jl. Pajajaran No. 20, Jakarta", parentPhone: "08123456006", classId: "cls-2" },
  { id: "std-7", nis: "11302", fullName: "Gita Lestari", gender: "Perempuan", birthPlace: "Malang", birthDate: "2009-08-21", address: "Jl. Ahmad Yani No. 11, Jakarta", parentPhone: "08123456007", classId: "cls-2" },
  { id: "std-8", nis: "11303", fullName: "Hendra Wijaya", gender: "Laki-laki", birthPlace: "Jakarta", birthDate: "2009-12-03", address: "Jl. Gatot Subroto No. 56, Jakarta", parentPhone: "08123456008", classId: "cls-2" },
  { id: "std-9", nis: "11304", fullName: "Indah Permatasari", gender: "Perempuan", birthPlace: "Surakarta", birthDate: "2009-01-15", address: "Jl. Slamet Riyadi No. 4, Jakarta", parentPhone: "08123456009", classId: "cls-2" },

  { id: "std-10", nis: "12401", fullName: "Joko Susilo", gender: "Laki-laki", birthPlace: "Solo", birthDate: "2008-06-25", address: "Jl. Kaliurang Km 5, Jakarta", parentPhone: "08123456010", classId: "cls-3" },
  { id: "std-11", nis: "12402", fullName: "Kartika Sari", gender: "Perempuan", birthPlace: "Medan", birthDate: "2008-03-08", address: "Jl. Sisingamangaraja No. 88, Jakarta", parentPhone: "08123456011", classId: "cls-3" },

  { id: "std-xii2-1", nis: "12501", fullName: "Ahmad Rizky", gender: "Laki-laki", birthPlace: "Jakarta", birthDate: "2008-04-10", address: "Jl. Merdeka No. 88, Jakarta", parentPhone: "081234567901", classId: "cls-xii2", email: "ahmad.xii2@pouhe.id", password: "password123", isVerified: true },
  { id: "std-xii2-2", nis: "12502", fullName: "Siti Nurhaliza", gender: "Perempuan", birthPlace: "Bandung", birthDate: "2008-08-15", address: "Jl. Mawar No. 12, Jakarta", parentPhone: "081234567902", classId: "cls-xii2", email: "siti.xii2@pouhe.id", password: "password123", isVerified: true },
];

const initialGrades: Grade[] = [
  { id: "grd-1", studentNis: "10201", classId: "cls-1", subjectId: "sub-1", assignmentScore: 85, dailyScore: 80, ptsScore: 75, pasScore: 80, finalScore: 79.5, predicate: "B" },
  { id: "grd-2", studentNis: "10202", classId: "cls-1", subjectId: "sub-1", assignmentScore: 90, dailyScore: 88, ptsScore: 85, pasScore: 92, finalScore: 89.0, predicate: "A" },
  { id: "grd-3", studentNis: "10203", classId: "cls-1", subjectId: "sub-1", assignmentScore: 70, dailyScore: 75, ptsScore: 70, pasScore: 68, finalScore: 70.9, predicate: "C" },
  { id: "grd-4", studentNis: "10204", classId: "cls-1", subjectId: "sub-1", assignmentScore: 95, dailyScore: 90, ptsScore: 88, pasScore: 90, finalScore: 90.6, predicate: "A" },
  { id: "grd-5", studentNis: "10205", classId: "cls-1", subjectId: "sub-1", assignmentScore: 75, dailyScore: 78, ptsScore: 80, pasScore: 72, finalScore: 76.0, predicate: "B" },

  { id: "grd-6", studentNis: "11301", classId: "cls-2", subjectId: "sub-tl", assignmentScore: 80, dailyScore: 85, ptsScore: 80, pasScore: 85, finalScore: 83.0, predicate: "B" },
  { id: "grd-7", studentNis: "11302", classId: "cls-2", subjectId: "sub-tl", assignmentScore: 92, dailyScore: 90, ptsScore: 95, pasScore: 88, finalScore: 90.8, predicate: "A" },
];

const initialAttendance: Attendance[] = [
  { id: "att-1", date: "2026-07-06", subjectId: "sub-1", classId: "cls-1", studentNis: "10201", status: "Hadir" },
  { id: "att-2", date: "2026-07-06", subjectId: "sub-1", classId: "cls-1", studentNis: "10202", status: "Hadir" },
  { id: "att-3", date: "2026-07-06", subjectId: "sub-1", classId: "cls-1", studentNis: "10203", status: "Izin" },
  { id: "att-4", date: "2026-07-06", subjectId: "sub-1", classId: "cls-1", studentNis: "10204", status: "Hadir" },
  { id: "att-5", date: "2026-07-06", subjectId: "sub-1", classId: "cls-1", studentNis: "10205", status: "Sakit" },

  { id: "att-6", date: "2026-07-03", subjectId: "sub-1", classId: "cls-1", studentNis: "10201", status: "Hadir" },
  { id: "att-7", date: "2026-07-03", subjectId: "sub-1", classId: "cls-1", studentNis: "10202", status: "Hadir" },
  { id: "att-8", date: "2026-07-03", subjectId: "sub-1", classId: "cls-1", studentNis: "10203", status: "Hadir" },
  { id: "att-9", date: "2026-07-03", subjectId: "sub-1", classId: "cls-1", studentNis: "10204", status: "Hadir" },
  { id: "att-10", date: "2026-07-03", subjectId: "sub-1", classId: "cls-1", studentNis: "10205", status: "Hadir" },

  { id: "att-11", date: "2026-07-02", subjectId: "sub-1", classId: "cls-1", studentNis: "10201", status: "Hadir" },
  { id: "att-12", date: "2026-07-02", subjectId: "sub-1", classId: "cls-1", studentNis: "10202", status: "Hadir" },
  { id: "att-13", date: "2026-07-02", subjectId: "sub-1", classId: "cls-1", studentNis: "10203", status: "Alfa" },
  { id: "att-14", date: "2026-07-02", subjectId: "sub-1", classId: "cls-1", studentNis: "10204", status: "Hadir" },
  { id: "att-15", date: "2026-07-02", subjectId: "sub-1", classId: "cls-1", studentNis: "10205", status: "Hadir" },

  { id: "att-16", date: "2026-07-06", subjectId: "sub-2", classId: "cls-2", studentNis: "11301", status: "Hadir" },
  { id: "att-17", date: "2026-07-06", subjectId: "sub-2", classId: "cls-2", studentNis: "11302", status: "Hadir" },
  { id: "att-18", date: "2026-07-06", subjectId: "sub-2", classId: "cls-2", studentNis: "11303", status: "Hadir" },
  { id: "att-19", date: "2026-07-06", subjectId: "sub-2", classId: "cls-2", studentNis: "11304", status: "Hadir" },
];

const initialJournals: TeachingJournal[] = [
  { id: "jnl-1", date: "2026-07-06", subjectId: "sub-1", classId: "cls-1", sessionTime: "07:30 - 09:00", topic: "Persamaan dan Pertidaksamaan Nilai Mutlak", method: "Diskusi Kelompok & Ceramah", attendingCount: 3, notes: "Siswa cukup antusias, namun 2 siswa (Bagus izin, Dwi sakit) berhalangan hadir.", attachmentName: "materi_nilai_mutlak.pdf" },
  { id: "jnl-2", date: "2026-07-06", subjectId: "sub-2", classId: "cls-2", sessionTime: "09:30 - 11:00", topic: "Rumus Jumlah dan Selisih Sinus Cosinus", method: "Problem-Based Learning", attendingCount: 4, notes: "Siswa dapat memahami rumus dasar dengan baik. Latihan soal diselesaikan tepat waktu.", attachmentName: "soal_latihan_trigono.pdf" },
  { id: "jnl-3", date: "2026-07-03", subjectId: "sub-1", classId: "cls-1", sessionTime: "07:30 - 09:00", topic: "Konsep Dasar Nilai Mutlak Linear Satu Variabel", method: "Direct Learning", attendingCount: 5, notes: "Semua siswa hadir dan berpartisipasi aktif dalam sesi perkenalan topik.", attachmentName: "konsep_dasar.docx" },
];

const initialLogs: ActivityLog[] = [
  { id: "log-1", timestamp: "2026-07-06T09:15:00Z", category: "academic", message: "Mengisi jurnal mengajar Kelas X MIPA 1 (Matematika Wajib)" },
  { id: "log-2", timestamp: "2026-07-06T08:30:00Z", category: "academic", message: "Melakukan absensi siswa Kelas X MIPA 1" },
  { id: "log-3", timestamp: "2026-07-05T14:20:00Z", category: "master", message: "Menambahkan Siswa Baru: Kartika Sari (Kelas XII IPS 1)" },
  { id: "log-4", timestamp: "2026-07-05T11:00:00Z", category: "profile", message: "Memperbarui profil guru (Gelar S.Pd)" },
];

const initialTeachingResources: TeachingResource[] = [
  {
    id: "res-1",
    title: "Modul Ajar Matematika - Kelas X Semester 1",
    description: "Modul pembelajaran Kurikulum Merdeka topik Aljabar dan Logaritma.",
    classId: "cls-1",
    subjectId: "sub-1",
    fileName: "Modul_Ajar_Matematika_Kelas_X.pdf",
    fileUrl: "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nCiAgICAgL1BhZ2VzIDIgMCBSCiAgPj4KZW5kb2JqCjIgMCBvYmoKICA8PCAvVHlwZSAvUGFnZXMKICAgICAvS2lkcyBbIDMgMCBSIF0KICAgICAvQ291bnQgMQogID4+CmVuZG9iagozIDAgb2JqCiAgPDwgL1R5cGUgL1BhZ2UKICAgICAvUGFyZW50IDIgMCBSCiAgICAgL01lZGlhQm94IFsgMCAwIDU5NSA4NDIgXQogICAgIC9SZXNvdXJjZXMgPDwgL0ZvbnQgPDwgL0YxIDQgMCBSID4+ID4+CiAgICAgL0NvbnRlbnRzIDUgMCBSCiAgPj4KZW5kb2JqCjQgMCBvYmoKICA8PCAvVHlwZSAvRm9udAogICAgIC9TdWJ0eXBlIC9UeXBlMQogICAgIC9CYXNlRm9udCAvSGVsdmV0aWNhCiAgPj4KZW5kb2JqCjUgMCBvYmoKICA8PCAvTGVuZ3RoIDQ0ID4+CnN0cmVhbQpCVAovRjEgMTIgVGYKMTAwIDcwMCBUZAooRG9rdW1lbiBNb2R1bCBBamFyIE1hdGVtYXRpa2EgS2VsYXMgWCkgVGoKRVQKZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTkgMDAwMDAgbiAKMDAwMDAwMDA3OSAwMDAwMCBuIAowMDAwMDAwMTM5IDAwMDAwIG4gCjAwMDAwMDAyNzAgMDAwMDAgbiAKMDAwMDAwMDMzOCAwMDAwMCBuIAp0cmFpbGVyCiAgPDwgL1NpemUgNgogICAgIC9Sb290IDEgMCBSCiAgPj4Kc3RhcnR4cmVmCjQzMwolJUVPRg==",
    uploadedAt: "2026-07-06 10:00"
  },
  {
    id: "res-2",
    title: "RPP Fisika - Hukum Newton",
    description: "Rencana Pelaksanaan Pembelajaran topik Gerak Lurus dan Hukum Newton.",
    classId: "cls-2",
    subjectId: "sub-2",
    fileName: "RPP_Fisika_Semester_Ganjil.docx",
    fileUrl: "data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEsDBBQAAAAIAHRWfFR/f39/FAAAABQAAAAIAAAAdGVzdC50eHRCVAsAMzM0NzI1MDU2A2FidW5kYW5jZQ==",
    uploadedAt: "2026-07-05 14:30"
  }
];

const initialStudentAssignments: StudentAssignment[] = [];

const initialChats: ParentFeedbackChat[] = [
  {
    id: "chat-1",
    senderId: "teacher",
    senderName: "Ronal Hasan, S.Pd.",
    senderRole: "teacher",
    message: "Selamat pagi Bapak/Ibu sekalian. Forum ini dibuat sebagai sarana komunikasi dua arah dan transparan antara guru dan orang tua murid. Silakan berikan masukan atau pertanyaan terkait proses pembelajaran anak-anak.",
    timestamp: "2026-07-14T08:00:00Z"
  },
  {
    id: "chat-2",
    senderId: "10201",
    senderName: "Budi Pratama (Wali Aditya)",
    senderRole: "parent",
    studentNis: "10201",
    studentName: "Aditya Pratama",
    message: "Terima kasih Bapak Ronal. Sangat baik sekali ada forum transparan ini. Terkait materi Pembelajaran Sosial Emosional (PSE), anak saya sangat antusias bercerita di rumah.",
    timestamp: "2026-07-14T09:30:00Z"
  },
  {
    id: "chat-3",
    senderId: "10202",
    senderName: "Siti Rahmawati (Wali Anisa)",
    senderRole: "parent",
    studentNis: "10202",
    studentName: "Anisa Rahmawati",
    message: "Sama-sama Ibu, saya juga ingin bertanya mengenai rekapan kehadiran bulanan apakah bisa kami pantau berkala di sini?",
    timestamp: "2026-07-14T10:15:00Z"
  },
  {
    id: "chat-4",
    senderId: "teacher",
    senderName: "Ronal Hasan, S.Pd.",
    senderRole: "teacher",
    message: "Tentu saja Ibu Siti. Rekapan kehadiran perpekan dan perbulan sekarang bisa dipantau secara langsung dan real-time di bagian Menu Presensi/Absensi. Semua data terekam transparan.",
    timestamp: "2026-07-14T11:00:00Z"
  }
];

const initialKepsekAccounts: KepsekAccount[] = [
  { id: "kep-1", name: "Haris Saleh, M.Pd", nip: "196712031991031002", email: "harissaleh@sekolah.sch.id", password: "password123", phone: "081234567001" }
];

const initialGuruAccounts: GuruAccount[] = [
  { id: "gur-1", name: "Ronal Hasan, S.Pd.", nip: "202400197231", email: "ronalhasan644@gmail.com", password: "password123", phone: "081234567890", subjectIds: ["sub-1", "sub-tl"], classIds: ["cls-1", "cls-2", "cls-3", "cls-4", "cls-xii2"] },
  { id: "gur-2", name: "Dra. Siti Aminah", nip: "197205121998022001", email: "sitiaminah@sekolah.sch.id", password: "password123", phone: "081234567002" },
  { id: "gur-3", name: "Budi Santoso, S.Kom.", nip: "198511042010011003", email: "budisantoso@sekolah.sch.id", password: "password123", phone: "081234567003" }
];

const initialPerwalianAccounts: PerwalianAccount[] = [
  { id: "wal-xi1", parentName: "Niniek Asih Pratiwi, S.Pd", studentNis: "XI-1", studentName: "Seluruh Siswa XI 1", email: "perwalian.xi1@sch.id", password: "password123", phone: "081234567811" },
  { id: "wal-xi2", parentName: "Melkisedek Kanaitang, S.Pd", studentNis: "XI-2", studentName: "Seluruh Siswa XI 2", email: "perwalian.xi2@sch.id", password: "password123", phone: "081234567812" },
  { id: "wal-xi3", parentName: "Nurpin Sappo, S.Pd", studentNis: "XI-3", studentName: "Seluruh Siswa XI 3", email: "perwalian.xi3@sch.id", password: "password123", phone: "081234567813" },
  { id: "wal-xi4", parentName: "Mohamad Faisal Tangahu, S.Pd", studentNis: "XI-4", studentName: "Seluruh Siswa XI 4", email: "perwalian.xi4@sch.id", password: "password123", phone: "081234567814" },
  { id: "wal-xii2", parentName: "Sindy Destiani Alulu, S.Pd", studentNis: "XII-2", studentName: "Seluruh Siswa XII 2", email: "perwalian.xii2@sch.id", password: "password123", phone: "081234567822" },
  { id: "wal-1", parentName: "Hendra Pratama", studentNis: "10201", studentName: "Aditya Pratama", email: "budi@parent.com", password: "password123", phone: "081234567111" },
  { id: "wal-2", parentName: "Rudi Hartono", studentNis: "10202", studentName: "Anisa Rahmawati", email: "rudi@parent.com", password: "password123", phone: "081234567222" }
];

const initialAdminAccounts: AdminAccount[] = [
  { id: "adm-2", name: "Ronal Hasan", email: "ronalhasan644@gmail.com", password: "password123" }
];

// Save helper
const saveToStorage = (key: string, data: any) => {
  try {
    localStorage.setItem(`guruku_${key}`, JSON.stringify(data));
  } catch (e) {
    console.warn(`Failed to save to localStorage for key: guruku_${key}`, e);
    // If it's a QuotaExceededError, let's prune and recover
    if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
      try {
        console.log("LocalStorage quota exceeded. Attempting self-healing/pruning of student_assignments...");
        // 1. Get the current student_assignments
        const assignmentsStr = localStorage.getItem('guruku_student_assignments');
        if (assignmentsStr) {
          const assignments = JSON.parse(assignmentsStr);
          let pruned = false;
          // Go through all assignments and prune submissions' base64 data URLs
          for (const asg of assignments) {
            if (asg.submissions) {
              for (const sub of asg.submissions) {
                if (sub.submittedFileUrl && sub.submittedFileUrl.startsWith('data:image/')) {
                  sub.submittedFileUrl = '(Berkas lama dihapus dari cache lokal untuk menghemat memori. Berkas tersimpan aman di database.)';
                  pruned = true;
                }
              }
            }
          }
          if (pruned) {
            localStorage.setItem('guruku_student_assignments', JSON.stringify(assignments));
            console.log("Successfully pruned older student_assignments from localStorage.");
            // Retry the original setItem
            localStorage.setItem(`guruku_${key}`, JSON.stringify(data));
            return;
          }
        }
        
        // 2. If it's still full or we couldn't prune, let's try to prune the current data if it is student_assignments
        if (key === 'student_assignments') {
          const currentAsg = JSON.parse(JSON.stringify(data));
          for (const asg of currentAsg) {
            if (asg.submissions) {
              for (const sub of asg.submissions) {
                if (sub.submittedFileUrl && sub.submittedFileUrl.startsWith('data:image/')) {
                  sub.submittedFileUrl = '(Berkas lama dihapus dari cache lokal untuk menghemat memori. Berkas tersimpan aman di database.)';
                }
              }
            }
          }
          localStorage.setItem(`guruku_${key}`, JSON.stringify(currentAsg));
          console.log("Successfully saved a lightweight version of student_assignments directly.");
        }
      } catch (err) {
        console.error("Self-healing localStorage failed", err);
      }
    }
  }
};

// Load helper
const loadFromStorage = (key: string, defaultValue: any) => {
  const value = localStorage.getItem(`guruku_${key}`);
  if (value) {
    try {
      return JSON.parse(value);
    } catch (e) {
      console.error(`Failed to parse storage key: guruku_${key}`, e);
    }
  }
  saveToStorage(key, defaultValue);
  return defaultValue;
};

// --- MAPPERS TO TRANSLATE SNAKE_CASE POSTGRES TO CAMELCASE TYPES ---
const mapProfileFromDb = (row: any): TeacherProfile => ({
  name: row.name,
  nip: row.nip,
  email: row.email,
  phone: row.phone || '',
  photoUrl: row.photo_url || '',
});

const mapProfileToDb = (p: TeacherProfile) => ({
  id: 'single-teacher',
  name: p.name,
  nip: p.nip,
  email: p.email,
  phone: p.phone,
  photo_url: p.photoUrl,
});

const mapChatFromDb = (row: any): ParentFeedbackChat => ({
  id: row.id,
  senderId: row.sender_id,
  senderName: row.sender_name,
  senderRole: row.sender_role as 'teacher' | 'parent',
  studentNis: row.student_nis || undefined,
  studentName: row.student_name || undefined,
  message: row.message,
  timestamp: row.timestamp,
});

const mapChatToDb = (c: ParentFeedbackChat) => ({
  id: c.id,
  sender_id: c.senderId || 'unknown',
  sender_name: c.senderName || 'Anonymous',
  sender_role: c.senderRole || 'teacher',
  student_nis: c.studentNis || null,
  student_name: c.studentName || null,
  message: c.message,
  timestamp: c.timestamp || new Date().toISOString(),
});

const mapClassFromDb = (row: any): SchoolClass => ({
  id: row.id,
  name: row.name,
  level: row.level,
  academicYear: row.academic_year,
});

const mapClassToDb = (c: SchoolClass) => ({
  id: c.id,
  name: c.name,
  level: c.level,
  academic_year: c.academicYear,
});

const mapStudentFromDb = (row: any): Student => ({
  id: (row && row.id && String(row.id).trim() !== '') ? row.id : (row && row.nis ? `std-${row.nis}` : `std-${generateId()}`),
  nis: row.nis || '',
  fullName: row.full_name || '',
  gender: row.gender || 'Laki-laki',
  birthPlace: row.birth_place || '',
  birthDate: row.birth_date || '',
  address: row.address || '',
  parentPhone: row.parent_phone || '',
  classId: row.class_id || '',
  email: row.email || '',
  password: row.password || '',
  isVerified: (row.is_verified === null || row.is_verified === undefined) ? true : !!row.is_verified,
  photoUrl: row.photo_url || row.photoUrl || '',
});

const mapStudentToDb = (s: Student) => {
  const studentId = (s && s.id && String(s.id).trim() !== '') ? s.id : (s && s.nis ? `std-${s.nis}` : `std-${generateId()}`);
  if (s && !s.id) {
    s.id = studentId;
  }
  return {
    id: studentId,
    nis: s?.nis || '',
    full_name: s?.fullName || '',
    gender: s?.gender || 'Laki-laki',
    birth_place: s?.birthPlace || null,
    birth_date: s?.birthDate || null,
    address: s?.address || null,
    parent_phone: s?.parentPhone || null,
    class_id: s?.classId || null,
    email: s?.email || null,
    password: s?.password || null,
    is_verified: (s?.isVerified === null || s?.isVerified === undefined) ? true : !!s?.isVerified,
    photo_url: s?.photoUrl || null,
  };
};

const mapGradeFromDb = (row: any): Grade => ({
  id: row.id,
  studentNis: row.student_nis,
  classId: row.class_id,
  subjectId: row.subject_id,
  assignmentScore: Number(row.assignment_score || 0),
  dailyScore: Number(row.daily_score || 0),
  ptsScore: Number(row.pts_score || 0),
  pasScore: Number(row.pas_score || 0),
  finalScore: Number(row.final_score || 0),
  predicate: row.predicate || 'E',
  assignmentFileName: row.assignment_file_name || undefined,
  assignmentFileUrl: row.assignment_file_url || undefined,
});

const mapGradeToDb = (g: Grade) => ({
  id: g.id,
  student_nis: g.studentNis,
  class_id: g.classId,
  subject_id: g.subjectId,
  assignment_score: g.assignmentScore,
  daily_score: g.dailyScore,
  pts_score: g.ptsScore,
  pas_score: g.pasScore,
  final_score: g.finalScore,
  predicate: g.predicate,
});

const mapAttendanceFromDb = (row: any): Attendance => ({
  id: row.id,
  date: row.date,
  subjectId: row.subject_id,
  classId: row.class_id,
  studentNis: row.student_nis,
  status: row.status,
});

const mapAttendanceToDb = (a: Attendance) => ({
  id: a.id,
  date: a.date,
  subject_id: a.subjectId,
  class_id: a.classId,
  student_nis: a.studentNis,
  status: a.status,
});

const mapJournalFromDb = (row: any): TeachingJournal => ({
  id: row.id,
  date: row.date,
  subjectId: row.subject_id,
  classId: row.class_id,
  sessionTime: row.session_time,
  topic: row.topic,
  method: row.method,
  attendingCount: Number(row.attending_count || 0),
  notes: row.notes || '',
  attachmentName: row.attachment_name || undefined,
  attachmentUrl: row.attachment_url || undefined,
});

const mapJournalToDb = (j: TeachingJournal) => ({
  id: j.id,
  date: j.date,
  subject_id: j.subjectId,
  class_id: j.classId,
  session_time: j.sessionTime || '07:30 - 09:00',
  topic: j.topic,
  method: j.method,
  attending_count: j.attendingCount,
  notes: j.notes,
  attachment_name: j.attachmentName || null,
  attachment_url: j.attachmentUrl || null,
});

const parseSubmissions = (subs: any): any[] => {
  if (!subs) return [];
  if (Array.isArray(subs)) return subs;
  if (typeof subs === 'string') {
    try {
      const parsed = JSON.parse(subs);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.warn("Failed to parse submissions JSON:", e);
      return [];
    }
  }
  return [];
};

const mapAssignmentFromDb = (row: any): StudentAssignment => {
  if (!row) return {} as any;
  return {
    id: row.id,
    title: row.title || '',
    description: row.description || '',
    classId: row.classId || row.class_id || row.classid || '',
    subjectId: row.subjectId || row.subject_id || row.subjectid || '',
    dueDate: row.dueDate || row.due_date || row.duedate || '',
    maxScore: Number(row.maxScore ?? row.max_score ?? row.maxscore ?? 100),
    fileName: row.fileName || row.file_name || row.filename || undefined,
    fileUrl: row.fileUrl || row.file_url || row.fileurl || undefined,
    createdAt: row.createdAt || row.created_at || row.createdat || undefined,
    submissions: parseSubmissions(row.submissions),
  };
};

const mapAssignmentToDb = (a: StudentAssignment) => ({
  id: a.id,
  title: a.title,
  description: a.description || null,
  classId: a.classId,
  subjectId: a.subjectId,
  dueDate: a.dueDate,
  maxScore: a.maxScore,
  fileName: a.fileName || null,
  fileUrl: a.fileUrl || null,
  createdAt: a.createdAt || new Date().toISOString().replace('T', ' ').substring(0, 19),
  submissions: a.submissions || [],
});

const mapResourceFromDb = (row: any): TeachingResource => ({
  id: row.id,
  title: row.title,
  description: row.description || '',
  classId: row.classId,
  subjectId: row.subjectId,
  fileName: row.fileName,
  fileUrl: row.fileUrl,
  uploadedAt: row.uploadedAt,
});

const mapResourceToDb = (r: TeachingResource) => ({
  id: r.id,
  title: r.title,
  description: r.description || null,
  classId: r.classId,
  subjectId: r.subjectId,
  fileName: r.fileName,
  fileUrl: r.fileUrl,
  uploadedAt: r.uploadedAt || new Date().toISOString().replace('T', ' ').substring(0, 19),
});

const mapLogFromDb = (row: any): ActivityLog => ({
  id: row.id,
  timestamp: row.timestamp,
  category: row.category,
  message: row.message,
});

const mapLogToDb = (l: ActivityLog) => ({
  id: l.id,
  timestamp: l.timestamp,
  category: l.category,
  message: l.message,
});


// Database state container supporting dual local-storage & real Supabase Postgres sync
class LocalDB {
  profile: TeacherProfile;
  subjects: Subject[];
  classes: SchoolClass[];
  students: Student[];
  grades: Grade[];
  attendance: Attendance[];
  journals: TeachingJournal[];
  teachingResources: TeachingResource[];
  studentAssignments: StudentAssignment[];
  logs: ActivityLog[];
  chats: ParentFeedbackChat[];
  kepsekAccounts: KepsekAccount[];
  guruAccounts: GuruAccount[];
  perwalianAccounts: PerwalianAccount[];
  adminAccounts: AdminAccount[];

  chatChannel: any = null;
  syncInterval: any = null;

  // Supabase Sync states
  supabaseUrl: string = '';
  supabaseAnonKey: string = '';
  supabaseClient: SupabaseClient | null = null;
  syncStatus: 'unconfigured' | 'syncing' | 'connected' | 'error' = 'unconfigured';
  syncError: string = '';

  constructor() {
    this.profile = loadFromStorage('profile', initialProfile);
    this.subjects = loadFromStorage('subjects', initialSubjects);
    this.classes = loadFromStorage('classes', initialClasses);
    this.students = loadFromStorage('students', initialStudents);
    this.grades = loadFromStorage('grades', initialGrades);
    this.attendance = loadFromStorage('attendance', initialAttendance);
    this.journals = loadFromStorage('journals', initialJournals);
    this.teachingResources = loadFromStorage('teaching_resources', initialTeachingResources);
    this.studentAssignments = loadFromStorage('student_assignments', initialStudentAssignments);
    this.logs = loadFromStorage('logs', initialLogs);
    this.chats = loadFromStorage('parent_chats', initialChats);
    this.kepsekAccounts = loadFromStorage('kepsek_accounts', initialKepsekAccounts);
    this.guruAccounts = loadFromStorage('guru_accounts', initialGuruAccounts);
    this.perwalianAccounts = loadFromStorage('perwalian_accounts', initialPerwalianAccounts);
    this.adminAccounts = loadFromStorage('admin_accounts', initialAdminAccounts);

    // Ensure Haris Saleh, M.Pd is default Kepala Sekolah in storage
    const isKepsekHarisMigrated = localStorage.getItem('guruku_kepsek_haris_migrated_v2') === 'true';
    if (!isKepsekHarisMigrated || !this.kepsekAccounts || this.kepsekAccounts.length === 0 || this.kepsekAccounts.some(k => (k.name || '').includes("Mulyadi") || (k.name || '').includes("Mulyono"))) {
      if (!this.kepsekAccounts || this.kepsekAccounts.length === 0) {
        this.kepsekAccounts = [...initialKepsekAccounts];
      } else {
        this.kepsekAccounts = this.kepsekAccounts.map(k => {
          if ((k.name || '').includes("Mulyadi") || (k.name || '').includes("Mulyono") || k.id === "kep-1") {
            return {
              ...k,
              name: "Haris Saleh, M.Pd",
              email: k.email.includes("mulyadi") ? "harissaleh@sekolah.sch.id" : k.email
            };
          }
          return k;
        });
      }
      saveToStorage('kepsek_accounts', this.kepsekAccounts);
      localStorage.setItem('guruku_kepsek_haris_migrated_v2', 'true');
    }

    // Ensure classes are migrated to the correct ones: XI 1, XI 2, XI 3, XI 4, XI 5
    const hasOldClasses = this.classes.some(c => (c.name || '').includes("MIPA") || (c.name || '').includes("IPS"));
    const isMigrated = localStorage.getItem('guruku_classes_migrated_xi_v2') === 'true';
    if (hasOldClasses || !isMigrated) {
      this.classes = [...initialClasses];
      saveToStorage('classes', this.classes);
      localStorage.setItem('guruku_classes_migrated_xi_v2', 'true');
      
      this.students = [...initialStudents];
      saveToStorage('students', this.students);
    }

    // Ensure Ronal Hasan is default profile and PSE is registered
    const isPseMigrated = localStorage.getItem('guruku_pse_migrated_v1') === 'true';
    if (!isPseMigrated || this.profile.name === "Khairina K. Mangge, S.Pd.") {
      this.profile = {
        name: "Ronal Hasan, S.Pd.",
        nip: "202400197231",
        email: "ronalhasan644@gmail.com",
        phone: "081234567890",
        photoUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200"
      };
      saveToStorage('profile', this.profile);

      // Also migrate chats if containing old name
      this.chats = this.chats.map(c => {
        let senderName = c.senderName;
        let message = c.message || '';
        if (senderName === "Khairina K. Mangge, S.Pd.") {
          senderName = "Ronal Hasan, S.Pd.";
        }
        if (message.includes("Ibu Khairina")) {
          message = message.replace("Ibu Khairina", "Bapak Ronal");
        }
        return { ...c, senderName, message };
      });
      saveToStorage('parent_chats', this.chats);
      localStorage.setItem('guruku_pse_migrated_v1', 'true');
    }

    // Filter and keep ONLY allowed subjects: "Matematika Wajib" and "Matematika Tingkat Lanjut"
    const allowedSubjectNames = ["matematika wajib", "matematika tingkat lanjut"];
    const disallowedSubjects = this.subjects.filter(
      s => !allowedSubjectNames.includes((s.name || '').trim().toLowerCase())
    );
    if (disallowedSubjects.length > 0) {
      const disallowedIds = disallowedSubjects.map(s => s.id);
      this.subjects = this.subjects.filter(s => !disallowedIds.includes(s.id));
      this.grades = this.grades.filter(g => !disallowedIds.includes(g.subjectId));
      this.attendance = this.attendance.filter(a => !disallowedIds.includes(a.subjectId));
      this.journals = this.journals.filter(j => !disallowedIds.includes(j.subjectId));
      this.studentAssignments = this.studentAssignments.filter(asg => !disallowedIds.includes(asg.subjectId));
      disallowedIds.forEach(id => this.pushToSupabase('subjects', 'delete', id));
      saveToStorage('subjects', this.subjects);
      saveToStorage('grades', this.grades);
      saveToStorage('attendance', this.attendance);
      saveToStorage('journals', this.journals);
      saveToStorage('student_assignments', this.studentAssignments);
    }

    // Ensure Matematika Wajib and Matematika Tingkat Lanjut exist
    if (!this.subjects.some(s => (s.name || '').toLowerCase() === 'matematika wajib')) {
      this.subjects.push({ id: "sub-1", code: "MAT-10", name: "Matematika Wajib" });
      saveToStorage('subjects', this.subjects);
    }
    if (!this.subjects.some(s => (s.name || '').toLowerCase() === 'matematika tingkat lanjut')) {
      this.subjects.push({ id: "sub-tl", code: "MAT-TL", name: "Matematika Tingkat Lanjut" });
      saveToStorage('subjects', this.subjects);
    }

    // Remove only old legacy MIPA/IPS classes if present
    const disallowedClasses = this.classes.filter(c => {
      const normName = (c.name || '').trim().toLowerCase();
      return normName.includes('mipa') || normName.includes('ips');
    });
    if (disallowedClasses.length > 0) {
      disallowedClasses.forEach(cls => {
        const targetId = cls.id;
        this.classes = this.classes.filter(c => c.id !== targetId);
        this.students = this.students.filter(s => s.classId !== targetId);
        this.grades = this.grades.filter(g => g.classId !== targetId);
        this.attendance = this.attendance.filter(a => a.classId !== targetId);
        this.journals = this.journals.filter(j => j.classId !== targetId);
        this.studentAssignments = this.studentAssignments.filter(asg => asg.classId !== targetId);
        this.pushToSupabase('classes', 'delete', targetId);
      });
      saveToStorage('classes', this.classes);
      saveToStorage('students', this.students);
    }

    // Ensure class "XII 2" exists in this.classes if missing
    if (!this.classes.some(c => (c.name || '').trim().toLowerCase() === 'xii 2')) {
      const xii2Class: SchoolClass = { id: "cls-xii2", name: "XII 2", level: "XII", academicYear: "2025/2026" };
      this.classes.push(xii2Class);
      saveToStorage('classes', this.classes);
    }

    // Ensure default students for XII 2 exist if none found
    const hasXII2Students = this.students.some(s => s.classId === 'cls-xii2' || (s.classId && (this.classes.find(c => c.id === s.classId)?.name || '').trim().toLowerCase() === 'xii 2'));
    if (!hasXII2Students) {
      const defaultXII2Students: Student[] = [
        { id: "std-xii2-1", nis: "12501", fullName: "Ahmad Rizky", gender: "Laki-laki", birthPlace: "Jakarta", birthDate: "2008-04-10", address: "Jl. Merdeka No. 88, Jakarta", parentPhone: "081234567901", classId: "cls-xii2", email: "ahmad.xii2@pouhe.id", password: "password123", isVerified: true },
        { id: "std-xii2-2", nis: "12502", fullName: "Siti Nurhaliza", gender: "Perempuan", birthPlace: "Bandung", birthDate: "2008-08-15", address: "Jl. Mawar No. 12, Jakarta", parentPhone: "081234567902", classId: "cls-xii2", email: "siti.xii2@pouhe.id", password: "password123", isVerified: true }
      ];
      this.students.push(...defaultXII2Students);
      saveToStorage('students', this.students);
    }

    // Clean up residual students from class X 1 if present
    if (this.students.some(s => s.classId === 'cls-x1' || (s.id && s.id.startsWith('std-x')))) {
      this.students = this.students.filter(s => s.classId !== 'cls-x1' && (!s.id || !s.id.startsWith('std-x')));
      saveToStorage('students', this.students);
    }

    // Filter out uwaishasan@gmail.com from adminAccounts if present in storage
    const hasUwais = this.adminAccounts.some(a => (a.email || '').toLowerCase().trim() === 'uwaishasan@gmail.com');
    if (hasUwais) {
      this.adminAccounts = this.adminAccounts.filter(a => (a.email || '').toLowerCase().trim() !== 'uwaishasan@gmail.com');
      saveToStorage('admin_accounts', this.adminAccounts);
    }

    // Ensure ronalhasan644@gmail.com is present as an admin in stored accounts and has correct credentials
    const existingRonal = this.adminAccounts.find(a => (a.email || '').toLowerCase().trim() === 'ronalhasan644@gmail.com');
    if (!existingRonal) {
      this.adminAccounts.push({
        id: "adm-2",
        name: "Ronal Hasan",
        email: "ronalhasan644@gmail.com",
        password: "password123"
      });
      saveToStorage('admin_accounts', this.adminAccounts);
    } else {
      existingRonal.password = "password123";
      existingRonal.name = "Ronal Hasan";
      saveToStorage('admin_accounts', this.adminAccounts);
    }

    // Clean up perwalian account XI 5 and class XI 5 if present
    this.perwalianAccounts = this.perwalianAccounts.filter(p => 
      p.id !== 'wal-xi5' && 
      (p.email || '').toLowerCase().trim() !== 'perwalian.xi5@sch.id' && 
      (p.studentNis || '').trim().toUpperCase() !== 'XI-5' &&
      !(p.parentName || '').toLowerCase().includes('xi 5')
    );
    saveToStorage('perwalian_accounts', this.perwalianAccounts);

    this.classes = this.classes.filter(c => c.id !== 'cls-5' && (c.name || '').trim().toUpperCase() !== 'XI 5');
    saveToStorage('classes', this.classes);

    // Ensure the class-wide perwalian accounts exist
    this.ensureClassPerwalianAccounts();

    // Initialize Supabase after fetching config from server
    this.loadServerConfig();
  }

  ensureClassPerwalianAccounts() {
    let changed = false;

    const defaultClassWaliNames: Record<string, string> = {
      "xi1": "Niniek Asih Pratiwi, S.Pd",
      "xi2": "Melkisedek Kanaitang, S.Pd",
      "xi3": "Nurpin Sappo, S.Pd",
      "xi4": "Mohamad Faisal Tangahu, S.Pd",
      "xii2": "Sindy Destiani Alulu, S.Pd"
    };

    const defaultClasses = [
      { name: "XI 1", nis: "XI-1", slug: "xi1", email: "perwalian.xi1@sch.id", phone: "081234567811" },
      { name: "XI 2", nis: "XI-2", slug: "xi2", email: "perwalian.xi2@sch.id", phone: "081234567812" },
      { name: "XI 3", nis: "XI-3", slug: "xi3", email: "perwalian.xi3@sch.id", phone: "081234567813" },
      { name: "XI 4", nis: "XI-4", slug: "xi4", email: "perwalian.xi4@sch.id", phone: "081234567814" },
      { name: "XII 2", nis: "XII-2", slug: "xii2", email: "perwalian.xii2@sch.id", phone: "081234567822" }
    ];

    const allClassItems = [...defaultClasses];
    if (this.classes && Array.isArray(this.classes)) {
      this.classes.forEach(c => {
        if (!c.name) return;
        const cName = c.name.trim();
        const cSlug = cName.toLowerCase().replace(/\s+/g, '');
        const cNis = cName.replace(/\s+/g, '-').toUpperCase();
        if (!allClassItems.some(dc => dc.slug === cSlug || dc.name.toLowerCase() === cName.toLowerCase())) {
          allClassItems.push({
            name: cName,
            nis: cNis,
            slug: cSlug,
            email: `perwalian.${cSlug}@sch.id`,
            phone: "0812345678" + Math.floor(10 + Math.random() * 89)
          });
        }
      });
    }

    allClassItems.forEach(item => {
      const id = `wal-${item.slug}`;
      const defaultTeacherName = defaultClassWaliNames[item.slug] || `Perwalian ${item.name}`;
      const studentName = `Seluruh Siswa ${item.name}`;

      const existingIndex = this.perwalianAccounts.findIndex(p => 
        p.id === id || 
        (p.email || '').toLowerCase().trim() === item.email.toLowerCase() ||
        (p.studentNis || '').trim().toLowerCase() === item.nis.toLowerCase() ||
        (p.parentName || '').trim().toLowerCase() === defaultTeacherName.toLowerCase() ||
        (p.parentName || '').trim().toLowerCase() === `perwalian ${item.name}`.toLowerCase()
      );

      if (existingIndex === -1) {
        this.perwalianAccounts.push({
          id,
          parentName: defaultTeacherName,
          studentNis: item.nis,
          studentName,
          email: item.email,
          password: "password123",
          phone: item.phone
        });
        changed = true;
      } else {
        const existing = this.perwalianAccounts[existingIndex];
        let pChanged = false;
        // Always enforce requested Wali Kelas names if still generic
        if (defaultClassWaliNames[item.slug] && (existing.parentName.startsWith("Perwalian") || existing.parentName.startsWith("Wali Kelas"))) {
          existing.parentName = defaultClassWaliNames[item.slug];
          pChanged = true;
        }
        if (!existing.studentNis || existing.studentNis !== item.nis) {
          existing.studentNis = item.nis;
          pChanged = true;
        }
        if (!existing.password || existing.password.trim() === '') {
          existing.password = "password123";
          pChanged = true;
        }
        if (!existing.email || existing.email.trim() === '') {
          existing.email = item.email;
          pChanged = true;
        }
        if (pChanged) changed = true;
      }
    });

    if (changed) {
      saveToStorage('perwalian_accounts', this.perwalianAccounts);
      this.pushAccountsToServer();
    }
  }

  getWaliKelasForClass(classIdOrName: string): string {
    if (!classIdOrName) return 'Wali Kelas';
    const cls = this.classes.find(c => c.id === classIdOrName || c.name.trim().toLowerCase() === classIdOrName.trim().toLowerCase());
    const className = cls ? cls.name.trim() : classIdOrName.trim();
    const cSlug = className.toLowerCase().replace(/\s+/g, '');
    if (cSlug === 'xi1') return 'Niniek Asih Pratiwi, S.Pd';
    if (cSlug === 'xi2') return 'Melkisedek Kanaitang, S.Pd';
    if (cSlug === 'xi3') return 'Nurpin Sappo, S.Pd';
    if (cSlug === 'xi4') return 'Mohamad Faisal Tangahu, S.Pd';
    if (cSlug === 'xii2') return 'Sindy Destiani Alulu, S.Pd';

    const p = this.perwalianAccounts.find(acc => 
      acc.studentNis?.trim().toLowerCase() === (cls ? cls.name.replace(/\s+/g, '-').toLowerCase() : classIdOrName.toLowerCase()) ||
      acc.id === `wal-${cSlug}`
    );
    return p?.parentName || 'Wali Kelas';
  }

  // Asynchronously fetch shared Supabase config and accounts from backend server
  async loadServerConfig() {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        if (data.supabaseUrl && data.supabaseAnonKey) {
          this.supabaseUrl = data.supabaseUrl;
          this.supabaseAnonKey = data.supabaseAnonKey;
          
          localStorage.setItem('guruku_supabase_url', data.supabaseUrl);
          localStorage.setItem('guruku_supabase_anon_key', data.supabaseAnonKey);
          
          this.initSupabase();
        }
      }
    } catch (err) {
      console.warn("Failed to load server config:", err);
    }

    try {
      const resAcc = await fetch('/api/accounts');
      if (resAcc.ok) {
        const data = await resAcc.json();
        let updated = false;

        if (data.adminAccounts && Array.isArray(data.adminAccounts)) {
          this.adminAccounts = data.adminAccounts;
          saveToStorage('admin_accounts', this.adminAccounts);
          updated = true;
        }
        if (data.kepsekAccounts && Array.isArray(data.kepsekAccounts)) {
          this.kepsekAccounts = data.kepsekAccounts;
          saveToStorage('kepsek_accounts', this.kepsekAccounts);
          updated = true;
        }
        if (data.guruAccounts && Array.isArray(data.guruAccounts)) {
          this.guruAccounts = data.guruAccounts;
          saveToStorage('guru_accounts', this.guruAccounts);
          updated = true;
        }
        if (data.perwalianAccounts && Array.isArray(data.perwalianAccounts)) {
          const merged = data.perwalianAccounts.map(mp => {
            const lp = this.perwalianAccounts.find(x => x.id === mp.id || (x.email && mp.email && x.email.toLowerCase().trim() === mp.email.toLowerCase().trim()));
            return {
              ...mp,
              photoUrl: mp.photoUrl || lp?.photoUrl
            };
          });
          this.perwalianAccounts.forEach(lp => {
            if (!merged.some(mp => mp.id === lp.id || (mp.email && lp.email && mp.email.toLowerCase().trim() === lp.email.toLowerCase().trim()))) {
              merged.push(lp);
            }
          });
          this.perwalianAccounts = merged;
          saveToStorage('perwalian_accounts', this.perwalianAccounts);
          updated = true;
        }
        this.ensureClassPerwalianAccounts();
        if (data.profile) {
          this.profile = data.profile;
          saveToStorage('profile', this.profile);
          updated = true;
        }

        if (updated) {
          window.dispatchEvent(new CustomEvent('guruku_accounts_updated'));
        }
      }
    } catch (err) {
      console.warn("Failed to load server accounts config:", err);
    }

    // Listen for storage events from other tabs/windows for instant cross-tab real-time reactivity
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('guruku_')) {
          const cleanKey = e.key.replace('guruku_', '');
          if (cleanKey === 'student_assignments') {
            this.studentAssignments = loadFromStorage('student_assignments', initialStudentAssignments);
          } else if (cleanKey === 'classes') {
            this.classes = loadFromStorage('classes', initialClasses);
          } else if (cleanKey === 'students') {
            this.students = loadFromStorage('students', initialStudents);
          } else if (cleanKey === 'subjects') {
            this.subjects = loadFromStorage('subjects', initialSubjects);
          } else if (cleanKey === 'grades') {
            this.grades = loadFromStorage('grades', initialGrades);
          } else if (cleanKey === 'attendance') {
            this.attendance = loadFromStorage('attendance', initialAttendance);
          } else if (cleanKey === 'journals') {
            this.journals = loadFromStorage('journals', initialJournals);
          } else if (cleanKey === 'teaching_resources') {
            this.teachingResources = loadFromStorage('teaching_resources', initialTeachingResources);
          } else if (cleanKey === 'parent_chats') {
            this.chats = loadFromStorage('parent_chats', initialChats);
          }
          this.notifySync();
        }
      });
    }

    // Fallback/Ensure Supabase init and notify
    this.initSupabase();
    this.notifySync();
  }

  // Push all accounts config to backend server for persistence across publish/redeploy
  async pushAccountsToServer() {
    try {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminAccounts: this.adminAccounts,
          kepsekAccounts: this.kepsekAccounts,
          guruAccounts: this.guruAccounts,
          perwalianAccounts: this.perwalianAccounts,
          profile: this.profile
        })
      });
      window.dispatchEvent(new CustomEvent('guruku_accounts_updated'));
    } catch (err) {
      console.warn("Failed to post accounts to server:", err);
    }
  }

  // Initializing Supabase client
  initSupabase() {
    this.supabaseUrl = localStorage.getItem('guruku_supabase_url') || (import.meta as any).env.VITE_SUPABASE_URL || '';
    this.supabaseAnonKey = localStorage.getItem('guruku_supabase_anon_key') || (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

    if (this.chatChannel) {
      try {
        this.supabaseClient?.removeChannel(this.chatChannel);
      } catch (err) {
        console.error("Failed to remove old channel:", err);
      }
      this.chatChannel = null;
    }
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }

    if (this.supabaseUrl && this.supabaseAnonKey) {
      try {
        this.supabaseClient = createClient(this.supabaseUrl, this.supabaseAnonKey, {
          auth: { persistSession: false }
        });
        this.syncStatus = 'connected';
        this.syncError = '';
        this.pullFromSupabase();
        this.setupRealtimeSubscriptions();
        
        // Background polling interval every 10s to guarantee sync even if websocket drops
        this.syncInterval = setInterval(() => {
          this.pullFromSupabase();
        }, 10000);
      } catch (e: any) {
        this.syncStatus = 'error';
        this.syncError = e.message || 'Gagal inisialisasi Supabase client.';
        console.error("Supabase initialization error:", e);
      }
    } else {
      this.syncStatus = 'unconfigured';
      this.supabaseClient = null;
    }
  }

  // Update Supabase configuration manually from UI and save to server
  async configureSupabase(url: string, key: string) {
    localStorage.setItem('guruku_supabase_url', url.trim());
    localStorage.setItem('guruku_supabase_anon_key', key.trim());
    this.initSupabase();
    this.notifySync();

    // Persist config to backend so all portals (students, parents, other teachers) connect to the same DB
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supabaseUrl: url.trim(), supabaseAnonKey: key.trim() })
      });
    } catch (err) {
      console.warn("Failed to post config to server:", err);
    }
  }

  // Disconnect Supabase completely
  async disconnectSupabase() {
    localStorage.removeItem('guruku_supabase_url');
    localStorage.removeItem('guruku_supabase_anon_key');
    if (this.chatChannel) {
      try {
        this.supabaseClient?.removeChannel(this.chatChannel);
      } catch (err) {
        console.error("Failed to remove channel on disconnect:", err);
      }
      this.chatChannel = null;
    }
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    this.supabaseUrl = '';
    this.supabaseAnonKey = '';
    this.supabaseClient = null;
    this.syncStatus = 'unconfigured';
    this.syncError = '';
    this.notifySync();

    // Clear config on backend
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supabaseUrl: '', supabaseAnonKey: '' })
      });
    } catch (err) {
      console.warn("Failed to clear config on server:", err);
    }
  }

  // Set up Supabase real-time subscriptions for multi-client collaboration and real-time updates
  setupRealtimeSubscriptions() {
    if (!this.supabaseClient) return;

    try {
      this.chatChannel = this.supabaseClient
        .channel('guruku-all-realtime')
        // A. Listen to parent chats changes
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'parent_feedback_chats' },
          (payload) => {
            console.log('Realtime chat change received:', payload);
            if (payload.eventType === 'INSERT') {
              const newChat = mapChatFromDb(payload.new);
              if (!this.chats.some(c => c.id === newChat.id)) {
                this.chats.push(newChat);
                saveToStorage('parent_chats', this.chats);
                this.notifyChatUpdated(newChat);
              }
            } else if (payload.eventType === 'UPDATE') {
              const updatedChat = mapChatFromDb(payload.new);
              this.chats = this.chats.map(c => c.id === updatedChat.id ? updatedChat : c);
              saveToStorage('parent_chats', this.chats);
              this.notifyChatUpdated(updatedChat);
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old?.id;
              if (deletedId) {
                this.chats = this.chats.filter(c => c.id !== deletedId);
                saveToStorage('parent_chats', this.chats);
                this.notifyChatUpdated(null);
              }
            }
          }
        )
        // B. Listen to students changes (real-time import/updates sync)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'students' },
          (payload) => {
            console.log('Realtime student change received:', payload);
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              const student = mapStudentFromDb(payload.new);
              const idx = this.students.findIndex(s => s.id === student.id);
              if (idx !== -1) {
                this.students[idx] = student;
              } else {
                this.students.push(student);
              }
              saveToStorage('students', this.students);
              this.notifySync();
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old?.id;
              if (deletedId) {
                this.students = this.students.filter(s => s.id !== deletedId);
                saveToStorage('students', this.students);
                this.notifySync();
              }
            }
          }
        )
        // C. Listen to grades changes (real-time grades sync)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'grades' },
          (payload) => {
            console.log('Realtime grade change received:', payload);
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              const grade = mapGradeFromDb(payload.new);
              const idx = this.grades.findIndex(g => g.id === grade.id);
              if (idx !== -1) {
                this.grades[idx] = grade;
              } else {
                this.grades.push(grade);
              }
              saveToStorage('grades', this.grades);
              this.notifySync();
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old?.id;
              if (deletedId) {
                this.grades = this.grades.filter(g => g.id !== deletedId);
                saveToStorage('grades', this.grades);
                this.notifySync();
              }
            }
          }
        )
        // D. Listen to attendance changes (real-time attendance sync)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'attendance' },
          (payload) => {
            console.log('Realtime attendance change received:', payload);
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              const att = mapAttendanceFromDb(payload.new);
              const idx = this.attendance.findIndex(a => a.id === att.id);
              if (idx !== -1) {
                this.attendance[idx] = att;
              } else {
                this.attendance.push(att);
              }
              saveToStorage('attendance', this.attendance);
              this.notifySync();
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old?.id;
              if (deletedId) {
                this.attendance = this.attendance.filter(a => a.id !== deletedId);
                saveToStorage('attendance', this.attendance);
                this.notifySync();
              }
            }
          }
        )
        // E. Listen to student assignments changes
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_assignments' },
          (payload) => {
            console.log('Realtime assignment change received:', payload);
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              const asg = mapAssignmentFromDb(payload.new);
              const idx = this.studentAssignments.findIndex(a => a.id === asg.id);
              if (idx !== -1) {
                this.studentAssignments[idx] = asg;
              } else {
                this.studentAssignments.push(asg);
              }
              saveToStorage('student_assignments', this.studentAssignments);
              this.notifySync();
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old?.id;
              if (deletedId) {
                this.studentAssignments = this.studentAssignments.filter(a => a.id !== deletedId);
                saveToStorage('student_assignments', this.studentAssignments);
                this.notifySync();
              } else {
                this.pullFromSupabase();
              }
            }
          }
        )
        // F. Listen to teaching_resources changes
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'teaching_resources' },
          (payload) => {
            console.log('Realtime resource change received:', payload);
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              const res = mapResourceFromDb(payload.new);
              const idx = this.teachingResources.findIndex(r => r.id === res.id);
              if (idx !== -1) {
                this.teachingResources[idx] = res;
              } else {
                this.teachingResources.push(res);
              }
              saveToStorage('teaching_resources', this.teachingResources);
              this.notifySync();
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old?.id;
              if (deletedId) {
                this.teachingResources = this.teachingResources.filter(r => r.id !== deletedId);
                saveToStorage('teaching_resources', this.teachingResources);
                this.notifySync();
              } else {
                this.pullFromSupabase();
              }
            }
          }
        )
        .subscribe();
    } catch (err) {
      console.error("Failed to set up realtime subscriptions:", err);
    }
  }

  private notifyChatUpdated(chat: ParentFeedbackChat | null) {
    window.dispatchEvent(new CustomEvent('guruku_chat_updated', { detail: chat }));
  }

  // Pull all tables from Supabase and sync with local storage
  async pullFromSupabase() {
    if (!this.supabaseClient) return;
    this.syncStatus = 'syncing';
    this.notifySync();

    try {
      // 1. Pull subjects
      const { data: dbSubjects, error: errSub } = await this.supabaseClient.from('subjects').select('*');
      if (errSub) throw errSub;

      // 2. Pull classes
      const { data: dbClasses, error: errCls } = await this.supabaseClient.from('classes').select('*');
      if (errCls) throw errCls;

      // 3. Pull students
      const { data: dbStudents, error: errStd } = await this.supabaseClient.from('students').select('*');
      if (errStd) throw errStd;

      // 4. Pull grades
      const { data: dbGrades, error: errGrd } = await this.supabaseClient.from('grades').select('*');
      if (errGrd) throw errGrd;

      // 5. Pull attendance
      const { data: dbAtt, error: errAtt } = await this.supabaseClient.from('attendance').select('*');
      if (errAtt) throw errAtt;

      // 6. Pull journals
      const { data: dbJnl, error: errJnl } = await this.supabaseClient.from('journals').select('*');
      if (errJnl) throw errJnl;

      // 7. Pull teacher_profile
      const { data: dbProfile, error: errProf } = await this.supabaseClient.from('teacher_profile').select('*').eq('id', 'single-teacher').maybeSingle();
      if (errProf) throw errProf;

      // 8. Pull activity_logs
      const { data: dbLogs, error: errLogs } = await this.supabaseClient.from('activity_logs').select('*');
      if (errLogs) throw errLogs;

      // 9. Pull teaching_resources (wrapped in separate try-catch so it is non-blocking if the table doesn't exist yet)
      let dbResources: any[] | null = null;
      try {
        const { data, error } = await this.supabaseClient.from('teaching_resources').select('*');
        if (!error) {
          dbResources = data;
        }
      } catch (resourceErr) {
        console.warn("Table teaching_resources not found on Supabase. Using local copy.", resourceErr);
      }

      // 10. Pull student_assignments (wrapped in separate try-catch so it is non-blocking if the table doesn't exist yet)
      let dbAssignments: any[] | null = null;
      try {
        const { data, error } = await this.supabaseClient.from('student_assignments').select('*');
        if (!error) {
          dbAssignments = data;
        }
      } catch (asgErr) {
        console.warn("Table student_assignments not found on Supabase. Using local copy.", asgErr);
      }

      // 11. Pull parent feedback chats (wrapped in separate try-catch so it is non-blocking)
      let dbChats: any[] | null = null;
      try {
        const { data, error } = await this.supabaseClient.from('parent_feedback_chats').select('*');
        if (!error) {
          dbChats = data;
        }
      } catch (chatErr) {
        console.warn("Table parent_feedback_chats not found on Supabase. Using local copy.", chatErr);
      }

      // Update in-memory collections and save to localStorage
      if (dbSubjects) {
        this.subjects = dbSubjects;
        saveToStorage('subjects', this.subjects);
      }
      if (dbClasses) {
        const pulled = dbClasses.map(mapClassFromDb).filter(c => {
          const name = (c && c.name ? c.name : '').trim().toUpperCase();
          return !(c?.level === 'X' || name.startsWith('X ') || name.startsWith('X1') || name.startsWith('X2') || name.startsWith('X3') || name.startsWith('X4') || name.startsWith('X5') || c?.id === 'cls-x1');
        });
        
        if (!pulled.some(c => (c && c.name ? c.name : '').trim().toLowerCase() === 'xii 2')) {
          const xii2Class: SchoolClass = { id: "cls-xii2", name: "XII 2", level: "XII", academicYear: "2025/2026" };
          pulled.push(xii2Class);
          this.pushToSupabase('classes', 'upsert', mapClassToDb(xii2Class));
        }

        // Dynamic self-healing: migrate local duplicate class IDs to Supabase IDs
        this.resolveAndMergeDuplicateClasses(pulled);
        
        this.classes = pulled;
        saveToStorage('classes', this.classes);
      }
      if (dbStudents) {
        const pulledStudents = dbStudents.map(mapStudentFromDb);
        // Merge photoUrl from existing local student state if pulled student photoUrl is missing
        const mergedStudents: Student[] = pulledStudents.map(pulled => {
          const local = this.students.find(s => s.id === pulled.id || (s.nis && pulled.nis && s.nis === pulled.nis));
          return {
            ...pulled,
            photoUrl: pulled.photoUrl || local?.photoUrl || ''
          };
        });

        const hasXII2 = mergedStudents.some(s => {
          const cls = this.classes.find(c => c.id === s.classId);
          return cls?.name.trim().toLowerCase() === 'xii 2' || s.classId === 'cls-xii2';
        });
        if (!hasXII2) {
          const localXII2Students = this.students.filter(s => {
            const cls = this.classes.find(c => c.id === s.classId);
            return cls?.name.trim().toLowerCase() === 'xii 2' || s.classId === 'cls-xii2';
          });
          if (localXII2Students.length > 0) {
            mergedStudents.push(...localXII2Students);
            localXII2Students.forEach(st => this.pushToSupabase('students', 'upsert', mapStudentToDb(st)));
          }
        }
        this.students = mergedStudents;
        saveToStorage('students', this.students);
      }
      if (dbGrades) {
        this.grades = dbGrades.map(mapGradeFromDb);
        saveToStorage('grades', this.grades);
      }
      if (dbAtt) {
        this.attendance = dbAtt.map(mapAttendanceFromDb);
        saveToStorage('attendance', this.attendance);
      }
      if (dbJnl) {
        this.journals = dbJnl.map(mapJournalFromDb);
        saveToStorage('journals', this.journals);
      }
      if (dbProfile) {
        this.profile = mapProfileFromDb(dbProfile);
        saveToStorage('profile', this.profile);
      }
      if (dbLogs) {
        this.logs = dbLogs.map(mapLogFromDb).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        saveToStorage('logs', this.logs);
      }
      if (dbResources) {
        this.teachingResources = dbResources.map(mapResourceFromDb);
        saveToStorage('teaching_resources', this.teachingResources);
      }
      if (dbAssignments) {
        this.studentAssignments = dbAssignments.map(mapAssignmentFromDb);
        saveToStorage('student_assignments', this.studentAssignments);
      }
      if (dbChats) {
        this.chats = dbChats.map(mapChatFromDb);
        saveToStorage('parent_chats', this.chats);
      }

      this.syncStatus = 'connected';
      this.syncError = '';
      this.notifySync();
    } catch (e: any) {
      this.syncStatus = 'error';
      this.syncError = e.message || 'Gagal mengunduh data dari Supabase.';
      console.error("Supabase pull error:", e);
      this.notifySync();
    }
  }

  // Trigger reactive component updates via DOM events
  private notifySync() {
    window.dispatchEvent(new CustomEvent('guruku_db_synced', { 
      detail: { status: this.syncStatus, error: this.syncError } 
    }));
  }

  // Self-healing class ID and data migration helper
  private resolveAndMergeDuplicateClasses(dbClasses: SchoolClass[]) {
    const idMap: { [oldId: string]: string } = {};
    
    this.classes.forEach(localClass => {
      // Find a Supabase class with the same name (case-insensitive)
      const matchingDbClass = dbClasses.find(db => 
        db.name.trim().toLowerCase() === localClass.name.trim().toLowerCase() &&
        db.id !== localClass.id
      );
      
      if (matchingDbClass) {
        idMap[localClass.id] = matchingDbClass.id;
      }
    });
    
    const migrateId = (oldId: string) => idMap[oldId] || oldId;
    
    const oldIdsToMigrate = Object.keys(idMap);
    if (oldIdsToMigrate.length > 0) {
      console.log("Migrating local class IDs to match Supabase:", idMap);
      
      // 1. Students
      this.students = this.students.map(s => {
        const newClassId = migrateId(s.classId);
        return newClassId !== s.classId ? { ...s, classId: newClassId } : s;
      });
      
      // 2. Grades
      this.grades = this.grades.map(g => {
        const newClassId = migrateId(g.classId);
        return newClassId !== g.classId ? { ...g, classId: newClassId } : g;
      });
      
      // 3. Attendance
      this.attendance = this.attendance.map(a => {
        const newClassId = migrateId(a.classId);
        return newClassId !== a.classId ? { ...a, classId: newClassId } : a;
      });
      
      // 4. Journals
      this.journals = this.journals.map(j => {
        const newClassId = migrateId(j.classId);
        return newClassId !== j.classId ? { ...j, classId: newClassId } : j;
      });
      
      // 5. Assignments
      this.studentAssignments = this.studentAssignments.map(asg => {
        const newClassId = migrateId(asg.classId);
        return newClassId !== asg.classId ? { ...asg, classId: newClassId } : asg;
      });
      
      // 6. Guru Accounts
      this.guruAccounts = this.guruAccounts.map(g => {
        if (g.classIds) {
          const newClassIds = g.classIds.map(migrateId);
          return { ...g, classIds: newClassIds };
        }
        return g;
      });
      
      // 7. Filter out migrated classes from local array to prevent duplicate classes in dropdowns
      this.classes = this.classes.filter(c => !idMap[c.id]);
      
      // Save all updated structures locally
      saveToStorage('classes', this.classes);
      saveToStorage('students', this.students);
      saveToStorage('grades', this.grades);
      saveToStorage('attendance', this.attendance);
      saveToStorage('journals', this.journals);
      saveToStorage('student_assignments', this.studentAssignments);
      saveToStorage('guru_accounts', this.guruAccounts);
    }
  }

  // Helper to push a change to Supabase in the background (non-blocking)
  private async pushToSupabase(table: string, method: 'upsert' | 'delete', data: any, identifierField = 'id') {
    if (!this.supabaseClient) return;

    try {
      if (method === 'upsert') {
        let payload = data;
        if (Array.isArray(data)) {
          payload = data.filter(item => item != null).map(item => {
            if (!item[identifierField]) {
              const fallbackId = item.nis ? `std-${item.nis}` : `${table.slice(0, 3)}-${generateId()}`;
              return { ...item, [identifierField]: fallbackId };
            }
            return item;
          });
        } else if (data != null && typeof data === 'object') {
          if (!data[identifierField]) {
            const fallbackId = data.nis ? `std-${data.nis}` : `${table.slice(0, 3)}-${generateId()}`;
            payload = { ...data, [identifierField]: fallbackId };
          }
        }
        const { error } = await this.supabaseClient.from(table).upsert(payload);
        if (error) throw error;
      } else if (method === 'delete') {
        const { error } = await this.supabaseClient.from(table).delete().eq(identifierField, data);
        if (error) throw error;
      }
      this.syncStatus = 'connected';
      this.syncError = '';
    } catch (e: any) {
      this.syncStatus = 'error';
      this.syncError = `Push gagal (${table}): ${e.message || e}`;
      console.error(`Supabase push error on ${table}:`, e);
    }
    this.notifySync();
  }

  getSyncInfo() {
    return {
      url: this.supabaseUrl,
      key: this.supabaseAnonKey ? `${this.supabaseAnonKey.substring(0, 8)}...${this.supabaseAnonKey.substring(this.supabaseAnonKey.length - 8)}` : '',
      status: this.syncStatus,
      error: this.syncError
    };
  }

  // --- Profile ---
  getProfile() {
    return this.profile;
  }
  updateProfile(data: TeacherProfile) {
    this.profile = { ...this.profile, ...data };
    saveToStorage('profile', this.profile);
    this.addLog('profile', "Memperbarui profil pribadi.");

    // Sync to Supabase
    this.pushToSupabase('teacher_profile', 'upsert', mapProfileToDb(this.profile));
    this.pushAccountsToServer();
    window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: this.profile }));
    return this.profile;
  }

  // --- Subjects ---
  getSubjects() {
    return this.subjects;
  }
  addSubject(data: Omit<Subject, 'id'>) {
    const newSubject = { id: `sub-${generateId()}`, ...data };
    this.subjects.push(newSubject);
    saveToStorage('subjects', this.subjects);
    this.addLog('master', `Menambahkan mata pelajaran: ${data.name} (${data.code})`);

    // Sync to Supabase
    this.pushToSupabase('subjects', 'upsert', newSubject);
    return newSubject;
  }
  updateSubject(id: string, data: Partial<Subject>) {
    this.subjects = this.subjects.map(sub => sub.id === id ? { ...sub, ...data } : sub);
    saveToStorage('subjects', this.subjects);
    this.addLog('master', `Memperbarui mata pelajaran ID: ${id}`);

    // Sync to Supabase
    const updated = this.subjects.find(sub => sub.id === id);
    if (updated) {
      this.pushToSupabase('subjects', 'upsert', updated);
    }
    return updated;
  }
  deleteSubject(id: string) {
    const sub = this.subjects.find(s => s.id === id);
    this.subjects = this.subjects.filter(sub => sub.id !== id);
    saveToStorage('subjects', this.subjects);
    
    // Also cleanup grades, attendance, journals related to this subject locally
    this.grades = this.grades.filter(g => g.subjectId !== id);
    this.attendance = this.attendance.filter(a => a.subjectId !== id);
    this.journals = this.journals.filter(j => j.subjectId !== id);
    saveToStorage('grades', this.grades);
    saveToStorage('attendance', this.attendance);
    saveToStorage('journals', this.journals);
    this.addLog('master', `Menghapus mata pelajaran: ${sub ? sub.name : id}`);

    // Sync to Supabase
    this.pushToSupabase('subjects', 'delete', id);
  }

  // --- Classes ---
  getClasses() {
    return this.classes;
  }
  addClass(data: Omit<SchoolClass, 'id'>) {
    const newClass = { id: `cls-${generateId()}`, ...data };
    this.classes.push(newClass);
    saveToStorage('classes', this.classes);
    this.addLog('master', `Menambahkan kelas baru: ${data.name}`);
    this.notifySync();

    // Sync to Supabase
    this.pushToSupabase('classes', 'upsert', mapClassToDb(newClass));
    return newClass;
  }
  updateClass(id: string, data: Partial<SchoolClass>) {
    this.classes = this.classes.map(c => c.id === id ? { ...c, ...data } : c);
    saveToStorage('classes', this.classes);
    this.addLog('master', `Memperbarui kelas ID: ${id}`);
    this.notifySync();

    // Sync to Supabase
    const updated = this.classes.find(c => c.id === id);
    if (updated) {
      this.pushToSupabase('classes', 'upsert', mapClassToDb(updated));
    }
    return updated;
  }
  deleteClass(id: string) {
    const cls = this.classes.find(c => c.id === id);
    this.classes = this.classes.filter(c => c.id !== id);
    saveToStorage('classes', this.classes);
    
    // Also remove students in this class, and clean up grades/attendance locally
    this.students = this.students.filter(s => s.classId !== id);
    this.grades = this.grades.filter(g => g.classId !== id);
    this.attendance = this.attendance.filter(a => a.classId !== id);
    this.journals = this.journals.filter(j => j.classId !== id);
    this.studentAssignments = this.studentAssignments.filter(asg => asg.classId !== id);
    saveToStorage('students', this.students);
    saveToStorage('grades', this.grades);
    saveToStorage('attendance', this.attendance);
    saveToStorage('journals', this.journals);
    saveToStorage('student_assignments', this.studentAssignments);
    this.addLog('master', `Menghapus kelas: ${cls ? cls.name : id} dan seluruh data siswanya.`);
    this.notifySync();

    // Sync to Supabase
    this.pushToSupabase('classes', 'delete', id);
  }

  // --- Students ---
  getStudents() {
    return this.students;
  }
  addStudent(data: Omit<Student, 'id'>) {
    const newStudent = { id: `std-${generateId()}`, ...data };
    this.students.push(newStudent);
    saveToStorage('students', this.students);
    this.addLog('master', `Menambahkan siswa baru: ${data.fullName} (NIS: ${data.nis})`);

    // Sync to Supabase
    this.pushToSupabase('students', 'upsert', mapStudentToDb(newStudent));
    return newStudent;
  }
  addStudentsBulk(studentsData: Omit<Student, 'id'>[]) {
    const newStudents = studentsData.map(data => ({
      id: `std-${generateId()}`,
      ...data
    }));
    this.students = [...this.students, ...newStudents];
    saveToStorage('students', this.students);
    this.addLog('master', `Mengimpor ${newStudents.length} siswa baru secara massal.`);

    // Sync to Supabase in a single bulk request!
    if (this.supabaseClient) {
      const payload = newStudents.map(mapStudentToDb);
      this.pushToSupabase('students', 'upsert', payload);
    } else {
      this.notifySync();
    }
    return newStudents;
  }
  upsertStudentsBulk(studentsData: (Omit<Student, 'id'> & { id?: string })[]) {
    const newOrUpdatedList = studentsData.map(data => {
      const existing = this.students.find(s => 
        (data.id && s.id === data.id) || 
        (data.nis && s.nis === data.nis) ||
        (data.email && s.email?.toLowerCase().trim() === data.email.toLowerCase().trim())
      );
      
      if (existing) {
        return {
          ...existing,
          ...data,
          id: existing.id,
          isVerified: true
        } as Student;
      } else {
        return {
          id: data.id || `std-${generateId()}`,
          ...data,
          isVerified: true
        } as Student;
      }
    });

    const updatedIds = new Set(newOrUpdatedList.map(s => s.id));
    this.students = [
      ...this.students.filter(s => !updatedIds.has(s.id)),
      ...newOrUpdatedList
    ];

    saveToStorage('students', this.students);
    this.addLog('master', `Mengimpor/Memperbarui ${newOrUpdatedList.length} siswa secara massal.`);

    // Sync to Supabase
    if (this.supabaseClient) {
      const payload = newOrUpdatedList.map(mapStudentToDb);
      this.pushToSupabase('students', 'upsert', payload);
    } else {
      this.notifySync();
    }
    return newOrUpdatedList;
  }
  updateStudent(id: string, data: Partial<Student>) {
    const oldStudent = this.students.find(s => s.id === id);
    const oldNIS = oldStudent?.nis;
    this.students = this.students.map(s => s.id === id ? { ...s, ...data } as Student : s);
    saveToStorage('students', this.students);
    
    // Automatically sync photoUrl to matching perwalian account
    if (data.photoUrl) {
      const targetNis = data.nis || oldNIS;
      if (targetNis) {
        let perwalianUpdated = false;
        this.perwalianAccounts = this.perwalianAccounts.map(p => {
          if (p.studentNis === targetNis || p.id === `wal-${targetNis}`) {
            perwalianUpdated = true;
            return { ...p, photoUrl: data.photoUrl };
          }
          return p;
        });
        if (perwalianUpdated) {
          saveToStorage('perwalian_accounts', this.perwalianAccounts);
        }
      }
    }

    // If NIS changed, sync grades and attendance records locally
    if (data.nis && oldNIS && data.nis !== oldNIS) {
      this.grades = this.grades.map(g => g.studentNis === oldNIS ? { ...g, studentNis: data.nis! } : g);
      this.attendance = this.attendance.map(a => a.studentNis === oldNIS ? { ...a, studentNis: data.nis! } : a);
      saveToStorage('grades', this.grades);
      saveToStorage('attendance', this.attendance);
    }
    
    const updated = this.students.find(s => s.id === id);
    this.addLog('master', `Memperbarui data siswa: ${data.fullName || id}`);

    // Sync to Supabase
    if (updated) {
      this.pushToSupabase('students', 'upsert', mapStudentToDb(updated));
    }
    this.notifySync();
    return updated;
  }
  deleteStudent(id: string) {
    const std = this.students.find(s => s.id === id);
    this.students = this.students.filter(s => s.id !== id);
    saveToStorage('students', this.students);
    if (std) {
      // Clean up records for this student locally
      this.grades = this.grades.filter(g => g.studentNis !== std.nis);
      this.attendance = this.attendance.filter(a => a.studentNis !== std.nis);
      saveToStorage('grades', this.grades);
      saveToStorage('attendance', this.attendance);
      this.addLog('master', `Menghapus data siswa: ${std.fullName}`);

      // Sync to Supabase
      this.pushToSupabase('students', 'delete', id);
    }
  }

  // --- Grades ---
  getGrades() {
    return this.grades;
  }
  saveGrade(data: Omit<Grade, 'id' | 'finalScore' | 'predicate'> & { id?: string }) {
    // Calculate finalScore & predicate
    const finalScore = parseFloat((
      data.assignmentScore * 0.2 + 
      data.dailyScore * 0.3 + 
      data.ptsScore * 0.2 + 
      data.pasScore * 0.3
    ).toFixed(1));

    let predicate: 'A' | 'B' | 'C' | 'D' | 'E' = 'E';
    if (finalScore >= 85) predicate = 'A';
    else if (finalScore >= 75) predicate = 'B';
    else if (finalScore >= 60) predicate = 'C';
    else if (finalScore >= 45) predicate = 'D';

    let gradeRecord: Grade;

    if (data.id) {
      this.grades = this.grades.map(g => g.id === data.id ? { ...g, ...data, finalScore, predicate } as Grade : g);
      gradeRecord = this.grades.find(g => g.id === data.id)!;
    } else {
      // Check if record already exists for this student + subject + class
      const existingIdx = this.grades.findIndex(g => 
        g.studentNis === data.studentNis && 
        g.subjectId === data.subjectId && 
        g.classId === data.classId
      );
      if (existingIdx > -1) {
        this.grades[existingIdx] = { 
          ...this.grades[existingIdx], 
          ...data, 
          finalScore, 
          predicate 
        };
        gradeRecord = this.grades[existingIdx];
      } else {
        const newGrade: Grade = {
          id: `grd-${generateId()}`,
          ...data,
          finalScore,
          predicate
        };
        this.grades.push(newGrade);
        gradeRecord = newGrade;
      }
    }
    saveToStorage('grades', this.grades);
    const studentName = this.students.find(s => s.nis === data.studentNis)?.fullName || data.studentNis;
    this.addLog('academic', `Input/Update nilai untuk ${studentName}`);

    // Sync to Supabase
    if (gradeRecord) {
      this.pushToSupabase('grades', 'upsert', mapGradeToDb(gradeRecord));
    }
    return this.grades;
  }

  // --- Attendance ---
  getAttendance() {
    return this.attendance;
  }
  saveAttendanceBulk(date: string, subjectId: string, classId: string, records: { studentNis: string, status: Attendance['status'] }[]) {
    const savedRecords: Attendance[] = [];

    records.forEach(rec => {
      const idx = this.attendance.findIndex(a => 
        a.date === date && 
        a.subjectId === subjectId && 
        a.classId === classId && 
        a.studentNis === rec.studentNis
      );

      if (idx > -1) {
        this.attendance[idx].status = rec.status;
        savedRecords.push(this.attendance[idx]);
      } else {
        const newAtt: Attendance = {
          id: `att-${generateId()}`,
          date,
          subjectId,
          classId,
          studentNis: rec.studentNis,
          status: rec.status
        };
        this.attendance.push(newAtt);
        savedRecords.push(newAtt);
      }
    });

    saveToStorage('attendance', this.attendance);
    const className = this.classes.find(c => c.id === classId)?.name || '';
    const subjectName = this.subjects.find(s => s.id === subjectId)?.name || '';
    this.addLog('academic', `Merekam absensi ${className} - ${subjectName} tanggal ${date}`);

    // Sync to Supabase individually or via upsert array
    if (savedRecords.length > 0 && this.supabaseClient) {
      const payload = savedRecords.map(mapAttendanceToDb);
      this.pushToSupabase('attendance', 'upsert', payload);
    }

    return this.attendance;
  }

  // --- Journals ---
  getJournals() {
    return this.journals;
  }
  addJournal(data: Omit<TeachingJournal, 'id'>) {
    const validSubjectIds = new Set(this.subjects.map(s => s.id));
    const validClassIds = new Set(this.classes.map(c => c.id));
    const fallbackSubId = this.subjects[0]?.id || 'sub-1';
    const fallbackClsId = this.classes[0]?.id || 'cls-1';

    const sanitizedData = {
      ...data,
      subjectId: validSubjectIds.has(data.subjectId) ? data.subjectId : fallbackSubId,
      classId: validClassIds.has(data.classId) ? data.classId : fallbackClsId,
    };

    const newJournal = { id: `jnl-${generateId()}`, ...sanitizedData };
    this.journals.push(newJournal);
    saveToStorage('journals', this.journals);
    const className = this.classes.find(c => c.id === sanitizedData.classId)?.name || '';
    this.addLog('academic', `Menambahkan jurnal mengajar di Kelas ${className} topik ${sanitizedData.topic}`);
    this.notifySync();

    // Ensure subjects table is updated on Supabase first to prevent foreign key errors
    if (this.subjects && this.subjects.length > 0) {
      this.pushToSupabase('subjects', 'upsert', this.subjects);
    }
    // Sync to Supabase
    this.pushToSupabase('journals', 'upsert', mapJournalToDb(newJournal));
    return newJournal;
  }
  updateJournal(id: string, data: Partial<TeachingJournal>) {
    this.journals = this.journals.map(j => j.id === id ? { ...j, ...data } as TeachingJournal : j);
    saveToStorage('journals', this.journals);
    this.addLog('academic', `Memperbarui jurnal mengajar ID: ${id}`);
    this.notifySync();

    // Sync to Supabase
    const updated = this.journals.find(j => j.id === id);
    if (updated) {
      if (this.subjects && this.subjects.length > 0) {
        this.pushToSupabase('subjects', 'upsert', this.subjects);
      }
      this.pushToSupabase('journals', 'upsert', mapJournalToDb(updated));
    }
    return updated;
  }
  deleteJournal(id: string) {
    const jnl = this.journals.find(j => j.id === id);
    this.journals = this.journals.filter(j => j.id !== id);
    saveToStorage('journals', this.journals);
    this.addLog('academic', `Menghapus jurnal mengajar tanggal ${jnl ? jnl.date : id}`);
    this.notifySync();

    // Sync to Supabase
    this.pushToSupabase('journals', 'delete', id);
  }

  // --- Teaching Resources (Perangkat Ajar) ---
  getTeachingResources() {
    return this.teachingResources;
  }
  addTeachingResource(data: Omit<TeachingResource, 'id' | 'uploadedAt'>) {
    const now = new Date();
    const formattedDate = now.toISOString().replace('T', ' ').substring(0, 16);
    const newResource: TeachingResource = {
      id: `res-${generateId()}`,
      uploadedAt: formattedDate,
      ...data
    };
    this.teachingResources.unshift(newResource);
    saveToStorage('teaching_resources', this.teachingResources);
    this.addLog('academic', `Mengunggah perangkat ajar: ${data.title}`);

    // Sync to Supabase
    this.pushToSupabase('teaching_resources', 'upsert', mapResourceToDb(newResource));
    return newResource;
  }
  deleteTeachingResource(id: string) {
    const res = this.teachingResources.find(r => r.id === id);
    this.teachingResources = this.teachingResources.filter(r => r.id !== id);
    saveToStorage('teaching_resources', this.teachingResources);
    if (res) {
      this.addLog('academic', `Menghapus perangkat ajar: ${res.title}`);
    }

    // Sync to Supabase
    this.pushToSupabase('teaching_resources', 'delete', id);
  }

  // --- Student Assignments (Tugas Siswa) ---
  getStudentAssignments() {
    return this.studentAssignments;
  }
  addStudentAssignment(data: Omit<StudentAssignment, 'id' | 'createdAt' | 'submissions'>) {
    const now = new Date();
    const formattedDate = now.toISOString().replace('T', ' ').substring(0, 16);
    
    // Initialize empty submissions for all students in the targeted class
    const classStudents = this.students.filter(s => s.classId === data.classId);
    const submissions: AssignmentSubmission[] = classStudents.map(student => ({
      id: `subm-${generateId()}`,
      studentNis: student.nis,
      studentName: student.fullName,
      status: 'Belum Selesai'
    }));

    const newAssignment: StudentAssignment = {
      id: `asg-${generateId()}`,
      createdAt: formattedDate,
      submissions,
      ...data
    };
    this.studentAssignments.unshift(newAssignment);
    saveToStorage('student_assignments', this.studentAssignments);
    this.addLog('academic', `Membuat tugas siswa baru: ${data.title}`);
    this.notifySync(); // Immediate local and multi-view UI reactivity

    // Sync to Supabase
    this.pushToSupabase('student_assignments', 'upsert', mapAssignmentToDb(newAssignment));
    return newAssignment;
  }
  updateStudentAssignmentSubmissions(assignmentId: string, submissions: AssignmentSubmission[]) {
    this.studentAssignments = this.studentAssignments.map(asg => {
      if (asg.id === assignmentId) {
        return { ...asg, submissions };
      }
      return asg;
    });
    saveToStorage('student_assignments', this.studentAssignments);
    this.notifySync(); // Immediate local UI reactivity
    
    const updated = this.studentAssignments.find(asg => asg.id === assignmentId);
    if (updated) {
      this.pushToSupabase('student_assignments', 'upsert', mapAssignmentToDb(updated));
    }
    return updated;
  }
  deleteStudentAssignment(id: string) {
    const asg = this.studentAssignments.find(a => a.id === id);
    this.studentAssignments = this.studentAssignments.filter(a => a.id !== id);
    saveToStorage('student_assignments', this.studentAssignments);
    if (asg) {
      this.addLog('academic', `Menghapus tugas siswa: ${asg.title}`);
    }
    this.notifySync(); // Immediate local UI reactivity

    // Sync to Supabase
    this.pushToSupabase('student_assignments', 'delete', id);
  }
  async deleteAllStudentAssignments() {
    const ids = this.studentAssignments.map(a => a.id);
    this.studentAssignments = [];
    saveToStorage('student_assignments', []);
    this.addLog('academic', `Menghapus seluruh tugas siswa.`);
    this.notifySync();

    if (this.supabaseClient) {
      try {
        await this.supabaseClient.from('student_assignments').delete().neq('id', '___empty_id_placeholder___');
      } catch (err) {
        console.error('Error blanket deleting student_assignments from Supabase:', err);
      }
    } else {
      ids.forEach(id => {
        this.pushToSupabase('student_assignments', 'delete', id);
      });
    }
  }

  // --- Logs ---
  getLogs() {
    return this.logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
  addLog(category: ActivityLog['category'], message: string) {
    const newLog: ActivityLog = {
      id: `log-${generateId()}`,
      timestamp: new Date().toISOString(),
      category,
      message
    };
    this.logs.unshift(newLog);
    if (this.logs.length > 50) {
      this.logs.pop();
    }
    saveToStorage('logs', this.logs);

    // Sync to Supabase (ignore response to keep log actions extremely fast)
    if (this.supabaseClient) {
      this.pushToSupabase('activity_logs', 'upsert', mapLogToDb(newLog));
    }
    return newLog;
  }

  // --- Parent-Teacher Feedback Forum ---
  getChats() {
    return this.chats.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  sendChatMessage(
    senderId: string,
    senderName: string,
    senderRole: 'teacher' | 'parent',
    message: string,
    studentNis?: string,
    studentName?: string
  ) {
    const newMessage: ParentFeedbackChat = {
      id: `chat-${generateId()}`,
      senderId,
      senderName,
      senderRole,
      studentNis,
      studentName,
      message,
      timestamp: new Date().toISOString()
    };
    this.chats.push(newMessage);
    saveToStorage('parent_chats', this.chats);
    
    // Sync to Supabase
    this.pushToSupabase('parent_feedback_chats', 'upsert', mapChatToDb(newMessage));

    // Dispatch custom event for real-time reactive rendering
    window.dispatchEvent(new CustomEvent('guruku_chat_updated', { detail: newMessage }));
    return newMessage;
  }

  // --- Kepsek Accounts ---
  getKepsekAccounts() {
    return this.kepsekAccounts;
  }
  getPrimaryKepsek(): KepsekAccount {
    if (this.kepsekAccounts && this.kepsekAccounts.length > 0) {
      return this.kepsekAccounts[0];
    }
    return {
      id: "kep-1",
      name: "Haris Saleh, M.Pd",
      nip: "196712031991031002",
      email: "harissaleh@sekolah.sch.id",
      password: "password123",
      phone: "081234567001"
    };
  }
  addKepsekAccount(data: Omit<KepsekAccount, 'id'>) {
    const newAcc = { id: `kep-${generateId()}`, ...data };
    this.kepsekAccounts.push(newAcc);
    saveToStorage('kepsek_accounts', this.kepsekAccounts);
    this.addLog('profile', `Menambahkan akun Kepala Sekolah: ${data.name}`);
    this.pushAccountsToServer();
    return newAcc;
  }
  updateKepsekAccount(id: string, data: Partial<KepsekAccount>) {
    this.kepsekAccounts = this.kepsekAccounts.map(a => a.id === id ? { ...a, ...data } as KepsekAccount : a);
    saveToStorage('kepsek_accounts', this.kepsekAccounts);
    this.addLog('profile', `Memperbarui akun Kepala Sekolah ID: ${id}`);
    this.pushAccountsToServer();
    return this.kepsekAccounts.find(a => a.id === id);
  }
  deleteKepsekAccount(id: string) {
    const acc = this.kepsekAccounts.find(a => a.id === id);
    this.kepsekAccounts = this.kepsekAccounts.filter(a => a.id !== id);
    saveToStorage('kepsek_accounts', this.kepsekAccounts);
    if (acc) {
      this.addLog('profile', `Menghapus akun Kepala Sekolah: ${acc.name}`);
    }
    this.pushAccountsToServer();
  }

  // --- Guru Accounts ---
  getGuruAccounts() {
    return this.guruAccounts;
  }
  addGuruAccount(data: Omit<GuruAccount, 'id'>) {
    const newAcc = { id: `gur-${generateId()}`, ...data };
    this.guruAccounts.push(newAcc);
    saveToStorage('guru_accounts', this.guruAccounts);
    this.addLog('profile', `Menambahkan akun Guru: ${data.name}`);
    this.pushAccountsToServer();
    return newAcc;
  }
  updateGuruAccount(id: string, data: Partial<GuruAccount>) {
    this.guruAccounts = this.guruAccounts.map(a => a.id === id ? { ...a, ...data } as GuruAccount : a);
    saveToStorage('guru_accounts', this.guruAccounts);
    this.addLog('profile', `Memperbarui akun Guru ID: ${id}`);
    this.pushAccountsToServer();
    return this.guruAccounts.find(a => a.id === id);
  }
  deleteGuruAccount(id: string) {
    const acc = this.guruAccounts.find(a => a.id === id);
    this.guruAccounts = this.guruAccounts.filter(a => a.id !== id);
    saveToStorage('guru_accounts', this.guruAccounts);
    if (acc) {
      this.addLog('profile', `Menghapus akun Guru: ${acc.name}`);
    }
    this.pushAccountsToServer();
  }

  // --- Perwalian Accounts ---
  getPerwalianAccounts() {
    this.ensureClassPerwalianAccounts();
    return this.perwalianAccounts;
  }
  addPerwalianAccount(data: Omit<PerwalianAccount, 'id'>) {
    const newAcc = { id: `wal-${generateId()}`, ...data };
    this.perwalianAccounts.push(newAcc);
    saveToStorage('perwalian_accounts', this.perwalianAccounts);
    this.addLog('profile', `Menambahkan akun Wali Murid: ${data.parentName}`);
    this.pushAccountsToServer();
    return newAcc;
  }
  updatePerwalianAccount(id: string, data: Partial<PerwalianAccount>) {
    const oldAcc = this.perwalianAccounts.find(a => a.id === id);
    this.perwalianAccounts = this.perwalianAccounts.map(a => a.id === id ? { ...a, ...data } as PerwalianAccount : a);
    saveToStorage('perwalian_accounts', this.perwalianAccounts);

    if (data.photoUrl) {
      const targetNis = data.studentNis || oldAcc?.studentNis;
      if (targetNis) {
        let studentUpdated = false;
        this.students = this.students.map(s => {
          if (s.nis === targetNis) {
            studentUpdated = true;
            return { ...s, photoUrl: data.photoUrl };
          }
          return s;
        });
        if (studentUpdated) {
          saveToStorage('students', this.students);
          const updatedStudent = this.students.find(s => s.nis === targetNis);
          if (updatedStudent) {
            this.pushToSupabase('students', 'upsert', mapStudentToDb(updatedStudent));
          }
        }
      }
    }

    this.addLog('profile', `Memperbarui akun Wali Murid ID: ${id}`);
    this.pushAccountsToServer();
    this.notifySync();
    return this.perwalianAccounts.find(a => a.id === id);
  }
  deletePerwalianAccount(id: string) {
    const acc = this.perwalianAccounts.find(a => a.id === id);
    this.perwalianAccounts = this.perwalianAccounts.filter(a => a.id !== id);
    saveToStorage('perwalian_accounts', this.perwalianAccounts);
    if (acc) {
      this.addLog('profile', `Menghapus akun Wali Murid: ${acc.parentName}`);
    }
    this.pushAccountsToServer();
  }

  // --- Admin Accounts ---
  getAdminAccounts() {
    return this.adminAccounts;
  }
  addAdminAccount(data: Omit<AdminAccount, 'id'>) {
    const newAcc = { id: `adm-${generateId()}`, ...data };
    this.adminAccounts.push(newAcc);
    saveToStorage('admin_accounts', this.adminAccounts);
    this.addLog('profile', `Menambahkan akun Admin: ${data.name}`);
    this.pushAccountsToServer();
    return newAcc;
  }
  updateAdminAccount(id: string, data: Partial<AdminAccount>) {
    this.adminAccounts = this.adminAccounts.map(a => a.id === id ? { ...a, ...data } as AdminAccount : a);
    saveToStorage('admin_accounts', this.adminAccounts);
    this.addLog('profile', `Memperbarui akun Admin ID: ${id}`);
    this.pushAccountsToServer();
    return this.adminAccounts.find(a => a.id === id);
  }
  deleteAdminAccount(id: string) {
    const acc = this.adminAccounts.find(a => a.id === id);
    this.adminAccounts = this.adminAccounts.filter(a => a.id !== id);
    saveToStorage('admin_accounts', this.adminAccounts);
    if (acc) {
      this.addLog('profile', `Menghapus akun Admin: ${acc.name}`);
    }
    this.pushAccountsToServer();
  }

  // --- Teacher Access Control Helpers ---
  getCurrentUserEmail(): string {
    return sessionStorage.getItem('guruku_session_email') || '';
  }

  getAllowedSubjectsForTeacher(email: string): Subject[] {
    const emailLower = email.toLowerCase().trim();
    if (emailLower === 'ronalhasan644@gmail.com' || emailLower.includes('ronal')) {
      return this.subjects.filter(s => s.id === 'sub-1' || s.id === 'sub-tl' || s.name.toLowerCase().includes('matematika'));
    }

    const teacher = this.guruAccounts.find(g => g.email.toLowerCase().trim() === emailLower);
    if (teacher && teacher.subjectIds && teacher.subjectIds.length > 0) {
      return this.subjects.filter(s => teacher.subjectIds?.includes(s.id));
    }

    return this.subjects;
  }

  getAllowedClassesForTeacher(email: string): SchoolClass[] {
    const emailLower = email.toLowerCase().trim();
    if (emailLower === 'ronalhasan644@gmail.com' || emailLower.includes('ronal')) {
      return this.classes.filter(c => {
        const name = (c.name || '').trim().toUpperCase();
        return name === 'XI 1' || name === 'XI 2' || name === 'XI 3' || name === 'XI 4' || name === 'XII 2' ||
               c.id === 'cls-1' || c.id === 'cls-2' || c.id === 'cls-3' || c.id === 'cls-4' || c.id === 'cls-xii2';
      });
    }

    const teacher = this.guruAccounts.find(g => g.email.toLowerCase().trim() === emailLower);
    if (teacher && teacher.classIds && teacher.classIds.length > 0) {
      return this.classes.filter(c => teacher.classIds?.includes(c.id));
    }

    return this.classes;
  }

  getSubjectsForClass(classId: string, email?: string): Subject[] {
    const cls = this.classes.find(c => c.id === classId);
    if (!cls) return this.getSubjects();

    const className = (cls.name || '').trim().toUpperCase();

    // XI 1, XI 2, XI 3 -> Matematika Wajib (sub-1)
    if (className === 'XI 1' || className === 'XI 2' || className === 'XI 3' || classId === 'cls-1' || classId === 'cls-2' || classId === 'cls-3') {
      return this.subjects.filter(s => s.id === 'sub-1' || s.name.toLowerCase().includes('wajib'));
    }

    // XI 4, XII 2 -> Matematika Tingkat Lanjut (sub-tl)
    if (className === 'XI 4' || className === 'XII 2' || classId === 'cls-4' || classId === 'cls-xii2') {
      return this.subjects.filter(s => s.id === 'sub-tl' || s.name.toLowerCase().includes('tingkat lanjut') || s.name.toLowerCase().includes('lanjut'));
    }

    return this.getSubjects();
  }

  getClassesForSubject(subjectId: string, email?: string): SchoolClass[] {
    const subject = this.subjects.find(s => s.id === subjectId);
    if (!subject) return this.getClasses();

    const subName = (subject.name || '').toLowerCase();
    const isWajib = subjectId === 'sub-1' || subName.includes('wajib');
    const isLanjut = subjectId === 'sub-tl' || subName.includes('tingkat lanjut') || subName.includes('lanjut');

    if (isWajib) {
      return this.classes.filter(c => {
        const name = (c.name || '').trim().toUpperCase();
        return name === 'XI 1' || name === 'XI 2' || name === 'XI 3' || c.id === 'cls-1' || c.id === 'cls-2' || c.id === 'cls-3';
      });
    }

    if (isLanjut) {
      return this.classes.filter(c => {
        const name = (c.name || '').trim().toUpperCase();
        return name === 'XI 4' || name === 'XII 2' || c.id === 'cls-4' || c.id === 'cls-xii2';
      });
    }

    return this.getClasses();
  }

  getTeachingSubjectIdForClass(classId: string, email?: string): string {
    const cls = this.classes.find(c => c.id === classId);
    if (cls) {
      const className = (cls.name || '').trim().toUpperCase();
      // XI 1, XI 2, XI 3 -> Matematika Wajib (sub-1)
      if (className === 'XI 1' || className === 'XI 2' || className === 'XI 3' || classId === 'cls-1' || classId === 'cls-2' || classId === 'cls-3') {
        const sub1 = this.subjects.find(s => s.id === 'sub-1' || s.name.toLowerCase().includes('wajib'));
        return sub1 ? sub1.id : 'sub-1';
      }
      // XI 4, XII 2 -> Matematika Tingkat Lanjut (sub-tl)
      if (className === 'XI 4' || className === 'XII 2' || classId === 'cls-4' || classId === 'cls-xii2') {
        const subTL = this.subjects.find(s => s.id === 'sub-tl' || s.name.toLowerCase().includes('tingkat lanjut') || s.name.toLowerCase().includes('lanjut'));
        return subTL ? subTL.id : 'sub-tl';
      }
    }

    const allowed = this.getAllowedSubjectsForTeacher(email || this.getCurrentUserEmail());
    return allowed[0]?.id || 'sub-1';
  }

  isCombinationAllowedForTeacher(email: string, subjectId: string, classId: string): boolean {
    const emailLower = email.toLowerCase().trim();
    
    const subject = this.subjects.find(s => s.id === subjectId);
    const cls = this.classes.find(c => c.id === classId);
    if (!subject || !cls) return false;

    const isRonalHasan = emailLower === 'ronalhasan644@gmail.com' || emailLower.includes('ronal');
    if (isRonalHasan) {
      const className = (cls.name || '').trim().toUpperCase();
      const subName = (subject.name || '').trim().toLowerCase();
      const isWajib = subjectId === 'sub-1' || subName.includes('wajib');
      const isLanjut = subjectId === 'sub-tl' || subName.includes('tingkat lanjut') || subName.includes('lanjut');

      if (className === 'XI 1' || className === 'XI 2' || className === 'XI 3' || classId === 'cls-1' || classId === 'cls-2' || classId === 'cls-3') {
        return isWajib;
      }
      if (className === 'XI 4' || className === 'XII 2' || classId === 'cls-4' || classId === 'cls-xii2') {
        return isLanjut;
      }
    }

    const teacher = this.guruAccounts.find(g => g.email.toLowerCase().trim() === emailLower);
    if (teacher) {
      const hasSubjectConfigured = teacher.subjectIds && teacher.subjectIds.length > 0;
      const hasClassConfigured = teacher.classIds && teacher.classIds.length > 0;

      if (hasSubjectConfigured && hasClassConfigured) {
        return !!(teacher.subjectIds?.includes(subjectId) && teacher.classIds?.includes(classId));
      } else if (hasSubjectConfigured) {
        return teacher.subjectIds?.includes(subjectId) || false;
      } else if (hasClassConfigured) {
        return teacher.classIds?.includes(classId) || false;
      }
    }

    return true;
  }

  getAppName(): string {
    return localStorage.getItem('pouhe_app_name') || 'POUHE (Platform Optimalisasi Uji Hasil Evaluasi)';
  }

  setAppName(name: string) {
    localStorage.setItem('pouhe_app_name', name);
    this.addLog('profile', `Mengubah nama aplikasi menjadi: "${name}"`);
    window.dispatchEvent(new CustomEvent('pouhe_config_updated'));
  }

  getAppLogo(): string {
    return localStorage.getItem('pouhe_app_logo') || defaultSchoolLogo;
  }

  setAppLogo(logoBase64: string) {
    localStorage.setItem('pouhe_app_logo', logoBase64);
    this.addLog('profile', "Mengunggah logo aplikasi baru.");
    window.dispatchEvent(new CustomEvent('pouhe_config_updated'));
  }
}

export const dbInstance = new LocalDB();
