/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileSignature, 
  Plus, 
  X, 
  Save, 
  Search, 
  AlertCircle, 
  FileText, 
  Trash2, 
  Download, 
  Paperclip,
  CheckCircle2,
  Calendar,
  GraduationCap,
  Users,
  Eye,
  Check,
  Award,
  UploadCloud,
  FileSpreadsheet,
  Edit,
  Printer
} from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { StudentAssignment, AssignmentSubmission, SchoolClass, Subject } from '../types';
import WatermarkOverlay from './WatermarkOverlay';
import { exportHtmlToWord } from '../lib/wordExport';

const compressImage = (base64Str: string, maxWidth = 1000, maxHeight = 1000, quality = 0.6): Promise<string> => {
  return new Promise((resolve) => {
    if (!base64Str.startsWith('data:image/')) {
      resolve(base64Str);
      return;
    }
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth || height > maxHeight) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Str);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed);
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
};

interface StudentAssignmentViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
  studentNis?: string | null;
}

export default function StudentAssignmentView({ userRole = 'teacher', studentNis = null }: StudentAssignmentViewProps) {
  const isTeacherView = userRole !== 'student';
  const canEdit = userRole === 'teacher' || userRole === 'admin';

  const email = dbInstance.getCurrentUserEmail();
  const allowedSubjects = (userRole === 'teacher' && email) ? dbInstance.getAllowedSubjectsForTeacher(email) : dbInstance.getSubjects();
  const allowedClasses = (userRole === 'teacher' && email) ? dbInstance.getAllowedClassesForTeacher(email) : dbInstance.getClasses();

  const [assignments, setAssignments] = useState<StudentAssignment[]>(dbInstance.getStudentAssignments());
  const [classes, setClasses] = useState<SchoolClass[]>(allowedClasses);
  const [subjects, setSubjects] = useState<Subject[]>(allowedSubjects);

  const currentStudent = studentNis 
    ? (dbInstance.getStudents().find(s => s.nis === studentNis) || dbInstance.getStudents().find(s => s.nis === '10201') || dbInstance.getStudents()[0])
    : (userRole === 'student' ? (dbInstance.getStudents().find(s => s.nis === '10201') || dbInstance.getStudents()[0]) : null);
  
  let studentClassId = currentStudent?.classId;
  if (userRole === 'parent') {
    if (studentNis && studentNis.includes('-')) {
      const formattedClassName = studentNis.replace('-', ' ');
      const cls = classes.find(c => c.name.trim().toLowerCase() === formattedClassName.toLowerCase() || c.name.toLowerCase().endsWith(studentNis.split('-')[1]?.toLowerCase() || ''));
      if (cls) {
        studentClassId = cls.id;
      }
    } else if (studentNis) {
      const matchedStud = dbInstance.getStudents().find(s => s.nis === studentNis);
      if (matchedStud) {
        studentClassId = matchedStud.classId;
      }
    }
    if (!studentClassId) {
      studentClassId = currentStudent?.classId || classes[0]?.id;
    }
  } else if (userRole === 'student' && !studentClassId) {
    studentClassId = currentStudent?.classId || dbInstance.getStudents()[0]?.classId || classes[0]?.id;
  }

  const [search, setSearch] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Detail & grading state
  const [selectedAssignment, setSelectedAssignment] = useState<StudentAssignment | null>(null);
  const [isEditingSubm, setIsEditingSubm] = useState(false);
  const [gradingSubmission, setGradingSubmission] = useState<AssignmentSubmission | null>(null);

  React.useEffect(() => {
    setIsEditingSubm(false);
  }, [selectedAssignment?.id]);

  // File states for grading upload
  const [submFileName, setSubmFileName] = useState('');
  const [submFileUrl, setSubmFileUrl] = useState('');
  const [submScore, setSubmScore] = useState<number>(0);
  const [submFeedback, setSubmFeedback] = useState('');
  const [submStatus, setSubmStatus] = useState<'Belum Selesai' | 'Diserahkan' | 'Dinilai'>('Belum Selesai');

  // Deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);

  // New assignment Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState(() => {
    const freshEmail = dbInstance.getCurrentUserEmail();
    const defaultClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();
    return defaultClasses[0]?.id || '';
  });
  const [subjectId, setSubjectId] = useState(() => {
    const freshEmail = dbInstance.getCurrentUserEmail();
    const defaultClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();
    const initialClassId = defaultClasses[0]?.id || '';
    return dbInstance.getTeachingSubjectIdForClass(initialClassId, freshEmail);
  });
  const [dueDate, setDueDate] = useState('');
  const [maxScore, setMaxScore] = useState(100);
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [syncInfo, setSyncInfo] = useState(() => dbInstance.getSyncInfo());

  const [primaryKepsek, setPrimaryKepsek] = useState(() => dbInstance.getPrimaryKepsek());

  // Sync state with Supabase in real-time
  React.useEffect(() => {
    const handleSync = () => {
      const freshEmail = dbInstance.getCurrentUserEmail();
      const freshAllowedSubjects = userRole === 'teacher' ? dbInstance.getAllowedSubjectsForTeacher(freshEmail) : dbInstance.getSubjects();
      const freshAllowedClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();

      setAssignments(dbInstance.getStudentAssignments());
      setClasses(freshAllowedClasses);
      setSubjects(freshAllowedSubjects);
      setSyncInfo(dbInstance.getSyncInfo());
      setPrimaryKepsek(dbInstance.getPrimaryKepsek());
      
      // Update selected assignment details if open
      if (selectedAssignment) {
        const fresh = dbInstance.getStudentAssignments().find(a => a.id === selectedAssignment.id);
        if (fresh) {
          setSelectedAssignment(fresh);
        } else {
          setSelectedAssignment(null);
        }
      }
    };
    window.addEventListener('guruku_db_synced', handleSync);
    window.addEventListener('guruku_accounts_updated', handleSync);
    window.addEventListener('guruku_profile_updated', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
      window.removeEventListener('guruku_accounts_updated', handleSync);
      window.removeEventListener('guruku_profile_updated', handleSync);
    };
  }, [selectedAssignment, userRole]);

  const filteredAssignments = assignments.filter(asg => {
    // If student or parent (perwalian), filter by their class
    if (userRole === 'student' || userRole === 'parent') {
      if (asg.classId !== studentClassId) return false;
    }

    // If teacher, filter by authorized subjects & classes
    if (userRole === 'teacher') {
      if (!dbInstance.isCombinationAllowedForTeacher(email, asg.subjectId, asg.classId)) {
        return false;
      }
    }

    const matchesSearch = (
      asg.title.toLowerCase().includes(search.toLowerCase()) ||
      (asg.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (asg.fileName || '').toLowerCase().includes(search.toLowerCase())
    );

    const matchesSubject = selectedSubjectFilter === 'all' || asg.subjectId === selectedSubjectFilter;
    const matchesClass = selectedClassFilter === 'all' || asg.classId === selectedClassFilter;

    return matchesSearch && matchesSubject && matchesClass;
  });

  const resetForm = () => {
    setTitle('');
    setDescription('');
    
    const freshEmail = dbInstance.getCurrentUserEmail();
    const freshSubs = userRole === 'teacher' ? dbInstance.getAllowedSubjectsForTeacher(freshEmail) : dbInstance.getSubjects();
    const defaultSub = freshSubs[0]?.id || '';
    setSubjectId(defaultSub);

    const defaultClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();
    if (userRole === 'teacher' && defaultSub) {
      const matched = defaultClasses.find(c => dbInstance.isCombinationAllowedForTeacher(freshEmail, defaultSub, c.id));
      if (matched) {
        setClassId(matched.id);
      } else {
        setClassId(defaultClasses[0]?.id || '');
      }
    } else {
      setClassId(defaultClasses[0]?.id || '');
    }

    setDueDate('');
    setMaxScore(100);
    setFileName('');
    setFileUrl('');
    setErrorMsg('');
    setIsFormOpen(false);
  };

  const handleTeacherFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedExtensions = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];
      const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      
      if (!allowedExtensions.includes(fileExt)) {
        alert("Format file tidak didukung! Harap unggah file PDF, Word, PNG, atau JPG/JPEG.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran file maksimal adalah 5 MB!");
        return;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        if (event.target?.result) {
          let fUrl = event.target.result as string;
          if (['.png', '.jpg', '.jpeg'].includes(fileExt)) {
            fUrl = await compressImage(fUrl);
          }
          setFileName(file.name);
          setFileUrl(fUrl);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStudentFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedExtensions = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];
      const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      
      if (!allowedExtensions.includes(fileExt)) {
        alert("Format file tidak didukung! Harap unggah file PDF, Word, PNG, atau JPG/JPEG.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran file maksimal adalah 5 MB!");
        return;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        if (event.target?.result) {
          let fileUrl = event.target.result as string;
          if (['.png', '.jpg', '.jpeg'].includes(fileExt)) {
            fileUrl = await compressImage(fileUrl, 750, 750, 0.45);
          }
          setSubmFileName(file.name);
          setSubmFileUrl(fileUrl);
          if (submStatus === 'Belum Selesai') {
            setSubmStatus('Diserahkan');
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStudentPhotoSubmit = async (fileDataUrl: string, nameOfFile: string) => {
    if (!selectedAssignment || !studentNis) return;

    // Compress any incoming image photo submit
    const compressedUrl = await compressImage(fileDataUrl, 750, 750, 0.45);

    const existingSubmissions = selectedAssignment.submissions || [];
    const studentSubm = existingSubmissions.find(s => s.studentNis === studentNis);

    const updatedSubmissions = existingSubmissions.map(s => {
      if (s.studentNis === studentNis) {
        return {
          ...s,
          status: 'Diserahkan' as const,
          submittedFileName: nameOfFile,
          submittedFileUrl: compressedUrl,
          submittedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
        };
      }
      return s;
    });

    const hasRecord = existingSubmissions.some(s => s.studentNis === studentNis);
    if (!hasRecord) {
      updatedSubmissions.push({
        id: `subm-${Date.now()}`,
        studentNis,
        studentName: currentStudent?.fullName || 'Siswa',
        status: 'Diserahkan',
        submittedFileName: nameOfFile,
        submittedFileUrl: compressedUrl,
        submittedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
      });
    }

    const updatedAsg = dbInstance.updateStudentAssignmentSubmissions(selectedAssignment.id, updatedSubmissions);
    if (updatedAsg) {
      setSelectedAssignment(updatedAsg);
      setAssignments(dbInstance.getStudentAssignments());
      setSuccessMsg('Foto hasil pengerjaan tugas berhasil diserahkan!');
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!title.trim() || !subjectId || !classId || !dueDate) {
      setErrorMsg('Harap lengkapi semua isian wajib (Judul, Mapel, Kelas, dan Batas Waktu)!');
      return;
    }

    dbInstance.addStudentAssignment({
      title: title.trim(),
      description: description.trim() || undefined,
      classId,
      subjectId,
      dueDate,
      maxScore: Number(maxScore),
      fileName: fileName || undefined,
      fileUrl: fileUrl || undefined
    });

    setAssignments(dbInstance.getStudentAssignments());
    resetForm();
    
    setSuccessMsg('Tugas Siswa baru berhasil ditambahkan!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      dbInstance.deleteStudentAssignment(deleteTargetId);
      setAssignments(dbInstance.getStudentAssignments());
      if (selectedAssignment?.id === deleteTargetId) {
        setSelectedAssignment(null);
      }
      setDeleteTargetId(null);
      setShowDeleteModal(false);
    }
  };

  const confirmDeleteAll = async () => {
    await dbInstance.deleteAllStudentAssignments();
    setAssignments([]);
    setSelectedAssignment(null);
    setShowDeleteAllModal(false);
    setSuccessMsg('Seluruh tugas siswa berhasil dihapus!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Open the grading dialog for a student's submission
  const startGrading = (subm: AssignmentSubmission) => {
    setGradingSubmission(subm);
    setSubmFileName(subm.submittedFileName || '');
    setSubmFileUrl(subm.submittedFileUrl || '');
    setSubmScore(subm.score || 0);
    setSubmFeedback(subm.feedback || '');
    setSubmStatus(subm.status);
  };

  const handleSaveGrading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !gradingSubmission) return;

    const updatedSubmissions = (selectedAssignment.submissions || []).map(s => {
      if (s.id === gradingSubmission.id) {
        return {
          ...s,
          status: submStatus,
          submittedFileName: submFileName || undefined,
          submittedFileUrl: submFileUrl || undefined,
          score: submStatus === 'Dinilai' ? Number(submScore) : (s.score || undefined),
          feedback: submFeedback.trim() ? submFeedback.trim() : (s.feedback || undefined),
          submittedAt: submFileName && !s.submittedAt ? new Date().toISOString().replace('T', ' ').substring(0, 16) : s.submittedAt
        } as AssignmentSubmission;
      }
      return s;
    });

    const updatedAsg = dbInstance.updateStudentAssignmentSubmissions(selectedAssignment.id, updatedSubmissions);
    if (updatedAsg) {
      setSelectedAssignment(updatedAsg);
      setAssignments(dbInstance.getStudentAssignments());
    }

    setGradingSubmission(null);
    setSubmFileName('');
    setSubmFileUrl('');
    setSubmScore(0);
    setSubmFeedback('');
    
    setSuccessMsg('Penilaian tugas siswa berhasil disimpan!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const getFileIconColor = (filename: string) => {
    const ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
    if (ext === '.pdf') return 'text-red-500';
    if (['.doc', '.docx'].includes(ext)) return 'text-blue-500';
    if (['.png', '.jpg', '.jpeg'].includes(ext)) return 'text-emerald-500';
    return 'text-[#696cff]';
  };

  const getStatusBadgeStyle = (status: AssignmentSubmission['status']) => {
    switch (status) {
      case 'Dinilai': return 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30';
      case 'Diserahkan': return 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30';
      default: return 'bg-gray-50 text-gray-500 border-gray-100 dark:bg-gray-800/40 dark:text-gray-400 dark:border-gray-700/50';
    }
  };

  return (
    <div id="assignment-export-container" className="space-y-6 relative">
      
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2.5">
            <FileSignature className="w-6.5 h-6.5 text-[#ffab00]" />
            {userRole === 'student' ? 'Portal Tugas Saya' : 'Tugas & Penyerahan Siswa'}
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            {userRole === 'student' 
              ? 'Lihat rincian tugas bimbingan Anda, unduh materi, dan kumpulkan foto hasil pengerjaan Anda langsung di sini.'
              : 'Pantau pengumpulan tugas siswa, unggah berkas manual, berikan umpan balik, dan rekam nilai penugasan secara terpusat.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('assignment-export-container') || document.body;
              exportHtmlToWord(el, `Daftar_Tugas_Siswa_${new Date().toISOString().split('T')[0]}.doc`, 'Daftar Penugasan Siswa');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold rounded-xl transition-all cursor-pointer print:hidden"
            title="Unduh Daftar Tugas Siswa dalam Format Dokumen Word (.doc)"
          >
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Unduh Word (.doc)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-800 hover:bg-black dark:bg-gray-700 dark:hover:bg-gray-600 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer print:hidden"
          >
            <Printer className="w-4 h-4" />
            Cetak PDF
          </button>
          {canEdit && assignments.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteAllModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 text-xs font-bold rounded-xl transition-all cursor-pointer print:hidden"
            >
              <Trash2 className="w-4 h-4" />
              Hapus Semua Tugas
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => setIsFormOpen(true)}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-[#ffab00] hover:bg-[#e09600] active:scale-98 text-white text-xs font-bold rounded-xl shadow-lg shadow-[#ffab00]/20 hover:shadow-xl transition-all cursor-pointer print:hidden"
            >
              <Plus className="w-4 h-4" />
              Buat Tugas Baru
            </button>
          )}
        </div>
      </div>

      {/* Print-Only Header Block */}
      <div className="hidden print:block text-black font-sans text-xs p-2 mb-4 relative border-b-2 border-gray-900 pb-3">
        <div className="flex items-center justify-between text-center">
          <div className="w-16 h-16 shrink-0 flex items-center justify-center print:hidden no-export">
            <img src={dbInstance.getAppLogo()} alt="Logo Sekolah" className="w-16 h-16 object-contain print:hidden no-export" />
          </div>
          <div className="flex-1 px-4">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-700">PEMERINTAH PROVINSI GORONTALO</h4>
            <h3 className="text-xs font-black uppercase tracking-wide text-gray-900">DINAS PENDIDIKAN DAN KEBUDAYAAN</h3>
            <h2 className="text-base font-extrabold uppercase tracking-widest text-gray-900">SMA NEGERI 1 POPAYATO</h2>
            <p className="text-[9px] text-gray-600 mt-0.5">Alamat: Jl. Pendidikan No. 01 Popayato, Kab. Pohuwato, Gorontalo 96472</p>
          </div>
          <div className="w-16 h-16 shrink-0" />
        </div>
        <div className="text-center mt-3 pt-2 border-t border-gray-300">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 underline">REKAPITULASI TUGAS DAN HASIL BELAJAR SISWA</h3>
          <div className="flex justify-center gap-6 mt-1 text-xs text-gray-800">
            <span><strong>Mapel:</strong> {selectedSubjectFilter === 'all' ? 'Semua Mata Pelajaran' : subjects.find(s => s.id === selectedSubjectFilter)?.name}</span>
            <span><strong>Kelas:</strong> {selectedClassFilter === 'all' ? 'Semua Kelas' : classes.find(c => c.id === selectedClassFilter)?.name}</span>
            <span><strong>Tanggal Cetak:</strong> {new Date().toLocaleDateString('id-ID')}</span>
          </div>
        </div>
      </div>

      {/* Success Alert */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs flex items-center gap-2.5 shadow-sm"
          >
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
            <span className="font-semibold">{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {syncInfo.status === 'error' && syncInfo.error && (syncInfo.error.toLowerCase().includes('student_assignments') || syncInfo.error.toLowerCase().includes('teaching_resources') || syncInfo.error.toLowerCase().includes('relation') || syncInfo.error.toLowerCase().includes('tabel')) && (
        <div className="p-4 bg-amber-50 dark:bg-[#151521] border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs space-y-3 shadow-xs text-left">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-700 dark:text-amber-400">Database Supabase Belum Sinkron (Tabel Hilang)</span>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-600 dark:text-gray-300">
                Aplikasi gagal menyinkronkan data tugas siswa dan perangkat ajar ke Supabase karena tabel <code className="font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900/40 text-red-500">student_assignments</code> dan/atau <code className="font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900/40 text-red-500">teaching_resources</code> belum terbuat di database Supabase Anda. Hal ini menyebabkan penyerahan tugas (seperti tugas siswa atas nama Ahmad) tidak tersinkronisasi di portal guru.
              </p>
            </div>
          </div>
          
          <div className="p-3 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800 rounded-xl space-y-2 text-gray-700 dark:text-gray-300">
            <p className="font-bold text-[11px] text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
              💡 Solusi Cepat (Jalankan SQL ini):
            </p>
            <p className="text-[11px] leading-relaxed">
              Silakan salin kode SQL di bawah ini, lalu jalankan di menu <strong>SQL Editor</strong> pada dashboard Supabase Anda untuk membuat tabel tugas dan perangkat ajar:
            </p>
            <div className="relative">
              <pre className="font-mono text-[10px] bg-gray-50 dark:bg-[#151521] p-3 rounded-lg border border-gray-100 dark:border-gray-800 overflow-x-auto text-gray-600 dark:text-gray-400 select-all max-h-48">
{`-- Buat Tabel Perangkat Ajar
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

-- Buat Tabel Tugas & Penyerahan Siswa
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

-- Aktifkan RLS
ALTER TABLE teaching_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_assignments ENABLE ROW LEVEL SECURITY;

-- Kebijakan Akses Publik (Anon)
DROP POLICY IF EXISTS "Akses Publik untuk teaching_resources" ON teaching_resources;
CREATE POLICY "Akses Publik untuk teaching_resources" ON teaching_resources FOR ALL TO anon USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Akses Publik untuk student_assignments" ON student_assignments;
CREATE POLICY "Akses Publik untuk student_assignments" ON student_assignments FOR ALL TO anon USING (true) WITH CHECK (true);`}
              </pre>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `-- Buat Tabel Perangkat Ajar\nCREATE TABLE IF NOT EXISTS teaching_resources (\n  id TEXT PRIMARY KEY,\n  title TEXT NOT NULL,\n  description TEXT,\n  "classId" TEXT,\n  "subjectId" TEXT,\n  "fileName" TEXT NOT NULL,\n  "fileUrl" TEXT NOT NULL,\n  "uploadedAt" TEXT NOT NULL,\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL\n);\n\n-- Buat Tabel Tugas & Penyerahan Siswa\nCREATE TABLE IF NOT EXISTS student_assignments (\n  id TEXT PRIMARY KEY,\n  title TEXT NOT NULL,\n  description TEXT,\n  "classId" TEXT,\n  "subjectId" TEXT,\n  "dueDate" TEXT NOT NULL,\n  "maxScore" INTEGER NOT NULL DEFAULT 100,\n  "fileName" TEXT,\n  "fileUrl" TEXT,\n  "createdAt" TEXT NOT NULL,\n  submissions JSONB DEFAULT '[]'::jsonb,\n  created_at_db TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL\n);\n\n-- Aktifkan RLS\nALTER TABLE teaching_resources ENABLE ROW LEVEL SECURITY;\nALTER TABLE student_assignments ENABLE ROW LEVEL SECURITY;\n\n-- Kebijakan Akses Publik (Anon)\nDROP POLICY IF EXISTS "Akses Publik untuk teaching_resources" ON teaching_resources;\nCREATE POLICY "Akses Publik untuk teaching_resources" ON teaching_resources FOR ALL TO anon USING (true) WITH CHECK (true);\nDROP POLICY IF EXISTS "Akses Publik untuk student_assignments" ON student_assignments;\nCREATE POLICY "Akses Publik untuk student_assignments" ON student_assignments FOR ALL TO anon USING (true) WITH CHECK (true);`
                  );
                  alert('Kueri SQL berhasil disalin! Silakan jalankan di SQL Editor Supabase Anda.');
                }}
                className="absolute right-2 top-2 px-2 py-1 bg-white hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded text-[9px] font-bold text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
              >
                Salin SQL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main View: Split screen if an assignment is selected */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Assignments List */}
        <div className={`${selectedAssignment ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-5 transition-all duration-300`}>
          
          {/* Filters */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3 transition-all">
            <div className="flex-1 min-w-[180px] relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari tugas..."
                className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors"
              />
            </div>

            <select
              value={selectedSubjectFilter}
              onChange={(e) => {
                const newSubVal = e.target.value;
                setSelectedSubjectFilter(newSubVal);
                if (newSubVal !== 'all' && selectedClassFilter !== 'all') {
                  if (userRole === 'teacher' && !dbInstance.isCombinationAllowedForTeacher(email, newSubVal, selectedClassFilter)) {
                    const matched = classes.find(c => dbInstance.isCombinationAllowedForTeacher(email, newSubVal, c.id));
                    if (matched) {
                      setSelectedClassFilter(matched.id);
                    }
                  }
                }
              }}
              className="px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors"
            >
              <option value="all">Semua Mapel</option>
              {(selectedClassFilter !== 'all' ? dbInstance.getSubjectsForClass(selectedClassFilter, email) : subjects).map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <select
              value={selectedClassFilter}
              onChange={(e) => {
                const newClassVal = e.target.value;
                setSelectedClassFilter(newClassVal);
                if (newClassVal !== 'all') {
                  const autoSubId = dbInstance.getTeachingSubjectIdForClass(newClassVal, email);
                  setSelectedSubjectFilter(autoSubId);
                }
              }}
              className="px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-300 dark:border-gray-700 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs font-bold text-gray-900 transition-colors"
            >
              <option value="all" className="font-bold text-gray-900">Semua Kelas / Perwalian</option>
              {classes.map(c => (
                <option key={c.id} value={c.id} className="font-bold text-gray-900">Kelas / Perwalian: {c.name}</option>
              ))}
            </select>
          </div>

          {/* Assignments list table / columns */}
          {filteredAssignments.length > 0 ? (
            <div className="bg-white dark:bg-[#1e1e2d] border border-gray-300 dark:border-gray-800 rounded-2xl overflow-hidden shadow-xs transition-all relative">
              <WatermarkOverlay logoSize="w-80 h-80 md:w-[420px] md:h-[420px]" opacity="opacity-[0.08] print:opacity-[0.14] dark:opacity-[0.05]" />
              <div className="overflow-x-auto relative z-10">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700">
                      <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                        Judul Tugas & Mata Pelajaran
                      </th>
                      <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white text-center">
                        Kelas / Perwalian
                      </th>
                      <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                        Batas Waktu
                      </th>
                      <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white text-center">
                        {userRole === 'student' ? 'Status Anda' : 'Rasio Pengumpulan'}
                      </th>
                      <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white text-center">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {filteredAssignments.map((asg) => {
                      const sub = subjects.find(s => s.id === asg.subjectId);
                      const cls = classes.find(c => c.id === asg.classId);
                      const isSelected = selectedAssignment?.id === asg.id;

                      const subsArray = asg.submissions || [];
                      const personalSubm = studentNis ? subsArray.find(s => s.studentNis === studentNis) : null;
                      const personalStatus = personalSubm ? personalSubm.status : 'Belum Selesai';

                      const submittedCount = subsArray.filter(s => s.status === 'Diserahkan' || s.status === 'Dinilai').length;
                      const gradedCount = subsArray.filter(s => s.status === 'Dinilai').length;
                      const totalStudents = subsArray.length;

                      return (
                        <tr
                          key={asg.id}
                          onClick={() => setSelectedAssignment(isSelected ? null : asg)}
                          className={`hover:bg-gray-50/70 dark:hover:bg-gray-800/40 cursor-pointer transition-colors ${
                            isSelected ? 'bg-amber-50/40 dark:bg-amber-950/20 font-bold' : ''
                          }`}
                        >
                          {/* Title & Subject */}
                          <td className="px-4 py-4 max-w-[240px]">
                            <div className="font-extrabold text-gray-950 dark:text-white text-xs md:text-sm line-clamp-1">
                              {asg.title}
                            </div>
                            {sub && (
                              <div className="text-gray-900 dark:text-gray-300 text-[11px] font-black mt-1 flex items-center gap-1">
                                <span className="inline-block w-2 h-2 rounded-full bg-[#ffab00]" />
                                {sub.name}
                              </div>
                            )}
                          </td>

                          {/* Class / Perwalian (Requested Column!) */}
                          <td className="px-4 py-4 text-center">
                            {cls ? (
                              <span className="inline-block px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs font-black shadow-sm tracking-wide">
                                Kelas / Wali {cls.name}
                              </span>
                            ) : (
                              <span className="text-gray-900 dark:text-gray-300 font-bold">-</span>
                            )}
                          </td>

                          {/* Due Date */}
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1.5 text-xs text-red-700 dark:text-red-400 font-black">
                              <Calendar className="w-3.5 h-3.5 text-red-600" />
                              <span>{asg.dueDate}</span>
                            </div>
                          </td>

                          {/* Status / Submission count */}
                          <td className="px-4 py-4 text-center">
                            {userRole === 'student' ? (
                              <span className={`inline-flex items-center gap-1 px-3 py-1 border rounded-full text-[10px] font-black uppercase tracking-wide shadow-xs ${getStatusBadgeStyle(personalStatus)}`}>
                                {personalStatus}
                              </span>
                            ) : (
                              <div className="inline-block text-center leading-tight">
                                <span className="text-xs font-black text-gray-900 dark:text-white font-mono">
                                  {submittedCount} / {totalStudents}
                                </span>
                                <span className="text-[10px] text-gray-900 dark:text-gray-300 font-bold block">
                                  Siswa ({gradedCount} Dinilai)
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Action Buttons */}
                          <td className="px-4 py-4 text-center">
                            <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteClick(asg.id)}
                                  className="p-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-all cursor-pointer"
                                  title="Hapus Tugas"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedAssignment(isSelected ? null : asg)}
                                className="p-1.5 bg-amber-100 hover:bg-[#ffab00] hover:text-white text-amber-700 rounded-lg transition-all cursor-pointer"
                                title="Lihat Detail"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-10 text-center shadow-xs">
              <FileSignature className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <h3 className="font-bold text-gray-700 dark:text-gray-200 text-xs">Belum Ada Tugas Siswa</h3>
              <p className="text-gray-400 dark:text-gray-500 text-[11px] mt-1 max-w-xs mx-auto">
                Silakan buat tugas baru dengan mengeklik tombol diatas untuk memantau pengerjaan siswa.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Manage Submissions & Grades (Visible when an assignment is selected) */}
        {selectedAssignment && (
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white dark:bg-[#1e1e2d] border border-[#ffab00]/30 rounded-2xl shadow-md overflow-hidden flex flex-col relative">
              <WatermarkOverlay logoSize="w-80 h-80 md:w-[380px] md:h-[380px]" opacity="opacity-[0.10] print:opacity-[0.14] dark:opacity-[0.05]" />
              <div className="relative z-10 flex flex-col">
              
              {/* Card Header */}
              <div className="p-5 border-b border-gray-100 dark:border-gray-800/80 bg-gray-50/50 dark:bg-[#1a1a26] flex justify-between items-start gap-4">
                <div>
                  <span className="px-2 py-0.5 bg-[#ffab00]/10 text-[#ffab00] border border-[#ffab00]/20 rounded-full text-[9px] font-bold uppercase tracking-wider block w-max mb-1.5">
                    MANAJEMEN NILAI & BERKAS
                  </span>
                  <h2 className="font-bold text-gray-800 dark:text-gray-100 text-base leading-tight">
                    {selectedAssignment.title}
                  </h2>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-md">
                    {selectedAssignment.description || 'Tidak ada deskripsi rincian khusus yang ditambahkan.'}
                  </p>

                  {/* Teacher Attachments */}
                  {selectedAssignment.fileName && (
                    <div className="mt-3 flex items-center gap-2">
                      <span className="text-[10px] text-gray-400 font-semibold uppercase">Lampiran Guru:</span>
                      {selectedAssignment.fileUrl ? (
                        <a
                          href={selectedAssignment.fileUrl}
                          download={selectedAssignment.fileName}
                          className="inline-flex items-center gap-1 bg-[#ffab00]/5 hover:bg-[#ffab00]/10 border border-[#ffab00]/20 px-2 py-1 rounded-lg text-[10px] font-bold text-[#ffab00] transition-all"
                        >
                          <Paperclip className="w-3 h-3 text-[#ffab00]" />
                          <span>{selectedAssignment.fileName} (Unduh)</span>
                        </a>
                      ) : (
                        <span className="text-[10px] text-gray-500 font-mono">{selectedAssignment.fileName}</span>
                      )}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setSelectedAssignment(null)}
                  className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-400 dark:text-gray-200 rounded-lg cursor-pointer"
                  title="Tutup Panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Submissions List */}
              {isTeacherView ? (
                <div className="p-5 space-y-3.5">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-gray-400" />
                      Daftar Penyerahan Siswa ({(selectedAssignment.submissions || []).length})
                    </h3>
                    <span className="text-[10px] text-gray-400 font-semibold font-mono">Nilai Maks: {selectedAssignment.maxScore}</span>
                  </div>

                  <div className="divide-y divide-gray-50 dark:divide-gray-800/40 max-h-[50vh] overflow-y-auto pr-1">
                    {(selectedAssignment.submissions || []).map((subm) => (
                      <div key={subm.id} className="py-3 flex flex-wrap items-center justify-between gap-3 first:pt-0 last:pb-0">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-gray-800 dark:text-gray-100 truncate">
                              {subm.studentName}
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">({subm.studentNis})</span>
                          </div>

                          {/* Submission status and file info */}
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className={`px-2 py-0.5 border rounded-full text-[9px] font-bold uppercase ${getStatusBadgeStyle(subm.status)}`}>
                              {subm.status}
                            </span>

                            {subm.submittedFileName && (
                              <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#ffab00] bg-[#ffab00]/5 px-2 py-0.5 rounded-lg border border-[#ffab00]/10">
                                <FileText className={`w-3 h-3 ${getFileIconColor(subm.submittedFileName)}`} />
                                <span className="truncate max-w-[150px]">{subm.submittedFileName}</span>
                                {subm.submittedFileUrl ? (
                                  <a 
                                    href={subm.submittedFileUrl} 
                                    download={subm.submittedFileName} 
                                    className="ml-1 text-gray-400 hover:text-[#ffab00]"
                                    title="Unduh Berkas Siswa"
                                  >
                                    <Download className="w-3 h-3" />
                                  </a>
                                ) : null}
                              </div>
                            )}

                            {subm.submittedAt && (
                              <span className="text-[9px] text-gray-400 font-mono">Dikirim: {subm.submittedAt}</span>
                            )}
                          </div>
                        </div>

                        {/* Actions & score */}
                        <div className="flex items-center gap-3">
                          {subm.status === 'Dinilai' && (
                            <div className="text-right leading-none bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100/50 dark:border-emerald-900/30 px-2.5 py-1.5 rounded-xl">
                              <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-0.5">NILAI</span>
                              <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 font-mono">{subm.score}</span>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => startGrading(subm)}
                            className="px-3 py-1.5 bg-[#ffab00]/10 hover:bg-[#ffab00]/20 text-[#ffab00] rounded-xl text-[10px] font-bold transition-all cursor-pointer"
                          >
                            {canEdit ? 'Kelola & Nilai' : 'Lihat Detail'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* STUDENT PERSONAL SUBMISSION AREA */
                <div className="p-5 space-y-5">
                  {(() => {
                    const personalSubm = (selectedAssignment.submissions || []).find(s => s.studentNis === studentNis);
                    const status = personalSubm ? personalSubm.status : 'Belum Selesai';
                    
                    return (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-gray-50 dark:bg-[#151521] p-3.5 rounded-xl border border-gray-100 dark:border-gray-800">
                            <span className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Status Pengumpulan</span>
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border rounded-full text-xs font-bold uppercase ${getStatusBadgeStyle(status)}`}>
                              {status}
                            </span>
                          </div>
                          <div className="bg-gray-50 dark:bg-[#151521] p-3.5 rounded-xl border border-gray-100 dark:border-gray-800">
                            <span className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Nilai Diperoleh</span>
                            {status === 'Dinilai' && personalSubm?.score !== undefined ? (
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">{personalSubm.score}</span>
                                <span className="text-[10px] text-gray-400 font-mono">/ {selectedAssignment.maxScore}</span>
                              </div>
                            ) : (
                              <span className="text-xs font-semibold text-gray-400 block mt-1">Belum Dinilai</span>
                            )}
                          </div>
                        </div>

                        {/* Teacher Feedback if evaluated */}
                        {status === 'Dinilai' && personalSubm?.feedback && (
                          <div className="bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-100/30 p-4 rounded-xl">
                            <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                              Umpan Balik Guru
                            </h4>
                            <p className="text-xs text-gray-700 dark:text-gray-300 italic">
                              "{personalSubm.feedback}"
                            </p>
                          </div>
                        )}

                        {/* Upload Field or Existing Submission Details */}
                        <div className="space-y-3 pt-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            Unggah Foto Hasil Pengerjaan Tugas
                          </h4>

                          {status === 'Dinilai' ? (
                            <div className="bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 p-3.5 rounded-xl text-center">
                              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4" />
                                Tugas Anda sudah dinilai oleh wali kelas / guru bimbingan. Pengiriman berkas telah dikunci.
                              </p>
                            </div>
                          ) : personalSubm?.submittedFileName && !isEditingSubm ? (
                            <div className="bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/30 p-4 rounded-xl text-center space-y-3">
                              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                                Tugas Anda sudah dikumpulkan. Anda masih dapat mengedit atau mengirimkan ulang berkas selama tugas belum dinilai oleh guru.
                              </p>
                              <button
                                type="button"
                                onClick={() => setIsEditingSubm(true)}
                                className="inline-flex items-center gap-1.5 px-4.5 py-2 bg-[#ffab00] hover:bg-[#e09600] active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#ffab00]/10 cursor-pointer"
                              >
                                <Edit className="w-3.5 h-3.5" /> Edit / Kirim Ulang Tugas
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-center hover:border-[#ffab00]/50 transition-all relative bg-gray-50/50 dark:bg-[#151521]/20">
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const allowedExtensions = ['.png', '.jpg', '.jpeg'];
                                      const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
                                      if (!allowedExtensions.includes(fileExt)) {
                                        alert("Siswa hanya diperbolehkan mengunggah foto (.png, .jpg, .jpeg) di menu tugas!");
                                        return;
                                      }
                                      const reader = new FileReader();
                                      reader.onload = async (event) => {
                                        if (event.target?.result) {
                                          await handleStudentPhotoSubmit(event.target.result as string, file.name);
                                          setIsEditingSubm(false);
                                        }
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                <UploadCloud className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                                <p className="text-xs font-bold text-gray-700 dark:text-gray-200">
                                  {personalSubm?.submittedFileName ? "Klik atau Seret Foto Baru untuk Mengubah Tugas" : "Klik atau Seret Foto Hasil Pengerjaan Di Sini"}
                                </p>
                                <p className="text-[10px] text-gray-400 mt-1">
                                  Hanya menerima berkas foto berekstensi (.png, .jpg, .jpeg) maks 5MB
                                </p>
                              </div>
                              {isEditingSubm && (
                                <div className="flex justify-center">
                                  <button
                                    type="button"
                                    onClick={() => setIsEditingSubm(false)}
                                    className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-xl text-xs font-semibold cursor-pointer"
                                  >
                                    Batal Edit
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Preview submitted photo */}
                          {personalSubm?.submittedFileUrl && (
                            <div className="space-y-2 mt-4 bg-gray-50/30 dark:bg-black/5 p-4 rounded-xl border border-gray-100 dark:border-gray-800/40">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Foto Tugas yang Anda Kirim:</span>
                                <span className="text-[9px] text-gray-400 font-mono">({personalSubm.submittedFileName})</span>
                              </div>
                              <div className="relative border border-gray-100 dark:border-gray-800/50 rounded-xl overflow-hidden bg-white dark:bg-[#151521] p-2 flex justify-center items-center">
                                <img
                                  src={personalSubm.submittedFileUrl}
                                  alt="Foto Hasil Tugas Siswa"
                                  className="max-h-64 rounded-lg object-contain"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              </div>
            </div>
          </div>
        )}

      </div>

      {/* Signature Footer for Print */}
      <div className="hidden print:flex justify-between items-end mt-8 pt-4 text-xs text-black border-t border-gray-300">
        <div className="text-center min-w-[200px]">
          <p className="mb-12">Mengetahui,<br/><strong>Kepala Sekolah</strong></p>
          <p className="font-bold underline uppercase">{primaryKepsek?.name || 'Haris Saleh, M.Pd'}</p>
          <p className="text-[10px]">NIP. {primaryKepsek?.nip || '196712031991031002'}</p>
        </div>
        <div className="text-center min-w-[200px]">
          <p className="mb-12">Popayato, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/><strong>Guru Pengajar / Pembimbing</strong></p>
          <p className="font-bold underline uppercase">{dbInstance.getProfile().name || '....................................'}</p>
          <p className="text-[10px]">NIP. {dbInstance.getProfile().nip || '....................................'}</p>
        </div>
      </div>

      {/* New Assignment Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetForm}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden z-10 flex flex-col"
            >
              <div className="px-6 py-4.5 border-b border-gray-100 dark:border-gray-800/60 flex justify-between items-center bg-gray-50/50 dark:bg-[#1a1a26]">
                <div className="flex items-center gap-2">
                  <FileSignature className="w-5 h-5 text-[#ffab00]" />
                  <span className="font-bold text-gray-800 dark:text-gray-100 text-sm">Buat Tugas Baru</span>
                </div>
                <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveAssignment} className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
                {errorMsg && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="font-medium">{errorMsg}</span>
                  </div>
                )}

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Nama / Judul Tugas <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Tugas Mandiri 2 - Penerapan Hukum Newton"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Petunjuk / Deskripsi Pengerjaan
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2.5}
                    placeholder="Tulis instruksi atau petunjuk soal secara rinci..."
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors resize-none"
                  />
                </div>

                {/* Subject & Class Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                      Mata Pelajaran <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={subjectId}
                      onChange={(e) => {
                        const newSub = e.target.value;
                        setSubjectId(newSub);
                        if (userRole === 'teacher' && !dbInstance.isCombinationAllowedForTeacher(email, newSub, classId)) {
                          const matched = classes.find(c => dbInstance.isCombinationAllowedForTeacher(email, newSub, c.id));
                          if (matched) {
                            setClassId(matched.id);
                          }
                        }
                      }}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors"
                    >
                      {(classId ? dbInstance.getSubjectsForClass(classId, email) : subjects).map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                      Kelas Target <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={classId}
                      onChange={(e) => {
                        const newClassId = e.target.value;
                        setClassId(newClassId);
                        const autoSub = dbInstance.getTeachingSubjectIdForClass(newClassId, email);
                        setSubjectId(autoSub);
                      }}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors"
                    >
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Due Date & Max Score */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                      Batas Akhir (Due Date) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                      Skor Maksimal <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      value={maxScore}
                      onChange={(e) => setMaxScore(Number(e.target.value))}
                      placeholder="100"
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors font-mono"
                    />
                  </div>
                </div>

                {/* File Upload Box */}
                <div className="space-y-2 pt-2 border-t border-dashed border-gray-100 dark:border-gray-800/80">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 block">
                    Lampiran Berkas Soal/Referensi (Opsional)
                  </label>
                  
                  <div className="relative">
                    <input
                      type="file"
                      id="asg-file-input"
                      onChange={handleTeacherFileUpload}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    />
                    
                    <label
                      htmlFor="asg-file-input"
                      className="w-full h-20 border border-dashed border-gray-200 dark:border-gray-800 hover:border-[#ffab00] dark:hover:border-[#ffab00]/60 rounded-xl flex flex-col items-center justify-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-[#ffab00] transition-all bg-gray-50/40 dark:bg-transparent"
                    >
                      <Paperclip className="w-4.5 h-4.5 shrink-0 text-[#ffab00]" />
                      <span className="truncate max-w-[280px]">
                        {fileName ? fileName : "Klik untuk Pilih File..."}
                      </span>
                      <p className="text-[9px] text-gray-400 dark:text-gray-500 font-normal">Mendukung: PDF, Word, PNG, JPG (Maks. 5MB)</p>
                    </label>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800/60 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-xl text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#ffab00] hover:bg-[#e09600] active:scale-98 text-white text-xs font-bold rounded-xl shadow-md shadow-[#ffab00]/10"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Buat Tugas
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Grading & Upload Manual Submission Modal */}
      <AnimatePresence>
        {gradingSubmission && selectedAssignment && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setGradingSubmission(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden z-10 flex flex-col"
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800/60 flex justify-between items-center bg-gray-50/50 dark:bg-[#1a1a26]">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4.5 h-4.5 text-[#ffab00]" />
                  <span className="font-bold text-gray-800 dark:text-gray-100 text-sm">Kelola Tugas: {gradingSubmission.studentName}</span>
                </div>
                <button onClick={() => setGradingSubmission(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer">
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={(e) => { e.preventDefault(); if (canEdit) handleSaveGrading(e); else setGradingSubmission(null); }} className="p-5 space-y-4">
                {/* Status Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Status Pengumpulan <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={!canEdit}
                    value={submStatus}
                    onChange={(e) => setSubmStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs font-semibold disabled:opacity-75 disabled:cursor-not-allowed"
                  >
                    <option value="Belum Selesai">❌ Belum Selesai</option>
                    <option value="Diserahkan">📥 Diserahkan</option>
                    <option value="Dinilai">✅ Dinilai (Siap Beri Skor)</option>
                  </select>
                </div>

                {/* File Upload/Input for Student Submission */}
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 block">
                    Berkas Tugas Siswa
                  </label>
                  
                  {!canEdit ? (
                    submFileName ? (
                      <div className="p-3 bg-gray-50 dark:bg-[#151521] border border-gray-100 dark:border-gray-800 rounded-xl flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <span className="truncate max-w-[240px] font-mono">{submFileName}</span>
                        {submFileUrl && (
                          <a href={submFileUrl} download={submFileName} className="text-[#ffab00] hover:underline flex items-center gap-1 text-[10px] shrink-0 font-bold">
                            <Download className="w-3.5 h-3.5" /> UNDUH
                          </a>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-gray-500 italic block">Tidak ada berkas terlampir.</span>
                    )
                  ) : (
                    <div className="relative">
                      <input
                        type="file"
                        id="subm-file-input"
                        onChange={handleStudentFileUpload}
                        className="hidden"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                      />
                      
                      <label
                        htmlFor="subm-file-input"
                        className="w-full h-18 border border-dashed border-gray-200 dark:border-gray-800 hover:border-[#ffab00] rounded-xl flex items-center justify-center gap-2 cursor-pointer text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-[#ffab00] bg-gray-50/50 dark:bg-transparent"
                      >
                        <UploadCloud className="w-4.5 h-4.5 text-[#ffab00]" />
                        <span className="truncate max-w-[220px]">
                          {submFileName ? submFileName : "Pilih File Tugas Siswa..."}
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Score Input (Active only when status is 'Dinilai') */}
                {submStatus === 'Dinilai' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-emerald-500" />
                        Skor Siswa
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={selectedAssignment.maxScore}
                        required
                        disabled={!canEdit}
                        value={submScore}
                        onChange={(e) => setSubmScore(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-emerald-500 dark:text-gray-100 text-xs font-mono font-bold disabled:opacity-75 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                        Skor Maksimal
                      </label>
                      <input
                        type="text"
                        disabled
                        value={selectedAssignment.maxScore}
                        className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-mono text-gray-400 cursor-not-allowed"
                      />
                    </div>
                  </div>
                )}

                {/* Feedback Comment */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Catatan Guru / Umpan Balik
                  </label>
                  <textarea
                    disabled={!canEdit}
                    value={submFeedback}
                    onChange={(e) => setSubmFeedback(e.target.value)}
                    rows={2}
                    placeholder={canEdit ? "Masukkan ulasan atau bimbingan perbaikan untuk siswa..." : "Tidak ada catatan."}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs resize-none disabled:opacity-75 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800/60 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setGradingSubmission(null)}
                    className="px-3.5 py-1.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {canEdit ? 'Batal' : 'Tutup'}
                  </button>
                  {canEdit && (
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/10 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      Simpan Nilai
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 overflow-hidden text-center z-10"
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-red-500 dark:text-red-400 mb-4">
                <Trash2 className="w-5 h-5" />
              </div>

              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mb-2">
                Hapus Tugas Siswa?
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 leading-relaxed">
                Apakah Anda yakin ingin menghapus penugasan ini? Seluruh data pengerjaan dan skor siswa yang terkait akan hilang selamanya.
              </p>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 py-2 rounded-xl bg-red-500 hover:bg-red-600 active:scale-98 text-white text-xs font-bold shadow-md shadow-red-500/15 transition-all cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete All Modal */}
      <AnimatePresence>
        {showDeleteAllModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteAllModal(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 overflow-hidden text-center z-10"
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-red-500 dark:text-red-400 mb-4">
                <Trash2 className="w-5 h-5" />
              </div>

              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mb-2">
                Hapus Seluruh Tugas?
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 leading-relaxed">
                Apakah Anda yakin ingin menghapus <strong>SEMUA tugas siswa</strong> di seluruh portal? Seluruh data penyerahan, lampiran file, dan nilai siswa akan dibersihkan secara permanen.
              </p>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowDeleteAllModal(false)}
                  className="flex-1 py-2 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteAll}
                  className="flex-1 py-2 rounded-xl bg-red-500 hover:bg-red-600 active:scale-98 text-white text-xs font-bold shadow-md shadow-red-500/15 transition-all cursor-pointer"
                >
                  Ya, Hapus Semua
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
