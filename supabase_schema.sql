-- ============================================================================
-- @license
-- SPDX-License-Identifier: Apache-2.0
-- SIPEGAS - SUPABASE POSTGRESQL SCHEMA & INITIAL SEED DATA
-- ============================================================================
-- Petunjuk Penggunaan:
-- 1. Buat project baru di Supabase (https://supabase.com).
-- 2. Buka menu 'SQL Editor' pada dashboard Supabase Anda.
-- 3. Tempel (paste) seluruh skrip SQL di bawah ini, lalu klik 'Run'.
-- 4. Masukkan URL dan ANON KEY Supabase Anda ke pengaturan / file .env aplikasi.
-- ============================================================================

-- -----------------------------------------------------
-- 1. TABEL UTAMA & CONSTRAINTS
-- -----------------------------------------------------

-- Tabel Mata Pelajaran (Subjects)
CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabel Kelas (Classes)
CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  level TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabel Siswa (Students)
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  nis TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL,
  birth_place TEXT,
  birth_date TEXT,
  address TEXT,
  parent_phone TEXT,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  email TEXT,
  password TEXT,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabel Komponen & Rekap Nilai Siswa (Grades)
CREATE TABLE IF NOT EXISTS grades (
  id TEXT PRIMARY KEY,
  student_nis TEXT REFERENCES students(nis) ON DELETE CASCADE,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,
  assignment_score NUMERIC NOT NULL DEFAULT 0,
  daily_score NUMERIC NOT NULL DEFAULT 0,
  pts_score NUMERIC NOT NULL DEFAULT 0,
  pas_score NUMERIC NOT NULL DEFAULT 0,
  final_score NUMERIC NOT NULL DEFAULT 0,
  predicate TEXT NOT NULL DEFAULT 'E',
  assignment_file_name TEXT,
  assignment_file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT unique_student_subject_class UNIQUE (student_nis, class_id, subject_id)
);

-- Tabel Absensi & Kehadiran (Attendance)
CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  student_nis TEXT REFERENCES students(nis) ON DELETE CASCADE,
  status TEXT NOT NULL, -- 'Hadir', 'Izin', 'Sakit', 'Alfa'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT unique_date_student_subject_class UNIQUE (date, subject_id, class_id, student_nis)
);

