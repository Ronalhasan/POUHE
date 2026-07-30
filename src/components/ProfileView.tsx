/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Save, Lock, Mail, Phone, Shield, CheckCircle, AlertCircle, Database, FileText, X, Copy, Check, Trash2, HelpCircle, Camera } from 'lucide-react';
import { dbInstance } from '../lib/storage';

export default function ProfileView({ userRole = 'teacher', studentNis = null }: { userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent'; studentNis?: string | null }) {
  const isStudent = userRole === 'student';
  const isParent = userRole === 'parent';
  const isKepsek = userRole === 'kepsek';
  const isAdmin = userRole === 'admin';

  const sessionUserId = sessionStorage.getItem('guruku_session_user_id') || '';
  const sessionEmail = sessionStorage.getItem('guruku_session_email') || '';
  const sessionNis = studentNis || sessionStorage.getItem('guruku_session_nis') || '';

  // Get active user object depending on userRole
  const getActiveUser = () => {
    if (userRole === 'student') {
      const students = dbInstance.getStudents();
      const s = students.find(item => 
        item.id === sessionUserId || 
        item.nis === sessionNis || 
        (sessionEmail && item.email && item.email.toLowerCase() === sessionEmail.toLowerCase())
      ) || students.find(item => item.nis === sessionNis) || students[0];
      return { role: 'student' as const, student: s };
    }
    if (userRole === 'parent') {
      const perwalians = dbInstance.getPerwalianAccounts();
      const p = perwalians.find(item => 
        item.id === sessionUserId || 
        item.email.toLowerCase() === sessionEmail.toLowerCase() || 
        item.studentNis === sessionNis
      ) || perwalians[0];
      return { role: 'parent' as const, parent: p };
    }
    if (userRole === 'kepsek') {
      const kepseks = dbInstance.getKepsekAccounts();
      const k = kepseks.find(item => 
        item.id === sessionUserId || 
        item.email.toLowerCase() === sessionEmail.toLowerCase()
      ) || kepseks[0];
      return { role: 'kepsek' as const, kepsek: k };
    }
    if (userRole === 'admin') {
      const admins = dbInstance.getAdminAccounts();
      const a = admins.find(item => 
        item.id === sessionUserId || 
        item.email.toLowerCase() === sessionEmail.toLowerCase()
      );
      return { role: 'admin' as const, admin: a };
    }
    if (userRole === 'teacher') {
      const gurus = dbInstance.getGuruAccounts();
      const g = gurus.find(item => 
        item.id === sessionUserId || 
        item.email.toLowerCase() === sessionEmail.toLowerCase()
      );
      return { role: 'teacher' as const, guru: g };
    }
    return { role: userRole };
  };

  const getInitialValues = () => {
    const active = getActiveUser();
    if (active.role === 'student' && active.student) {
      const s = active.student;
      return {
        name: s.fullName,
        nip: s.nis,
        email: s.email || '',
        phone: s.parentPhone || '',
        photoUrl: s.photoUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200",
        gender: (s.gender as 'Laki-laki' | 'Perempuan') || 'Laki-laki',
        birthPlace: s.birthPlace || '',
        birthDate: s.birthDate || '',
        address: s.address || '',
        studentName: ''
      };
    }
    if (active.role === 'parent' && active.parent) {
      const p = active.parent;
      const linkedStudent = dbInstance.getStudents().find(s => s.nis === p.studentNis);
      return {
        name: p.parentName,
        nip: p.studentNis,
        email: p.email || '',
        phone: p.phone || '',
        photoUrl: p.photoUrl || linkedStudent?.photoUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200",
        gender: (p.gender || linkedStudent?.gender || 'Laki-laki') as 'Laki-laki' | 'Perempuan',
        birthPlace: p.birthPlace || linkedStudent?.birthPlace || '',
        birthDate: p.birthDate || linkedStudent?.birthDate || '',
        address: p.address || linkedStudent?.address || '',
        studentName: p.studentName || linkedStudent?.fullName || ''
      };
    }
    if (active.role === 'kepsek' && active.kepsek) {
      const k = active.kepsek;
      return {
        name: k.name,
        nip: k.nip,
        email: k.email || '',
        phone: k.phone || '',
        photoUrl: k.photoUrl || "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200",
        gender: 'Laki-laki' as const,
        birthPlace: '',
        birthDate: '',
        address: '',
        studentName: ''
      };
    }
    if (active.role === 'admin' && active.admin) {
      const a = active.admin;
      return {
        name: a.name,
        nip: dbInstance.getProfile().nip,
        email: a.email || '',
        phone: dbInstance.getProfile().phone || '',
        photoUrl: a.photoUrl || dbInstance.getProfile().photoUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200",
        gender: 'Laki-laki' as const,
        birthPlace: '',
        birthDate: '',
        address: '',
        studentName: ''
      };
    }
    if (active.role === 'teacher' && active.guru) {
      const g = active.guru;
      return {
        name: g.name,
        nip: g.nip,
        email: g.email || '',
        phone: g.phone || '',
        photoUrl: g.photoUrl || dbInstance.getProfile().photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
        gender: 'Laki-laki' as const,
        birthPlace: '',
        birthDate: '',
        address: '',
        studentName: ''
      };
    }
    const prof = dbInstance.getProfile();
    return {
      name: prof.name,
      nip: prof.nip,
      email: prof.email,
      phone: prof.phone,
      photoUrl: prof.photoUrl,
      gender: 'Laki-laki' as const,
      birthPlace: '',
      birthDate: '',
      address: '',
      studentName: ''
    };
  };

  const [profile, setProfile] = useState(() => dbInstance.getProfile());
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Supabase states
  const [supabaseInfo, setSupabaseInfo] = React.useState(() => dbInstance.getSyncInfo());
  const [supabaseUrl, setSupabaseUrl] = React.useState(() => localStorage.getItem('guruku_supabase_url') || '');
  const [supabaseKey, setSupabaseKey] = React.useState(() => localStorage.getItem('guruku_supabase_anon_key') || '');
  const [copied, setCopied] = React.useState(false);
  const [isSyncing, setIsSyncing] = React.useState(false);

  // Custom alert and confirmation states
  const [alertMsg, setAlertMsg] = useState('');
  const [showDisconnectModal, setShowDisconnectModal] = useState(false);

  // Form states - Info
  const initial = getInitialValues();
  const [name, setName] = useState(initial.name);
  const [nip, setNip] = useState(initial.nip);
  const [email, setEmail] = useState(initial.email);
  const [phone, setPhone] = useState(initial.phone);
  const [photoUrl, setPhotoUrl] = useState(initial.photoUrl);
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>(initial.gender);
  const [birthPlace, setBirthPlace] = useState(initial.birthPlace);
  const [birthDate, setBirthDate] = useState(initial.birthDate);
  const [address, setAddress] = useState(initial.address);
  const [studentName, setStudentName] = useState(initial.studentName);

  // Form states - Security
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Alerts
  const [infoSuccess, setInfoSuccess] = useState('');
  const [securitySuccess, setSecuritySuccess] = useState('');
  const [securityError, setSecurityError] = useState('');

  // Sync state with Supabase dynamically when updated
  React.useEffect(() => {
    const syncFormFromDB = () => {
      const latest = getInitialValues();
      setName(latest.name);
      setNip(latest.nip);
      setEmail(latest.email);
      setPhone(latest.phone);
      setPhotoUrl(latest.photoUrl);
      setGender(latest.gender);
      setBirthPlace(latest.birthPlace);
      setBirthDate(latest.birthDate);
      setAddress(latest.address);
      setStudentName(latest.studentName);
    };

    // Load initial values on mount or user switch
    syncFormFromDB();
    setSupabaseInfo(dbInstance.getSyncInfo());

    // On background database sync, ONLY update Supabase sync status info — do NOT overwrite form inputs!
    const handleDbSync = () => {
      setSupabaseInfo(dbInstance.getSyncInfo());
    };

    // On explicit profile save/update, re-sync form state from DB
    const handleProfileUpdated = () => {
      setSupabaseInfo(dbInstance.getSyncInfo());
      syncFormFromDB();
    };

    window.addEventListener('guruku_db_synced', handleDbSync);
    window.addEventListener('guruku_profile_updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('guruku_db_synced', handleDbSync);
      window.removeEventListener('guruku_profile_updated', handleProfileUpdated);
    };
  }, [userRole, studentNis, sessionUserId, sessionEmail]);

  const handleConnectSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseUrl.trim() || !supabaseKey.trim()) {
      setAlertMsg('Mohon isi URL dan Anon Key Supabase Anda!');
      return;
    }
    setIsSyncing(true);
    dbInstance.configureSupabase(supabaseUrl.trim(), supabaseKey.trim());
    setIsSyncing(false);
  };

  const handleDisconnectSupabase = () => {
    setShowDisconnectModal(true);
  };

  const confirmDisconnectSupabase = () => {
    dbInstance.disconnectSupabase();
    setSupabaseUrl('');
    setSupabaseKey('');
    setShowDisconnectModal(false);
  };

  const handleCopySchema = () => {
    const sqlText = `-- Hubungkan ke Supabase dengan menjalankan SQL ini di SQL Editor Anda:

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  level TEXT NOT NULL,
  academic_year TEXT NOT NULL
);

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
  photo_url TEXT
);

CREATE TABLE IF NOT EXISTS grades (
  id TEXT PRIMARY KEY,
  student_nis TEXT REFERENCES students(nis) ON DELETE CASCADE,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,
  assignment_score NUMERIC DEFAULT 0,
  daily_score NUMERIC DEFAULT 0,
  pts_score NUMERIC DEFAULT 0,
  pas_score NUMERIC DEFAULT 0,
  final_score NUMERIC DEFAULT 0,
  predicate TEXT DEFAULT 'E',
  CONSTRAINT unique_student_subject_class UNIQUE (student_nis, class_id, subject_id)
);

CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  student_nis TEXT REFERENCES students(nis) ON DELETE CASCADE,
  status TEXT NOT NULL,
  CONSTRAINT unique_date_student_subject_class UNIQUE (date, subject_id, class_id, student_nis)
);

CREATE TABLE IF NOT EXISTS journals (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  session_time TEXT NOT NULL,
  topic TEXT NOT NULL,
  method TEXT NOT NULL,
  attending_count INTEGER DEFAULT 0,
  notes TEXT,
  attachment_name TEXT,
  attachment_url TEXT
);

CREATE TABLE IF NOT EXISTS teacher_profile (
  id TEXT PRIMARY KEY DEFAULT 'single-teacher',
  name TEXT NOT NULL,
  nip TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  photo_url TEXT
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS parent_feedback_chats (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  student_nis TEXT,
  student_name TEXT,
  message TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  created_at_db TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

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

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_feedback_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE teaching_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Akses Publik untuk subjects" ON subjects;
CREATE POLICY "Akses Publik untuk subjects" ON subjects FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk classes" ON classes;
CREATE POLICY "Akses Publik untuk classes" ON classes FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk students" ON students;
CREATE POLICY "Akses Publik untuk students" ON students FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk grades" ON grades;
CREATE POLICY "Akses Publik untuk grades" ON grades FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk attendance" ON attendance;
CREATE POLICY "Akses Publik untuk attendance" ON attendance FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk journals" ON journals;
CREATE POLICY "Akses Publik untuk journals" ON journals FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk teacher_profile" ON teacher_profile;
CREATE POLICY "Akses Publik untuk teacher_profile" ON teacher_profile FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk activity_logs" ON activity_logs;
CREATE POLICY "Akses Publik untuk activity_logs" ON activity_logs FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk parent_feedback_chats" ON parent_feedback_chats;
CREATE POLICY "Akses Publik untuk parent_feedback_chats" ON parent_feedback_chats FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk teaching_resources" ON teaching_resources;
CREATE POLICY "Akses Publik untuk teaching_resources" ON teaching_resources FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk student_assignments" ON student_assignments;
CREATE POLICY "Akses Publik untuk student_assignments" ON student_assignments FOR ALL TO anon USING (true) WITH CHECK (true);`;

    navigator.clipboard.writeText(sqlText);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    setInfoSuccess('');

    if (!name.trim() || !nip.trim()) {
      alert('Kolom Nama dan NIS/NIP wajib diisi!');
      return;
    }

    if (!isStudent && (!email.trim() || !phone.trim())) {
      alert('Seluruh kolom biodata bertanda bintang (*) wajib diisi!');
      return;
    }

    if ((isStudent || isParent) && (!birthPlace.trim() || !birthDate.trim() || !address.trim())) {
      alert('Seluruh biodata pribadi (Tempat Lahir, Tanggal Lahir, dan Alamat) wajib diisi lengkap!');
      return;
    }

    const active = getActiveUser();
    if (active.role === 'student' && active.student) {
      const updated = dbInstance.updateStudent(active.student.id, {
        nis: nip.trim(),
        fullName: name.trim(),
        email: email.trim(),
        parentPhone: phone.trim(),
        photoUrl,
        gender,
        birthPlace: birthPlace.trim(),
        birthDate: birthDate.trim(),
        address: address.trim()
      });
      const matchingPerwalian = dbInstance.getPerwalianAccounts().find(p => p.studentNis === active.student?.nis || p.studentNis === nip.trim());
      if (matchingPerwalian) {
        dbInstance.updatePerwalianAccount(matchingPerwalian.id, {
          photoUrl: photoUrl || matchingPerwalian.photoUrl,
          gender,
          birthPlace: birthPlace.trim(),
          birthDate: birthDate.trim(),
          address: address.trim()
        });
      }
      setInfoSuccess('Informasi profil siswa (NIS, Foto, Tanggal Lahir & Alamat) berhasil disimpan!');
      window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
    } else if (active.role === 'parent' && active.parent) {
      const updated = dbInstance.updatePerwalianAccount(active.parent.id, {
        parentName: name.trim(),
        studentNis: nip.trim(),
        email: email.trim(),
        phone: phone.trim(),
        photoUrl,
        gender,
        birthPlace: birthPlace.trim(),
        birthDate: birthDate.trim(),
        address: address.trim()
      });
      const linkedStudent = dbInstance.getStudents().find(s => s.nis === active.parent?.studentNis || s.nis === nip.trim());
      if (linkedStudent) {
        dbInstance.updateStudent(linkedStudent.id, {
          parentPhone: phone.trim(),
          photoUrl: photoUrl || linkedStudent.photoUrl,
          gender,
          birthPlace: birthPlace.trim(),
          birthDate: birthDate.trim(),
          address: address.trim()
        });
      }
      setInfoSuccess('Informasi profil perwalian & biodata berhasil disimpan!');
      window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
    } else if (active.role === 'kepsek' && active.kepsek) {
      const updated = dbInstance.updateKepsekAccount(active.kepsek.id, {
        name: name.trim(),
        nip: nip.trim(),
        email: email.trim(),
        phone: phone.trim(),
        photoUrl
      });
      setInfoSuccess('Informasi profil Kepala Sekolah berhasil disimpan!');
      window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
    } else if (active.role === 'admin' && active.admin) {
      const updated = dbInstance.updateAdminAccount(active.admin.id, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        photoUrl
      });
      dbInstance.updateProfile({ name: name.trim(), nip: profile.nip || 'ADMIN', email: email.trim(), phone: phone.trim(), photoUrl });
      setInfoSuccess('Informasi profil Admin berhasil disimpan!');
      window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
    } else if (active.role === 'teacher' && active.guru) {
      const updated = dbInstance.updateGuruAccount(active.guru.id, {
        name: name.trim(),
        nip: nip.trim(),
        email: email.trim(),
        phone: phone.trim(),
        photoUrl
      });
      dbInstance.updateProfile({ name: name.trim(), nip: nip.trim(), email: email.trim(), phone: phone.trim(), photoUrl });
      setInfoSuccess('Informasi profil Guru berhasil disimpan!');
      window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
    } else {
      const updated = dbInstance.updateProfile({
        name: name.trim(),
        nip: nip.trim(),
        email: email.trim(),
        phone: phone.trim(),
        photoUrl
      });
      setProfile(updated);
      setInfoSuccess('Informasi profil berhasil disimpan!');
      window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
    }
    setTimeout(() => setInfoSuccess(''), 4000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setSecuritySuccess('');
    setSecurityError('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setSecurityError('Seluruh kolom kata sandi wajib diisi!');
      return;
    }

    if (newPassword.length < 6) {
      setSecurityError('Kata sandi baru harus minimal 6 karakter!');
      return;
    }

    if (newPassword !== confirmPassword) {
      setSecurityError('Konfirmasi kata sandi baru tidak cocok!');
      return;
    }

    const active = getActiveUser();
    if (active.role === 'student' && active.student) {
      if (active.student.password && currentPassword !== active.student.password) {
        setSecurityError('Kata sandi saat ini salah!');
        return;
      }
      dbInstance.updateStudent(active.student.id, { password: newPassword });
      dbInstance.addLog('profile', `Siswa ${active.student.fullName} melakukan perubahan kata sandi.`);
      setSecuritySuccess('Kata sandi siswa berhasil diperbarui secara aman!');
    } else if (active.role === 'parent' && active.parent) {
      if (active.parent.password && currentPassword !== active.parent.password) {
        setSecurityError('Kata sandi saat ini salah!');
        return;
      }
      dbInstance.updatePerwalianAccount(active.parent.id, { password: newPassword });
      dbInstance.addLog('profile', `Perwalian ${active.parent.parentName} melakukan perubahan kata sandi.`);
      setSecuritySuccess('Kata sandi akun perwalian berhasil diperbarui!');
    } else if (active.role === 'kepsek' && active.kepsek) {
      if (active.kepsek.password && currentPassword !== active.kepsek.password) {
        setSecurityError('Kata sandi saat ini salah!');
        return;
      }
      dbInstance.updateKepsekAccount(active.kepsek.id, { password: newPassword });
      dbInstance.addLog('profile', `Kepala Sekolah ${active.kepsek.name} melakukan perubahan kata sandi.`);
      setSecuritySuccess('Kata sandi Kepala Sekolah berhasil diperbarui!');
    } else if (active.role === 'admin' && active.admin) {
      if (active.admin.password && currentPassword !== active.admin.password) {
        setSecurityError('Kata sandi saat ini salah!');
        return;
      }
      dbInstance.updateAdminAccount(active.admin.id, { password: newPassword });
      dbInstance.addLog('profile', `Admin ${active.admin.name} melakukan perubahan kata sandi.`);
      setSecuritySuccess('Kata sandi Admin berhasil diperbarui!');
    } else if (active.role === 'teacher' && active.guru) {
      if (active.guru.password && currentPassword !== active.guru.password) {
        setSecurityError('Kata sandi saat ini salah!');
        return;
      }
      dbInstance.updateGuruAccount(active.guru.id, { password: newPassword });
      dbInstance.addLog('profile', `Guru ${active.guru.name} melakukan perubahan kata sandi.`);
      setSecuritySuccess('Kata sandi Guru berhasil diperbarui!');
    } else {
      dbInstance.addLog('profile', "Pengguna melakukan perubahan kata sandi.");
      setSecuritySuccess('Kata sandi berhasil diperbarui secara aman!');
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setSecuritySuccess(''), 4000);
  };

  // Pre-set avatar selections
  const avatarsList = isStudent
    ? [
        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200", // Student Boy
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200", // Student Girl
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200", // Student Boy 2
        "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200", // Student Girl 2
      ]
    : [
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200", // Woman
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200", // Man
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200", // Woman 2
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200", // Man 2
      ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file extension / format
      const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp|jfif|gif|bmp|heic|heif)$/i.test(file.name);
      if (!isImage) {
        setAlertMsg("Format berkas harus berupa foto (JPEG, JPG, PNG, WEBP, GIF, dll)!");
        return;
      }

      // Check max file size 200 KB
      if (file.size > 200 * 1024) {
        setAlertMsg("Ukuran berkas foto melebihi batas maksimal 200 KB! Silakan pilih berkas foto yang berukuran maksimal 200 KB.");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const rawUrl = event.target.result as string;
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxDim = 300;
            let width = img.width;
            let height = img.height;
            if (width > height) {
              if (width > maxDim) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              }
            } else {
              if (height > maxDim) {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
              setPhotoUrl(compressedUrl);

              const active = getActiveUser();
              if (active.role === 'student' && active.student) {
                const updated = dbInstance.updateStudent(active.student.id, {
                  photoUrl: compressedUrl
                });
                const matchingPerwalian = dbInstance.getPerwalianAccounts().find(p => p.studentNis === active.student?.nis);
                if (matchingPerwalian) {
                  dbInstance.updatePerwalianAccount(matchingPerwalian.id, {
                    photoUrl: compressedUrl
                  });
                }
                setInfoSuccess('Foto profil siswa berhasil diunggah, disimpan permanen, dan disinkronkan ke portal guru & perwalian!');
                window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
                setTimeout(() => setInfoSuccess(''), 4000);
              } else if (active.role === 'parent' && active.parent) {
                const updated = dbInstance.updatePerwalianAccount(active.parent.id, {
                  photoUrl: compressedUrl
                });
                const linkedStudent = dbInstance.getStudents().find(s => s.nis === active.parent?.studentNis);
                if (linkedStudent) {
                  dbInstance.updateStudent(linkedStudent.id, {
                    photoUrl: compressedUrl
                  });
                }
                setInfoSuccess('Foto profil perwalian berhasil diunggah, disimpan permanen, dan disinkronkan ke portal guru & perwalian!');
                window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
                setTimeout(() => setInfoSuccess(''), 4000);
              }
            } else {
              setPhotoUrl(rawUrl);
            }
          };
          img.onerror = () => setPhotoUrl(rawUrl);
          img.src = rawUrl;
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
          <User className="w-6 h-6 text-[#696cff]" />
          {isStudent 
            ? 'Profil & Pengaturan Akun Siswa' 
            : isParent 
            ? 'Profil & Pengaturan Akun Perwalian' 
            : isKepsek 
            ? 'Profil & Pengaturan Kepala Sekolah' 
            : isAdmin 
            ? 'Profil & Pengaturan Administrator' 
            : 'Profil & Pengaturan Akun Guru'}
        </h1>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          {isStudent 
            ? 'Ubah informasi biodata siswa, foto profil, serta atur kredensial kata sandi login Anda.' 
            : isParent
            ? 'Ubah informasi perwalian, foto profil, serta atur kredensial kata sandi login Anda.'
            : isKepsek
            ? 'Ubah informasi Kepala Sekolah, foto profil, serta atur kredensial kata sandi login Anda.'
            : isAdmin
            ? 'Ubah informasi profil administrator, foto profil, serta atur kredensial kata sandi login Anda.'
            : 'Ubah informasi biodata guru, foto identitas profil, serta atur kredensial kata sandi login Anda.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile Card & Avatar Selector */}
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs p-6 space-y-6 text-center">
          <div className="space-y-3">
            <img 
              src={photoUrl || (isStudent ? "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200" : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200")} 
              alt="Foto Profil" 
              className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-[#696cff]/20 shadow-md"
              referrerPolicy="no-referrer"
            />
            <div>
              <h3 className="font-extrabold text-gray-800 dark:text-gray-100">{name}</h3>
              <p className="text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">
                {isStudent ? `NIS: ${nip}` : isParent ? `NIS Perwalian: ${nip}` : isKepsek ? `NIP: ${nip}` : isAdmin ? `ID: ${nip || 'ADMIN'}` : `NIP: ${nip}`}
              </p>
            </div>
            <span className="inline-block px-3 py-1 bg-[#696cff]/10 text-[#696cff] text-[10px] font-bold uppercase tracking-wider rounded-full">
              {isStudent ? 'Siswa' : isParent ? 'Perwalian / Wali' : isKepsek ? 'Kepala Sekolah' : isAdmin ? 'Administrator' : 'Pendidik (Guru)'}
            </span>
          </div>

          {/* Quick Pre-set Avatar Selection */}
          <div className="space-y-3 pt-4 border-t border-gray-50 dark:border-gray-800/40">
            <span className="text-[10px] font-bold uppercase text-gray-400 block tracking-wider">Pilih Foto Identitas</span>
            <div className="flex justify-center gap-3">
              {avatarsList.map((av, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setPhotoUrl(av);
                    const active = getActiveUser();
                    if (active.role === 'student' && active.student) {
                      const updated = dbInstance.updateStudent(active.student.id, { photoUrl: av });
                      const matchingPerwalian = dbInstance.getPerwalianAccounts().find(p => p.studentNis === active.student?.nis);
                      if (matchingPerwalian) {
                        dbInstance.updatePerwalianAccount(matchingPerwalian.id, { photoUrl: av });
                      }
                      setInfoSuccess('Foto profil siswa berhasil diperbarui!');
                      window.dispatchEvent(new CustomEvent('guruku_profile_updated', { detail: updated }));
                      setTimeout(() => setInfoSuccess(''), 3000);
                    }
                  }}
                  className={`w-11 h-11 rounded-full overflow-hidden border-2 transition-all ${
                    photoUrl === av ? 'border-[#696cff] scale-110 shadow-md' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={av} alt="Avatar option" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-2 items-center border-t border-dashed border-gray-100 dark:border-gray-800/60">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*, .jpg, .jpeg, .png, .webp, .jfif, .gif, .bmp" 
                className="hidden" 
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Camera className="w-3.5 h-3.5 text-[#696cff]" />
                Upload Foto Kustom
              </button>
              <p className="text-[10px] text-gray-400 dark:text-gray-500">Mendukung semua format foto (JPEG, JPG, PNG, WEBP, GIF) Maks. 200 KB</p>
            </div>
          </div>
        </div>

        {/* Info Update Form */}
        <div className="lg:col-span-2 space-y-6">
          
          {isStudent && (
            <div className="p-3.5 bg-blue-50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/30 rounded-xl text-blue-700 dark:text-blue-300 text-xs flex items-center gap-2.5 shadow-xs">
              <Shield className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <p className="leading-relaxed">
                <strong>Akses Mandiri Profil Siswa:</strong> Anda diberikan hak akses untuk memperbarui <strong>NIS / NISN</strong>, <strong>Foto Profil / Identitas</strong>, dan <strong>Kata Sandi (Password)</strong> akun Anda secara mandiri.
              </p>
            </div>
          )}

          {/* Biodata */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs p-6 space-y-4">
            <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Shield className="w-4.5 h-4.5 text-[#696cff]" />
              {isStudent 
                ? 'Detail Biodata Pribadi Siswa' 
                : isParent 
                ? 'Detail Biodata Akun Perwalian' 
                : isKepsek 
                ? 'Detail Biodata Kepala Sekolah' 
                : isAdmin 
                ? 'Detail Biodata Administrator' 
                : 'Detail Biodata Pribadi Guru'}
            </h3>

            {infoSuccess && (
              <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 rounded-xl text-green-700 dark:text-green-400 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{infoSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveInfo} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                  {isStudent ? 'Nama Lengkap Siswa' : isParent ? 'Nama Perwalian / Wali' : isKepsek ? 'Nama Kepala Sekolah' : isAdmin ? 'Nama Administrator' : 'Nama Lengkap & Gelar'}
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={isStudent}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors disabled:opacity-75 disabled:cursor-not-allowed"
                />
                {isStudent && (
                  <span className="text-[10px] text-gray-400 block font-medium mt-0.5">
                    *Nama resmi siswa dikelola oleh sekolah.
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                  {isStudent ? 'NIS / NISN (Nomor Induk Siswa)' : isParent ? 'NIS Siswa Perwalian' : isKepsek ? 'NIP / NUPTK' : isAdmin ? 'ID / NIP' : 'NIP / NUPTK'}
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder={isStudent ? 'Masukkan NIS / NISN Baru' : 'NIP / NUPTK / NIS'}
                  className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                />
                {isStudent && (
                  <span className="text-[10px] text-green-600 dark:text-green-400 block font-medium mt-0.5">
                    ✓ Akses diizinkan: Anda dapat memperbarui NIS / NISN Anda di sini.
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isStudent ? 'Username / Email Akun' : 'Alamat Email Akun'}</span>
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="email"
                  required
                  disabled={isStudent}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                />
                {isStudent && (
                  <span className="text-[10px] text-gray-400 block font-medium mt-0.5">
                    *Username tidak dapat diubah oleh siswa.
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{isStudent ? 'Nomor HP Orang Tua (WhatsApp)' : 'Nomor Handphone (WhatsApp)'}</span>
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="08xxxxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                />
              </div>

              {(isStudent || isParent) && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                      Jenis Kelamin
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <select
                      required
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'Laki-laki' | 'Perempuan')}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                      Tempat Lahir
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Jakarta"
                      value={birthPlace}
                      onChange={(e) => setBirthPlace(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                      Tanggal Lahir
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                      Alamat Rumah Tinggal
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <textarea
                      required
                      placeholder="Masukkan alamat lengkap rumah tinggal Anda"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      rows={3}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-2 pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-[#696cff]/10"
                >
                  <Save className="w-4 h-4" />
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>

          {/* Security Change Password */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs p-6 space-y-4">
            <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Lock className="w-4.5 h-4.5 text-[#ff3e1d]" />
              Ganti Password Akun
            </h3>

            {securitySuccess && (
              <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 rounded-xl text-green-700 dark:text-green-400 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{securitySuccess}</span>
              </div>
            )}

            {securityError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-xl text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{securityError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                    Kata Sandi Saat Ini
                    <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Kata sandi lama"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs focus:outline-none focus:border-[#ff3e1d] dark:text-gray-100 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                    Kata Sandi Baru
                    <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Sandi baru (min. 6 hrf)"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs focus:outline-none focus:border-[#ff3e1d] dark:text-gray-100 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                    Konfirmasi Sandi Baru
                    <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi sandi baru"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs focus:outline-none focus:border-[#ff3e1d] dark:text-gray-100 transition-colors"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-[#ff3e1d] hover:bg-[#e03517] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-[#ff3e1d]/10"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Ubah Kata Sandi
                </button>
              </div>
            </form>
          </div>


          {isAdmin && (
            <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs p-6 space-y-4">
              <div className="flex justify-between items-start flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                    <Database className="w-4.5 h-4.5 text-[#03c3ec]" />
                    Integrasi Database Cloud Supabase
                  </h3>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                    Hubungkan data {dbInstance.getAppName().split(' ')[0]} Anda ke PostgreSQL cloud hosting Supabase secara real-time.
                  </p>
                </div>
                
                {/* Status Badge */}
                <div>
                  {supabaseInfo.status === 'connected' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 text-[10px] font-bold uppercase rounded-full border border-green-200 dark:border-green-900/30">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                      Terhubung
                    </span>
                  )}
                  {supabaseInfo.status === 'syncing' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase rounded-full border border-blue-200 dark:border-blue-900/30">
                      <span className="w-2 h-2 rounded-full bg-blue-500 animate-spin border border-t-transparent"></span>
                      Sinkronisasi
                    </span>
                  )}
                  {supabaseInfo.status === 'error' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-[10px] font-bold uppercase rounded-full border border-red-200 dark:border-red-900/30">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      Gagal Konek
                    </span>
                  )}
                  {supabaseInfo.status === 'unconfigured' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-yellow-50 dark:bg-yellow-950/20 text-yellow-700 dark:text-yellow-500 text-[10px] font-bold uppercase rounded-full border border-yellow-200 dark:border-yellow-900/30">
                      <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
                      Local Storage
                    </span>
                  )}
                </div>
              </div>

              {supabaseInfo.error && (
                <div className="space-y-3">
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl text-red-600 dark:text-red-400 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-xs text-red-700 dark:text-red-400">Kesalahan Sinkronisasi:</p>
                      <p className="font-mono text-[10px] opacity-90 mt-0.5 break-all">{supabaseInfo.error}</p>
                    </div>
                  </div>

                  {(supabaseInfo.error.toLowerCase().includes('column') || 
                    supabaseInfo.error.toLowerCase().includes('email') || 
                    supabaseInfo.error.toLowerCase().includes('is_verified')) && (
                    <div className="p-4 bg-amber-50 dark:bg-[#151521] border border-amber-200 dark:border-amber-900/40 rounded-xl space-y-2.5">
                      <p className="font-bold text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                        💡 Solusi Cepat (Masalah Skema Kolom):
                      </p>
                      <p className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-300">
                        Tabel <code className="font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded border text-red-500">students</code> di database Supabase Anda belum memiliki kolom-kolom baru (<code className="font-mono">email</code>, <code className="font-mono">password</code>, <code className="font-mono">is_verified</code>) dari pembaruan fitur akun siswa.
                      </p>
                      <p className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-300">
                        Silakan **salin kode SQL di bawah ini**, lalu tempel dan klik **Run** pada **SQL Editor** dashboard Supabase Anda:
                      </p>
                      <div className="relative">
                        <pre className="font-mono text-[10px] bg-white dark:bg-[#1e1e2d] p-3 rounded-lg border border-gray-200 dark:border-gray-800 overflow-x-auto text-gray-600 dark:text-gray-400 select-all max-h-32">
  {`ALTER TABLE students ADD COLUMN IF NOT EXISTS email TEXT;
  ALTER TABLE students ADD COLUMN IF NOT EXISTS password TEXT;
  ALTER TABLE students ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false;
  ALTER TABLE students ADD COLUMN IF NOT EXISTS photo_url TEXT;`}
                        </pre>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(
                              `ALTER TABLE students ADD COLUMN IF NOT EXISTS email TEXT;\nALTER TABLE students ADD COLUMN IF NOT EXISTS password TEXT;\nALTER TABLE students ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false;\nALTER TABLE students ADD COLUMN IF NOT EXISTS photo_url TEXT;`
                            );
                            alert('SQL berhasil disalin! Silakan jalankan di SQL Editor Supabase Anda.');
                          }}
                          className="absolute right-2 top-2 px-2 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded text-[9px] font-bold text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
                        >
                          Salin SQL
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Steps & Guidelines */}
              <div className="bg-gray-50 dark:bg-[#151521] border border-gray-100 dark:border-gray-800/80 rounded-xl p-4 space-y-2.5 text-xs text-gray-600 dark:text-gray-300">
                <p className="font-bold text-gray-700 dark:text-gray-300">Panduan Langkah Menghubungkan:</p>
                <ol className="list-decimal list-inside space-y-1.5 text-gray-500 dark:text-gray-400">
                  <li>Buat project PostgreSQL baru secara gratis di <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-[#696cff] underline">supabase.com</a>.</li>
                  <li>Buka menu <strong className="text-gray-700 dark:text-gray-300">SQL Editor</strong> di dashboard Supabase Anda.</li>
                  <li>Salin skrip schema lengkap lewat tombol di bawah ini, tempel (paste), lalu klik <strong className="text-gray-700 dark:text-gray-300">Run</strong>.</li>
                  <li>Buka <strong className="text-gray-700 dark:text-gray-300">Project Settings &gt; API</strong>, salin <strong className="text-gray-700 dark:text-gray-300">Project URL</strong> dan <strong className="text-gray-700 dark:text-gray-300">anon key</strong> di bawah ini.</li>
                </ol>

                <div className="pt-2 flex flex-wrap gap-2 items-center">
                  <button
                    type="button"
                    onClick={handleCopySchema}
                    className="px-3.5 py-2 bg-gray-200/60 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg text-[11px] font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {copied ? 'Berhasil Disalin!' : 'Salin Skrip SQL Schema'}
                  </button>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">
                    *Skrip lengkap juga ada di file <code className="font-mono bg-gray-100 dark:bg-gray-800 px-1 rounded">supabase_schema.sql</code>
                  </span>
                </div>
              </div>

              {/* Form Connection */}
              <form onSubmit={handleConnectSupabase} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">SUPABASE_URL</label>
                    <input
                      type="url"
                      required
                      placeholder="https://your-project-id.supabase.co"
                      value={supabaseUrl}
                      onChange={(e) => setSupabaseUrl(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-mono focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">SUPABASE_ANON_KEY</label>
                    <input
                      type="password"
                      required
                      placeholder="your-anon-public-key"
                      value={supabaseKey}
                      onChange={(e) => setSupabaseKey(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-mono focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 transition-colors"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <div>
                    {supabaseInfo.status !== 'unconfigured' && (
                      <button
                        type="button"
                        onClick={handleDisconnectSupabase}
                        className="px-3.5 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-900/20 text-red-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        Putuskan Koneksi Supabase
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={isSyncing || supabaseInfo.status === 'syncing'}
                    className="px-4 py-2.5 bg-[#03c3ec] hover:bg-[#02b1d6] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-[#03c3ec]/10 disabled:opacity-50 cursor-pointer"
                  >
                    <Database className="w-4 h-4" />
                    Hubungkan & Sinkronkan
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

      </div>

      {/* Alert Modal */}
      <AnimatePresence>
        {alertMsg && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAlertMsg('')}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-500">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    Pemberitahuan
                  </h3>
                </div>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed my-4">
                {alertMsg}
              </p>
              <button
                type="button"
                onClick={() => setAlertMsg('')}
                className="w-full px-4 py-2 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#696cff]/10"
              >
                Tutup
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Disconnect Supabase Confirmation Modal */}
      <AnimatePresence>
        {showDisconnectModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDisconnectModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center text-red-500">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    Putuskan Koneksi Supabase
                  </h3>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">
                    Konfirmasi pemutusan sinkronisasi cloud
                  </p>
                </div>
              </div>

              <div className="space-y-3 my-5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-red-50/20 dark:bg-red-950/10 p-4 rounded-xl border border-red-100/50 dark:border-red-900/20">
                <p className="font-semibold text-red-600 dark:text-red-400">
                  Apakah Anda yakin ingin memutuskan integrasi Supabase?
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Aplikasi {dbInstance.getAppName().split(' ')[0]} akan beralih menggunakan database lokal (localStorage browser) kembali. Anda dapat menghubungkan kembali kapan saja menggunakan kredensial Supabase Anda.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDisconnectModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all active:scale-[0.98]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDisconnectSupabase}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold transition-all shadow-md shadow-red-500/10 active:scale-[0.98]"
                >
                  Ya, Putuskan Koneksi
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
