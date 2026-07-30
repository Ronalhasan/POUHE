/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Search, Save, AlertCircle, FileSpreadsheet, Printer, Edit3, Check, X, Copy, ExternalLink, HelpCircle, Paperclip, Upload, FileText } from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { Student, SchoolClass, Subject, Grade } from '../types';
import WatermarkOverlay from './WatermarkOverlay';
import { exportHtmlToWord } from '../lib/wordExport';

interface GradeViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
  studentNis?: string | null;
}

export default function GradeView({ userRole = 'teacher', studentNis = null }: GradeViewProps) {
  const canInputScore = userRole === 'teacher' || userRole === 'admin';
  const email = dbInstance.getCurrentUserEmail();

  const allowedSubjects = userRole === 'teacher' ? dbInstance.getAllowedSubjectsForTeacher(email) : dbInstance.getSubjects();
  const allowedClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(email) : dbInstance.getClasses();

  const [subjects, setSubjects] = useState<Subject[]>(allowedSubjects);
  const [classes, setClasses] = useState<SchoolClass[]>(allowedClasses);
  const [grades, setGrades] = useState<Grade[]>(dbInstance.getGrades());
  const [students, setStudents] = useState<Student[]>(dbInstance.getStudents());

  // Print helper states
  const [showPrintGuide, setShowPrintGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Filters
  const [selectedClass, setSelectedClass] = useState(() => {
    if (userRole === 'student' && studentNis) {
      const currentStudent = dbInstance.getStudents().find(s => s.nis === studentNis);
      if (currentStudent) return currentStudent.classId;
    }
    const freshEmail = dbInstance.getCurrentUserEmail();
    const defaultClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();
    return defaultClasses[0]?.id || '';
  });
  const [selectedSubject, setSelectedSubject] = useState(() => {
    const freshEmail = dbInstance.getCurrentUserEmail();
    const defaultClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();
    const initialClassId = defaultClasses[0]?.id || '';
    return dbInstance.getTeachingSubjectIdForClass(initialClassId, freshEmail);
  });
  const [search, setSearch] = useState('');

  // Editing Row States (spreadsheets style)
  const [editingNis, setEditingNis] = useState<string | null>(null);
  const [tugas, setTugas] = useState(0);
  const [harian, setHarian] = useState(0);
  const [pts, setPts] = useState(0);
  const [pas, setPas] = useState(0);
  const [tempFileName, setTempFileName] = useState('');
  const [tempFileUrl, setTempFileUrl] = useState('');

  // Sync state if databases change
  useEffect(() => {
    setGrades(dbInstance.getGrades());
    setStudents(dbInstance.getStudents());
  }, [selectedSubject, selectedClass]);

  const [primaryKepsek, setPrimaryKepsek] = useState(() => dbInstance.getPrimaryKepsek());

  // Sync state with Supabase in real-time
  useEffect(() => {
    const handleSync = () => {
      const freshEmail = dbInstance.getCurrentUserEmail();
      const freshAllowedSubjects = userRole === 'teacher' ? dbInstance.getAllowedSubjectsForTeacher(freshEmail) : dbInstance.getSubjects();
      const freshAllowedClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();

      setSubjects(freshAllowedSubjects);
      setClasses(freshAllowedClasses);
      setGrades(dbInstance.getGrades());
      setStudents(dbInstance.getStudents());
      setPrimaryKepsek(dbInstance.getPrimaryKepsek());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    window.addEventListener('guruku_accounts_updated', handleSync);
    window.addEventListener('guruku_profile_updated', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
      window.removeEventListener('guruku_accounts_updated', handleSync);
      window.removeEventListener('guruku_profile_updated', handleSync);
    };
  }, [userRole]);

  // Students belonging to selected class
  const classStudents = students.filter(s => s.classId === selectedClass);

  const filteredClassStudents = classStudents.filter(s => 
    s.fullName.toLowerCase().includes(search.toLowerCase()) || 
    s.nis.includes(search)
  );

  const getStudentGrade = (nis: string) => {
    return grades.find(g => 
      g.studentNis === nis && 
      g.subjectId === selectedSubject && 
      g.classId === selectedClass
    );
  };

  const handleEditClick = (nis: string) => {
    const existing = getStudentGrade(nis);
    setEditingNis(nis);
    if (existing) {
      setTugas(existing.assignmentScore);
      setHarian(existing.dailyScore);
      setPts(existing.ptsScore);
      setPas(existing.pasScore);
      setTempFileName(existing.assignmentFileName || '');
      setTempFileUrl(existing.assignmentFileUrl || '');
    } else {
      setTugas(0);
      setHarian(0);
      setPts(0);
      setPas(0);
      setTempFileName('');
      setTempFileUrl('');
    }
  };

  const handleAttachmentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        alert('Tipe file tidak valid! Hanya mendukung PDF, JPG, JPEG, dan PNG.');
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        alert('Ukuran file maksimal adalah 3 MB!');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setTempFileName(file.name);
          setTempFileUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveRow = (nis: string) => {
    if (tugas < 0 || tugas > 100 || harian < 0 || harian > 100 || pts < 0 || pts > 100 || pas < 0 || pas > 100) {
      alert('Nilai harus berada di rentang 0 - 100!');
      return;
    }

    const existingGrade = getStudentGrade(nis);
    dbInstance.saveGrade({
      id: existingGrade?.id,
      studentNis: nis,
      classId: selectedClass,
      subjectId: selectedSubject,
      assignmentScore: Number(tugas),
      dailyScore: Number(harian),
      ptsScore: Number(pts),
      pasScore: Number(pas),
      assignmentFileName: tempFileName || undefined,
      assignmentFileUrl: tempFileUrl || undefined
    });

    setGrades(dbInstance.getGrades());
    setEditingNis(null);
  };

  // --- Export Excel (CSV) ---
  const handleExportCSV = () => {
    const sub = subjects.find(s => s.id === selectedSubject);
    const cls = classes.find(c => c.id === selectedClass);
    if (!sub || !cls) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `REKAP NILAI SISWA\r\n`;
    csvContent += `Mata Pelajaran: ${sub.name} (${sub.code})\r\n`;
    csvContent += `Kelas: ${cls.name}\r\n`;
    csvContent += `Tahun Ajaran: ${cls.academicYear}\r\n\r\n`;
    csvContent += "NIS,Nama Siswa,Nilai Tugas (20%),Nilai Harian (30%),Nilai PTS (20%),Nilai PAS (30%),Nilai Akhir,Predikat\r\n";

    classStudents.forEach(std => {
      const g = getStudentGrade(std.nis);
      const tScore = g ? g.assignmentScore : 0;
      const hScore = g ? g.dailyScore : 0;
      const ptsScore = g ? g.ptsScore : 0;
      const pasScore = g ? g.pasScore : 0;
      const fScore = g ? g.finalScore : 0;
      const pred = g ? g.predicate : '-';
      csvContent += `${std.nis},"${std.fullName}",${tScore},${hScore},${ptsScore},${pasScore},${fScore},${pred}\r\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Rekap_Nilai_${sub.code}_${cls.name.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Print Layout ---
  const handlePrint = () => {
    const isInIframe = (() => {
      try {
        return window.self !== window.top;
      } catch (e) {
        return true;
      }
    })();

    if (isInIframe) {
      setShowPrintGuide(true);
    } else {
      window.focus();
      window.print();
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const triggerDirectPrint = () => {
    setShowPrintGuide(false);
    setTimeout(() => {
      window.focus();
      window.print();
    }, 300);
  };

  const getPredicateBadgeClass = (p: string | undefined) => {
    if (!p) return 'bg-gray-100 text-gray-400';
    switch (p) {
      case 'A': return 'bg-green-100 text-green-700 font-bold';
      case 'B': return 'bg-[#696cff]/15 text-[#696cff] font-bold';
      case 'C': return 'bg-[#ffab00]/15 text-[#ffab00] font-bold';
      case 'D': return 'bg-orange-100 text-orange-700 font-bold';
      default: return 'bg-red-100 text-red-700 font-bold';
    }
  };

  if (userRole === 'student' || userRole === 'parent') {
    const activeStudent = studentNis 
      ? students.find(s => s.nis === studentNis) 
      : students.find(s => s.nis === '10201') || students[0];

    const studentClass = classes.find(c => c.id === activeStudent?.classId);

    return (
      <div className="space-y-6">
        {/* Personal Card Header */}
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-[#696cff]/10 text-[#696cff] border border-[#696cff]/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
                Rapor Nilai Digital
              </span>
              <span className="text-xs text-gray-400 font-mono font-semibold">NIS: {activeStudent?.nis || '-'}</span>
            </div>
            <h1 className="text-xl font-extrabold text-gray-800 dark:text-gray-100 mt-2">
              {activeStudent?.fullName || 'Siswa'}
            </h1>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Kelas: <span className="font-bold text-[#696cff]">{studentClass?.name || 'Belum Ditentukan'}</span> &bull; Tahun Ajaran: {studentClass?.academicYear || '-'}
            </p>
          </div>
          <button
            onClick={() => {
              window.focus();
              window.print();
            }}
            className="px-4 py-2 bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all shadow-md shadow-[#696cff]/20 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak Rapor Nilai
          </button>
        </div>

        {/* Subjects list & scores */}
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl overflow-hidden shadow-sm relative">
          <WatermarkOverlay logoSize="w-80 h-80 md:w-[450px] md:h-[450px]" opacity="opacity-[0.10] print:opacity-[0.14] dark:opacity-[0.05]" />
          <div className="relative z-10">
          <div className="p-5 border-b border-gray-50 dark:border-gray-800/60 bg-gray-50/50 dark:bg-[#1a1a26]">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500 flex items-center gap-2">
              <Award className="w-4.5 h-4.5 text-[#696cff]" />
              Daftar Nilai Semua Mata Pelajaran
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800/60 text-gray-400 dark:text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Mata Pelajaran</th>
                  <th className="py-3.5 px-6 text-center">Tugas (20%)</th>
                  <th className="py-3.5 px-6 text-center">Harian (30%)</th>
                  <th className="py-3.5 px-6 text-center">PTS (20%)</th>
                  <th className="py-3.5 px-6 text-center">PAS (30%)</th>
                  <th className="py-3.5 px-6 text-center">Nilai Akhir</th>
                  <th className="py-3.5 px-6 text-center">Predikat</th>
                  <th className="py-3.5 px-6 text-center">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-xs">
                {subjects.map((sub) => {
                  const grade = grades.find(g => g.studentNis === (activeStudent?.nis || '') && g.subjectId === sub.id);
                  const finalScore = grade ? grade.finalScore : null;
                  const pred = grade ? grade.predicate : '-';
                  const isPassed = finalScore !== null ? finalScore >= 70 : null;

                  return (
                    <tr key={sub.id} className="hover:bg-gray-50/40 dark:hover:bg-gray-800/10 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-semibold text-gray-800 dark:text-gray-200">{sub.name}</div>
                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">{sub.code}</div>
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-gray-600 dark:text-gray-400">
                        {grade ? grade.assignmentScore : '-'}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-gray-600 dark:text-gray-400">
                        {grade ? grade.dailyScore : '-'}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-gray-600 dark:text-gray-400">
                        {grade ? grade.ptsScore : '-'}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-gray-600 dark:text-gray-400">
                        {grade ? grade.pasScore : '-'}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-extrabold text-gray-800 dark:text-gray-100">
                        {finalScore !== null ? finalScore : '-'}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${getPredicateBadgeClass(pred)}`}>
                          {pred}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        {isPassed === null ? (
                          <span className="text-gray-400 dark:text-gray-500 italic">Belum Lengkap</span>
                        ) : isPassed ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Tuntas (Lulus)</span>
                        ) : (
                          <span className="text-red-500 dark:text-red-400 font-semibold">Perlu Remedial</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="grade-export-container" className="space-y-6 print:space-y-4">
      
      {/* Header and Quick Filters */}
      <div className="flex flex-wrap justify-between items-center gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Award className="w-6 h-6 text-[#696cff]" />
            Input & Rekap Nilai Siswa
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Isi komponen nilai tugas, harian, PTS, dan PAS. Nilai Akhir dan Predikat terhitung otomatis.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              const el = document.getElementById('grade-export-container') || document.body;
              const selectedClassObj = classes.find(c => c.id === selectedClass);
              const selectedSubjectObj = subjects.find(s => s.id === selectedSubject);
              exportHtmlToWord(el, `Rekap_Nilai_${selectedSubjectObj?.name || 'Mapel'}_${selectedClassObj?.name || 'Kelas'}.doc`, 'Rekapitulasi Nilai Akademik Siswa');
            }}
            disabled={classStudents.length === 0}
            className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            title="Unduh Rekap Nilai dalam Format Dokumen Word (.doc)"
          >
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Unduh Word (.doc)</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={classStudents.length === 0}
            className="px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-600" />
            Export Excel
          </button>
          <button
            onClick={handlePrint}
            disabled={classStudents.length === 0}
            className="px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <Printer className="w-4 h-4 text-blue-500" />
            Cetak PDF / Print
          </button>
        </div>
      </div>

      {/* Interactive Filters Panel */}
      <div className="p-5 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs flex flex-wrap gap-4 items-center print:hidden">
        <div className="flex-1 min-w-[200px] space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Pilih Mata Pelajaran</label>
          <select
            value={selectedSubject}
            onChange={(e) => {
              const newSub = e.target.value;
              setSelectedSubject(newSub);
              setEditingNis(null);
              if (userRole === 'teacher' && !dbInstance.isCombinationAllowedForTeacher(email, newSub, selectedClass)) {
                const matched = classes.find(c => dbInstance.isCombinationAllowedForTeacher(email, newSub, c.id));
                if (matched) {
                  setSelectedClass(matched.id);
                }
              }
            }}
            className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors cursor-pointer font-semibold"
          >
            {dbInstance.getSubjectsForClass(selectedClass, email).map(s => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[200px] space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Pilih Kelas</label>
          <select
            value={selectedClass}
            onChange={(e) => {
              const newClassId = e.target.value;
              setSelectedClass(newClassId);
              setEditingNis(null);
              const autoSubId = dbInstance.getTeachingSubjectIdForClass(newClassId, email);
              setSelectedSubject(autoSubId);
            }}
            className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors cursor-pointer font-semibold"
          >
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[200px] space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Cari Nama Siswa</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ketik NIS atau nama lengkap..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
            />
          </div>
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
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 underline">REKAPITULASI NILAI AKADEMIK SISWA</h3>
          <div className="flex justify-center gap-6 mt-1 text-xs text-gray-800">
            <span><strong>Mata Pelajaran:</strong> {subjects.find(s => s.id === selectedSubject)?.name || '-'}</span>
            <span><strong>Kelas:</strong> {classes.find(c => c.id === selectedClass)?.name || '-'}</span>
            <span><strong>Tahun Ajaran:</strong> {classes.find(c => c.id === selectedClass)?.academicYear || '-'}</span>
            <span><strong>Tanggal Cetak:</strong> {new Date().toLocaleDateString('id-ID')}</span>
          </div>
        </div>
      </div>

      {/* Spreadsheet / Grades List Container */}
      <div className="bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs overflow-hidden print:border-0 print:shadow-none relative">
        <WatermarkOverlay logoSize="w-80 h-80 md:w-[450px] md:h-[450px]" opacity="opacity-[0.10] print:opacity-[0.14] dark:opacity-[0.05]" />
        <div className="relative z-10">
        
        {filteredClassStudents.length === 0 ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center print:hidden">
            <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
            <p className="text-sm font-medium">Tidak ada siswa terdaftar di kelas ini atau tidak cocok dengan filter pencarian.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider print:bg-gray-100 print:text-gray-800">
                  <th className="py-4 px-6 w-20">NIS</th>
                  <th className="py-4 px-6">Nama Lengkap Siswa</th>
                  <th className="py-4 px-6 text-center w-28">Tugas (20%)</th>
                  <th className="py-4 px-6 text-center w-28">File Tugas</th>
                  <th className="py-4 px-6 text-center w-28">Harian (30%)</th>
                  <th className="py-4 px-6 text-center w-28">PTS (20%)</th>
                  <th className="py-4 px-6 text-center w-28">PAS (30%)</th>
                  <th className="py-4 px-6 text-center w-28">Nilai Akhir</th>
                  <th className="py-4 px-6 text-center w-24">Predikat</th>
                  {canInputScore && <th className="py-4 px-6 text-right w-24 print:hidden">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                {filteredClassStudents.map((std) => {
                  const grade = getStudentGrade(std.nis);
                  const isEditing = editingNis === std.nis;

                  return (
                    <tr key={std.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                      {/* NIS */}
                      <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-700 dark:text-gray-400">
                        {std.nis}
                      </td>

                      {/* Full Name */}
                      <td className="py-4 px-6 font-semibold text-gray-800 dark:text-gray-200">
                        {std.fullName}
                      </td>

                      {/* Score Input: Tugas */}
                      <td className="py-3 px-6 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={tugas}
                            onChange={(e) => setTugas(Math.max(0, Math.min(100, Number(e.target.value))))}
                            className="w-20 px-2 py-1 bg-white dark:bg-[#151521] border border-[#696cff] rounded text-center text-sm font-semibold text-gray-800 dark:text-gray-100"
                          />
                        ) : (
                          <span className="font-mono font-semibold text-gray-600 dark:text-gray-400">
                            {grade ? grade.assignmentScore : '-'}
                          </span>
                        )}
                      </td>

                      {/* File Tugas Attachment */}
                      <td className="py-3 px-6 text-center">
                        {isEditing ? (
                          <div className="flex flex-col items-center gap-1.5 justify-center">
                            <input
                              type="file"
                              id={`grade-file-${std.nis}`}
                              accept=".pdf,image/png,image/jpeg,image/jpg"
                              onChange={handleAttachmentChange}
                              className="hidden"
                            />
                            {tempFileName ? (
                              <div className="flex flex-col items-center gap-0.5">
                                <span className="text-[10px] text-gray-500 max-w-[100px] truncate font-medium" title={tempFileName}>
                                  {tempFileName}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTempFileName('');
                                    setTempFileUrl('');
                                  }}
                                  className="text-[10px] text-red-500 hover:text-red-700 font-semibold"
                                >
                                  Hapus File
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => document.getElementById(`grade-file-${std.nis}`)?.click()}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:border-[#696cff] dark:hover:border-[#696cff] rounded-lg text-[10px] font-bold transition-colors"
                              >
                                <Upload className="w-3 h-3 text-[#696cff]" />
                                Upload
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="flex justify-center">
                            {grade && grade.assignmentFileName ? (
                              <a
                                href={grade.assignmentFileUrl}
                                download={grade.assignmentFileName}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#696cff]/10 text-[#696cff] dark:bg-[#696cff]/20 dark:text-[#8592ff] border border-[#696cff]/20 rounded-lg text-[11px] font-semibold hover:bg-[#696cff]/20 transition-all"
                                title="Unduh / Lihat Tugas"
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                                <span className="max-w-[80px] truncate" title={grade.assignmentFileName}>
                                  {grade.assignmentFileName}
                                </span>
                              </a>
                            ) : (
                              <span className="text-gray-400 font-mono text-xs">-</span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Score Input: Harian */}
                      <td className="py-3 px-6 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={harian}
                            onChange={(e) => setHarian(Math.max(0, Math.min(100, Number(e.target.value))))}
                            className="w-20 px-2 py-1 bg-white dark:bg-[#151521] border border-[#696cff] rounded text-center text-sm font-semibold text-gray-800 dark:text-gray-100"
                          />
                        ) : (
                          <span className="font-mono font-semibold text-gray-600 dark:text-gray-400">
                            {grade ? grade.dailyScore : '-'}
                          </span>
                        )}
                      </td>

                      {/* Score Input: PTS */}
                      <td className="py-3 px-6 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={pts}
                            onChange={(e) => setPts(Math.max(0, Math.min(100, Number(e.target.value))))}
                            className="w-20 px-2 py-1 bg-white dark:bg-[#151521] border border-[#696cff] rounded text-center text-sm font-semibold text-gray-800 dark:text-gray-100"
                          />
                        ) : (
                          <span className="font-mono font-semibold text-gray-600 dark:text-gray-400">
                            {grade ? grade.ptsScore : '-'}
                          </span>
                        )}
                      </td>

                      {/* Score Input: PAS */}
                      <td className="py-3 px-6 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={pas}
                            onChange={(e) => setPas(Math.max(0, Math.min(100, Number(e.target.value))))}
                            className="w-20 px-2 py-1 bg-white dark:bg-[#151521] border border-[#696cff] rounded text-center text-sm font-semibold text-gray-800 dark:text-gray-100"
                          />
                        ) : (
                          <span className="font-mono font-semibold text-gray-600 dark:text-gray-400">
                            {grade ? grade.pasScore : '-'}
                          </span>
                        )}
                      </td>

                      {/* Final Score */}
                      <td className="py-4 px-6 text-center">
                        <span className="font-mono font-extrabold text-[#696cff]">
                          {grade ? grade.finalScore.toFixed(1) : '-'}
                        </span>
                      </td>

                      {/* Predicate */}
                      <td className="py-4 px-6 text-center">
                        <span className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono ${getPredicateBadgeClass(grade?.predicate)}`}>
                          {grade ? grade.predicate : '-'}
                        </span>
                      </td>

                      {/* Aksi / Action */}
                      {canInputScore && (
                        <td className="py-4 px-6 text-right print:hidden">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleSaveRow(std.nis)}
                                className="p-1.5 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 rounded-lg border border-green-200 dark:border-green-900/30 hover:bg-green-100 transition-colors"
                                title="Simpan Nilai"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingNis(null)}
                                className="p-1.5 bg-red-50 dark:bg-red-950/20 text-red-500 dark:text-red-400 rounded-lg border border-red-200 dark:border-red-900/30 hover:bg-red-100 transition-colors"
                                title="Batal"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleEditClick(std.nis)}
                              className="p-1.5 rounded-lg border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60 text-gray-500 dark:text-gray-400 hover:text-[#696cff] transition-all flex items-center gap-1.5 ml-auto text-xs font-semibold"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Input Nilai</span>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </div>

      {/* Signature Footer for Print */}
      <div className="hidden print:flex justify-between items-end mt-8 pt-4 text-xs text-black border-t border-gray-300">
        <div className="text-center min-w-[200px]">
          <p className="mb-12">Mengetahui,<br/><strong>Kepala Sekolah</strong></p>
          <p className="font-bold underline uppercase">{primaryKepsek?.name || 'Haris Saleh, M.Pd'}</p>
          <p className="text-[10px]">NIP. {primaryKepsek?.nip || '196712031991031002'}</p>
        </div>
        <div className="text-center min-w-[200px]">
          <p className="mb-12">Popayato, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/><strong>Guru Mata Pelajaran</strong></p>
          <p className="font-bold underline uppercase">{dbInstance.getProfile().name || '....................................'}</p>
          <p className="text-[10px]">NIP. {dbInstance.getProfile().nip || '....................................'}</p>
        </div>
      </div>

      {/* Grading Guide Banner (Print hidden) */}
      <div className="p-4 bg-blue-50/50 dark:bg-[#151521] border border-blue-100 dark:border-gray-800 rounded-2xl flex items-start gap-3 text-xs text-blue-700 dark:text-blue-400 print:hidden">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Informasi Rumus Kriteria Penilaian:</p>
          <p className="leading-relaxed text-gray-500 dark:text-gray-400">
            Nilai Akhir dihitung otomatis: <span className="font-mono text-gray-700 dark:text-gray-300 font-semibold">(Tugas * 20%) + (Harian * 30%) + (PTS * 20%) + (PAS * 30%)</span>.
            <br />
            Konversi Predikat: <span className="font-semibold text-gray-700 dark:text-gray-300">A</span> (&gt;=85), <span className="font-semibold text-[#696cff]">B</span> (&gt;=75), <span className="font-semibold text-[#ffab00]">C</span> (&gt;=60), <span className="font-semibold text-orange-600">D</span> (&gt;=45), <span className="font-semibold text-red-600">E</span> (&lt;45).
          </p>
        </div>
      </div>

      {/* Print Guide Modal */}
      <AnimatePresence>
        {showPrintGuide && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPrintGuide(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-500">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    Panduan Cetak PDF ({dbInstance.getAppName().split(' ')[0]})
                  </h3>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">
                    Cara mencetak berkas dengan rapi & lengkap
                  </p>
                </div>
              </div>

              <div className="space-y-3.5 my-5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-gray-50/50 dark:bg-[#151521]/60 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                <p className="font-semibold text-gray-700 dark:text-gray-200">
                  Karena kebijakan keamanan browser pada editor (iframe), pencetakan langsung dapat terpotong atau terhalang. Selesaikan dengan 2 langkah mudah ini:
                </p>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#696cff]/10 text-[#696cff] flex items-center justify-center font-bold text-[10px]">1</span>
                    <p>
                      Klik tombol <strong>'Buka di tab baru'</strong> <span className="inline-block translate-y-0.5">↗️</span> di ujung kanan atas layar untuk membuka aplikasi secara penuh di tab baru browser Anda.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#696cff]/10 text-[#696cff] flex items-center justify-center font-bold text-[10px]">2</span>
                    <p>
                      Di tab baru tersebut, klik kembali tombol <strong>'Cetak'</strong> ini, lalu pilih <strong>'Simpan sebagai PDF' (Save as PDF)</strong> pada opsi printer browser Anda.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all active:scale-[0.98]"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-green-500" />
                      <span>Tautan Berhasil Disalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin Link Aplikasi (Alternatif)</span>
                    </>
                  )}
                </button>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={triggerDirectPrint}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-dashed border-gray-200 dark:border-gray-800 text-[11px] font-semibold text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-all"
                  >
                    Tetap Cetak Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintGuide(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[#696cff] hover:bg-[#5f61e6] text-white text-xs font-bold transition-all shadow-md shadow-[#696cff]/10 active:scale-[0.98]"
                  >
                    Mengerti & Tutup
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