-- Tabel Jurnal Agenda Mengajar Guru (Journals)
CREATE TABLE IF NOT EXISTS journals (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  session_time TEXT NOT NULL,
  topic TEXT NOT NULL,
  method TEXT NOT NULL,
  attending_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  attachment_name TEXT,
  attachment_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabel Profil Lengkap Guru (Teacher Profile)
CREATE TABLE IF NOT EXISTS teacher_profile (
  id TEXT PRIMARY KEY DEFAULT 'single-teacher',
  name TEXT NOT NULL,
  nip TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabel Log Aktivitas (Activity Logs)
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  category TEXT NOT NULL, -- 'master', 'academic', 'profile'
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabel Perangkat Ajar (Teaching Resources)
CREATE TABLE IF NOT EXISTS teaching_resources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  "classId" TEXT,
  "subjectId" TEXT,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "uploadedAt" TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabel Tugas Siswa & Penyerahan (Student Assignments)
CREATE TABLE IF NOT EXISTS student_assignments (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  "classId" TEXT,
  "subjectId" TEXT,
  "dueDate" TEXT NOT NULL,
  "maxScore" INTEGER NOT NULL DEFAULT 100,
  "fileName" TEXT,
  "fileUrl" TEXT,
  "createdAt" TEXT NOT NULL,
  submissions JSONB DEFAULT '[]'::jsonb,
  created_at_db TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- -----------------------------------------------------
-- 2. KONFIGURASI ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------
-- Catatan: Untuk kemudahan prototyping awal, kebijakan di bawah memberikan
-- akses baca & tulis penuh (SELECT, INSERT, UPDATE, DELETE) bagi pengguna 'anon'.

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE teaching_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_assignments ENABLE ROW LEVEL SECURITY;

-- Kebijakan Akses Publik (Anon)
CREATE POLICY "Akses Publik untuk subjects" ON subjects FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk classes" ON classes FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk students" ON students FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk grades" ON grades FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk attendance" ON attendance FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk journals" ON journals FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk teacher_profile" ON teacher_profile FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk activity_logs" ON activity_logs FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk teaching_resources" ON teaching_resources FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Akses Publik untuk student_assignments" ON student_assignments FOR ALL TO anon USING (true) WITH CHECK (true);

-- -----------------------------------------------------
-- 3. POPULASI DATA AWAL (SEED DATA)
-- -----------------------------------------------------

-- Profil Guru
INSERT INTO teacher_profile (id, name, nip, email, phone, photo_url)
VALUES (
  'single-teacher', 
  'Budi Santoso, S.Pd.', 
  '198804152015031002', 
  'budi.santoso@sipegas.id', 
  '081234567890', 
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
) ON CONFLICT (id) DO NOTHING;

-- Mata Pelajaran (Subjects)
INSERT INTO subjects (id, code, name) VALUES
('sub-1', 'MAT-10', 'Matematika Wajib'),
('sub-2', 'MAT-11', 'Matematika Peminatan'),
('sub-3', 'FIS-10', 'Fisika Dasar'),
('sub-4', 'FIS-11', 'Fisika Mekanika')
ON CONFLICT (id) DO NOTHING;

-- Kelas (Classes)
INSERT INTO classes (id, name, level, academic_year) VALUES
('cls-1', 'XI 1', 'XI', '2025/2026'),
('cls-2', 'XI 2', 'XI', '2025/2026'),
('cls-3', 'XI 3', 'XI', '2025/2026'),
('cls-4', 'XI 4', 'XI', '2025/2026'),
('cls-5', 'XI 5', 'XI', '2025/2026')
ON CONFLICT (id) DO NOTHING;

-- Siswa (Students)
INSERT INTO students (id, nis, full_name, gender, birth_place, birth_date, address, parent_phone, class_id) VALUES
('std-1', '10201', 'Aditya Pratama', 'Laki-laki', 'Jakarta', '2010-05-12', 'Jl. Merdeka No. 12, Jakarta', '08123456001', 'cls-1'),
('std-2', '10202', 'Anisa Rahmawati', 'Perempuan', 'Bandung', '2010-09-24', 'Jl. Diponegoro No. 45, Jakarta', '08123456002', 'cls-1'),
('std-3', '10203', 'Bagus Setiawan', 'Laki-laki', 'Surabaya', '2010-02-18', 'Perum Indah Lestari Blok B3, Jakarta', '08123456003', 'cls-1'),
('std-4', '10204', 'Citra Kirana', 'Perempuan', 'Semarang', '2010-11-05', 'Jl. Sudirman Gg. Melati No. 8, Jakarta', '08123456004', 'cls-1'),
('std-5', '10205', 'Dwi Haryanto', 'Laki-laki', 'Yogyakarta', '2010-07-30', 'Jl. Veteran No. 99, Jakarta', '08123456005', 'cls-1'),
('std-6', '11301', 'Farhan Nugraha', 'Laki-laki', 'Bogor', '2009-04-14', 'Jl. Pajajaran No. 20, Jakarta', '08123456006', 'cls-2'),
('std-7', '11302', 'Gita Lestari', 'Perempuan', 'Malang', '2009-08-21', 'Jl. Ahmad Yani No. 11, Jakarta', '08123456007', 'cls-2'),
('std-8', '11303', 'Hendra Wijaya', 'Laki-laki', 'Jakarta', '2009-12-03', 'Jl. Gatot Subroto No. 56, Jakarta', '08123456008', 'cls-2'),
('std-9', '11304', 'Indah Permatasari', 'Perempuan', 'Surakarta', '2009-01-15', 'Jl. Slamet Riyadi No. 4, Jakarta', '08123456009', 'cls-2'),
('std-10', '12401', 'Joko Susilo', 'Laki-laki', 'Solo', '2008-06-25', 'Jl. Kaliurang Km 5, Jakarta', '08123456010', 'cls-3'),
('std-11', '12402', 'Kartika Sari', 'Perempuan', 'Medan', '2008-03-08', 'Jl. Sisingamangaraja No. 88, Jakarta', '08123456011', 'cls-3')
ON CONFLICT (id) DO NOTHING;

-- Nilai (Grades)
INSERT INTO grades (id, student_nis, class_id, subject_id, assignment_score, daily_score, pts_score, pas_score, final_score, predicate) VALUES
('grd-1', '10201', 'cls-1', 'sub-1', 85, 80, 75, 80, 79.5, 'B'),
('grd-2', '10202', 'cls-1', 'sub-1', 90, 88, 85, 92, 89.0, 'A'),
('grd-3', '10203', 'cls-1', 'sub-1', 70, 75, 70, 68, 70.9, 'C'),
('grd-4', '10204', 'cls-1', 'sub-1', 95, 90, 88, 90, 90.6, 'A'),
('grd-5', '10205', 'cls-1', 'sub-1', 75, 78, 80, 72, 76.0, 'B'),
('grd-6', '11301', 'cls-2', 'sub-2', 80, 85, 80, 85, 83.0, 'B'),
('grd-7', '11302', 'cls-2', 'sub-2', 92, 90, 95, 88, 90.8, 'A')
ON CONFLICT (student_nis, class_id, subject_id) DO NOTHING;

-- Presensi Kehadiran (Attendance)
INSERT INTO attendance (id, date, subject_id, class_id, student_nis, status) VALUES
('att-1', '2026-07-06', 'sub-1', 'cls-1', '10201', 'Hadir'),
('att-2', '2026-07-06', 'sub-1', 'cls-1', '10202', 'Hadir'),
('att-3', '2026-07-06', 'sub-1', 'cls-1', '10203', 'Izin'),
('att-4', '2026-07-06', 'sub-1', 'cls-1', '10204', 'Hadir'),
('att-5', '2026-07-06', 'sub-1', 'cls-1', '10205', 'Sakit'),
('att-6', '2026-07-03', 'sub-1', 'cls-1', '10201', 'Hadir'),
('att-7', '2026-07-03', 'sub-1', 'cls-1', '10202', 'Hadir'),
('att-8', '2026-07-03', 'sub-1', 'cls-1', '10203', 'Hadir'),
('att-9', '2026-07-03', 'sub-1', 'cls-1', '10204', 'Hadir'),
('att-10', '2026-07-03', 'sub-1', 'cls-1', '10205', 'Hadir'),
('att-11', '2026-07-02', 'sub-1', 'cls-1', '10201', 'Hadir'),
('att-12', '2026-07-02', 'sub-1', 'cls-1', '10202', 'Hadir'),
('att-13', '2026-07-02', 'sub-1', 'cls-1', '10203', 'Alfa'),
('att-14', '2026-07-02', 'sub-1', 'cls-1', '10204', 'Hadir'),
('att-15', '2026-07-02', 'sub-1', 'cls-1', '10205', 'Hadir'),
('att-16', '2026-07-06', 'sub-2', 'cls-2', '11301', 'Hadir'),
('att-17', '2026-07-06', 'sub-2', 'cls-2', '11302', 'Hadir'),
('att-18', '2026-07-06', 'sub-2', 'cls-2', '11303', 'Hadir'),
('att-19', '2026-07-06', 'sub-2', 'cls-2', '11304', 'Hadir')
ON CONFLICT (date, subject_id, class_id, student_nis) DO NOTHING;

-- Jurnal Mengajar (Journals)
INSERT INTO journals (id, date, subject_id, class_id, session_time, topic, method, attending_count, notes, attachment_name) VALUES
('jnl-1', '2026-07-06', 'sub-1', 'cls-1', '07:30 - 09:00', 'Persamaan dan Pertidaksamaan Nilai Mutlak', 'Diskusi Kelompok & Ceramah', 3, 'Siswa cukup antusias, namun 2 siswa (Bagus izin, Dwi sakit) berhalangan hadir.', 'materi_nilai_mutlak.pdf'),
('jnl-2', '2026-07-06', 'sub-2', 'cls-2', '09:30 - 11:00', 'Rumus Jumlah dan Selisih Sinus Cosinus', 'Problem-Based Learning', 4, 'Siswa dapat memahami rumus dasar dengan baik. Latihan soal diselesaikan tepat waktu.', 'soal_latihan_trigono.pdf'),
('jnl-3', '2026-07-03', 'sub-1', 'cls-1', '07:30 - 09:00', 'Konsep Dasar Nilai Mutlak Linear Satu Variabel', 'Direct Learning', 5, 'Semua siswa hadir dan berpartisipasi aktif dalam sesi perkenalan topik.', 'konsep_dasar.docx')
ON CONFLICT (id) DO NOTHING;

-- Logs Aktivitas (Activity Logs)
INSERT INTO activity_logs (id, timestamp, category, message) VALUES
('log-1', '2026-07-06T09:15:00Z', 'academic', 'Mengisi jurnal mengajar Kelas X MIPA 1 (Matematika Wajib)'),
('log-2', '2026-07-06T08:30:00Z', 'academic', 'Melakukan absensi siswa Kelas X MIPA 1'),
('log-3', '2026-07-05T14:20:00Z', 'master', 'Menambahkan Siswa Baru: Kartika Sari (Kelas XII IPS 1)'),
('log-4', '2026-07-05T11:00:00Z', 'profile', 'Memperbarui profil guru (Gelar S.Pd)')
ON CONFLICT (id) DO NOTHING;
