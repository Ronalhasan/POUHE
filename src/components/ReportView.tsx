/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileSpreadsheet, 
  Printer, 
  Award, 
  CalendarCheck, 
  ClipboardList, 
  Search, 
  AlertCircle, 
  Filter,
  Calendar,
  CheckCircle,
  TrendingUp,
  BarChart2,
  Copy,
  ExternalLink,
  HelpCircle,
  Check,
  FileText
} from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { Student, SchoolClass, Subject } from '../types';
import WatermarkOverlay from './WatermarkOverlay';
import { exportHtmlToWord } from '../lib/wordExport';

export default function ReportView() {
  const [subjects, setSubjects] = useState<Subject[]>(dbInstance.getSubjects());
  const [classes, setClasses] = useState<SchoolClass[]>(dbInstance.getClasses());
  const [students, setStudents] = useState<Student[]>(dbInstance.getStudents());
  const [grades, setGrades] = useState(() => dbInstance.getGrades());
  const [attendance, setAttendance] = useState(() => dbInstance.getAttendance());
  const [journals, setJournals] = useState(() => dbInstance.getJournals());

  // Print helper states
  const [showPrintGuide, setShowPrintGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Report Sub-tabs: 'nilai' | 'absensi' | 'jurnal'
  const [activeSubTab, setActiveSubTab] = useState<'nilai' | 'absensi' | 'jurnal'>('nilai');

  const [primaryKepsek, setPrimaryKepsek] = useState(() => dbInstance.getPrimaryKepsek());

  // Sync state with Supabase in real-time
  React.useEffect(() => {
    const handleSync = () => {
      setSubjects(dbInstance.getSubjects());
      setClasses(dbInstance.getClasses());
      setStudents(dbInstance.getStudents());
      setGrades(dbInstance.getGrades());
      setAttendance(dbInstance.getAttendance());
      setJournals(dbInstance.getJournals());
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
  }, []);

  // Filters
  const [selectedSubject, setSelectedSubject] = useState(subjects[0]?.id || '');
  const [selectedClass, setSelectedClass] = useState(classes[0]?.id || '');
  
  // Date range filters (Default: past 30 days)
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [searchQuery, setSearchQuery] = useState('');

  // 1. Data Processing: Grade Report
  const classStudents = students.filter(s => s.classId === selectedClass);
  const getStudentGrade = (nis: string) => {
    return grades.find(g => g.studentNis === nis && g.subjectId === selectedSubject && g.classId === selectedClass);
  };

  const processedGradesData = classStudents.map(std => {
    const g = getStudentGrade(std.nis);
    return {
      nis: std.nis,
      fullName: std.fullName,
      finalScore: g ? g.finalScore : 0,
      predicate: g ? g.predicate : '-',
      hasGrade: !!g
    };
  }).filter(std => std.fullName.toLowerCase().includes(searchQuery.toLowerCase()));

  const averageFinalScore = processedGradesData.filter(d => d.hasGrade).reduce((sum, current) => sum + current.finalScore, 0) / (processedGradesData.filter(d => d.hasGrade).length || 1);

  // 2. Data Processing: Attendance Report
  const rangeAttendance = attendance.filter(a => 
    a.classId === selectedClass && 
    a.subjectId === selectedSubject &&
    a.date >= startDate && 
    a.date <= endDate
  );
  const teacherMeetingsCount = Array.from(new Set(rangeAttendance.map(a => a.date))).length;

  const processedAttendanceData = classStudents.map(std => {
    const logs = rangeAttendance.filter(a => a.studentNis === std.nis);

    const stats = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 };
    logs.forEach(l => {
      if (stats[l.status] !== undefined) stats[l.status]++;
    });

    const hadirPct = teacherMeetingsCount > 0 ? Math.round((stats.Hadir / teacherMeetingsCount) * 100) : 100;

    return {
      nis: std.nis,
      fullName: std.fullName,
      stats,
      totalLogs: teacherMeetingsCount,
      hadirPct
    };
  }).filter(std => std.fullName.toLowerCase().includes(searchQuery.toLowerCase()));

  // 3. Data Processing: Teaching Journal Report
  const processedJournalsData = journals.filter(j => {
    const matchSubject = !selectedSubject || j.subjectId === selectedSubject;
    const matchClass = !selectedClass || j.classId === selectedClass;
    const matchDate = j.date >= startDate && j.date <= endDate;
    const matchSearch = !searchQuery || j.topic.toLowerCase().includes(searchQuery.toLowerCase()) || j.notes.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSubject && matchClass && matchDate && matchSearch;
  });

  // --- Exports (CSV/Excel representation) ---
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    const sub = subjects.find(s => s.id === selectedSubject);
    const cls = classes.find(c => c.id === selectedClass);

    if (activeSubTab === 'nilai') {
      csvContent += `LAPORAN NILAI PER MATA PELAJARAN\r\n`;
      csvContent += `Mata Pelajaran: ${sub?.name || ''}\r\n`;
      csvContent += `Kelas: ${cls?.name || ''}\r\n\r\n`;
      csvContent += "NIS,Nama Siswa,Nilai Akhir,Predikat\r\n";
      processedGradesData.forEach(d => {
        csvContent += `${d.nis},"${d.fullName}",${d.finalScore},${d.predicate}\r\n`;
      });
    } else if (activeSubTab === 'absensi') {
      csvContent += `LAPORAN ABSENSI KEHADIRAN\r\n`;
      csvContent += `Kelas: ${cls?.name || ''}\r\n`;
      csvContent += `Periode: ${startDate} s.d ${endDate}\r\n\r\n`;
      csvContent += "NIS,Nama Siswa,Total Hadir,Total Izin,Total Sakit,Total Alfa,Persentase Hadir (%)\r\n";
      processedAttendanceData.forEach(d => {
        csvContent += `${d.nis},"${d.fullName}",${d.stats.Hadir},${d.stats.Izin},${d.stats.Sakit},${d.stats.Alfa},${d.hadirPct}\r\n`;
      });
    } else {
      csvContent += `LAPORAN JURNAL MENGAJAR GURU\r\n`;
      csvContent += `Periode: ${startDate} s.d ${endDate}\r\n\r\n`;
      csvContent += "Tanggal,Mata Pelajaran,Kelas,Jam Pelajaran,Materi Pembelajaran,Metode,Siswa Hadir,Catatan Guru\r\n";
      processedJournalsData.forEach(j => {
        const jSub = subjects.find(s => s.id === j.subjectId)?.name || '';
        const jCls = classes.find(c => c.id === j.classId)?.name || '';
        csvContent += `${j.date},"${jSub}","${jCls}","${j.sessionTime}","${j.topic}","${j.method}",${j.attendingCount},"${j.notes}"\r\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_${activeSubTab}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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

  return (
    <div id="report-export-container" className="space-y-6 print:space-y-4">
      
      {/* Header - Print Hidden */}
      <div className="flex flex-wrap justify-between items-center gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-[#71dd37]" />
            Laporan & Rekapitulasi Akademik
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Ekspor rekapitulasi data nilai, absensi, dan jurnal mengajar dalam format PDF siap cetak atau Excel/CSV.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              const el = document.getElementById('report-export-container') || document.body;
              const selectedClassObj = classes.find(c => c.id === selectedClass);
              exportHtmlToWord(el, `Laporan_${activeSubTab}_${selectedClassObj?.name || 'Kelas'}.doc`, 'Laporan Rekapitulasi Akademik');
            }}
            className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all cursor-pointer"
            title="Unduh Laporan dalam Format Dokumen Word (.doc)"
          >
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Unduh Word (.doc)</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-600" />
            Ekspor CSV (Excel)
          </button>
          <button
            onClick={handlePrint}
            className="px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all"
          >
            <Printer className="w-4 h-4 text-blue-500" />
            Cetak PDF / Print
          </button>
        </div>
      </div>

      {/* Sub-Tabs Selector - Print Hidden */}
      <div className="flex bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-1.5 rounded-2xl gap-1.5 max-w-md print:hidden shadow-xs">
        {[
          { id: 'nilai', label: 'Laporan Nilai', icon: Award },
          { id: 'absensi', label: 'Rekap Presensi', icon: CalendarCheck },
          { id: 'jurnal', label: 'Jurnal Mengajar', icon: ClipboardList }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveSubTab(tab.id as any);
                setSearchQuery('');
              }}
              className={`
                flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all
                ${isActive 
                  ? 'bg-[#696cff] text-white shadow-md shadow-[#696cff]/10' 
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/40 hover:text-gray-800'}
              `}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Filter Toolbar - Print Hidden */}
      <div className="p-5 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs space-y-4 print:hidden">
        <h3 className="text-xs font-bold uppercase text-gray-400 dark:text-gray-500 flex items-center gap-1.5">
          <Filter className="w-4 h-4" />
          Filter Kriteria Laporan
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          
          {/* Subject Filter (Hidden for attendance if not selected) */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Mata Pelajaran</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
            >
              {activeSubTab === 'jurnal' && <option value="">Semua Mata Pelajaran</option>}
              {(selectedClass ? dbInstance.getSubjectsForClass(selectedClass) : subjects).map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>

          {/* Class Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Kelas Siswa</label>
            <select
              value={selectedClass}
              onChange={(e) => {
                const newClass = e.target.value;
                setSelectedClass(newClass);
                if (newClass) {
                  const autoSub = dbInstance.getTeachingSubjectIdForClass(newClass);
                  setSelectedSubject(autoSub);
                }
              }}
              className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
            >
              {activeSubTab === 'jurnal' && <option value="">Semua Kelas</option>}
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Date range filters (Visible for attendance & journal reports) */}
          {activeSubTab !== 'nilai' ? (
            <>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Mulai Tanggal</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs focus:outline-none font-semibold focus:border-[#696cff] dark:text-gray-100 font-mono transition-colors"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Hingga Tanggal</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs focus:outline-none font-semibold focus:border-[#696cff] dark:text-gray-100 font-mono transition-colors"
                />
              </div>
            </>
          ) : (
            /* Search box for Grades report */
            <div className="space-y-1 md:col-span-2">
              <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Cari Nama Siswa</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik NIS atau nama siswa..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                />
              </div>
            </div>
          )}

        </div>
      </div>

      {/* --- Print Header Block --- */}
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
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 underline">
            {activeSubTab === 'nilai' && 'LAPORAN REKAPITULASI NILAI PER MATA PELAJARAN'}
            {activeSubTab === 'absensi' && 'LAPORAN REKAPITULASI PRESENSI SISWA'}
            {activeSubTab === 'jurnal' && 'LAPORAN REKAPITULASI JURNAL AGENDA MENGAJAR'}
          </h3>
          <div className="flex justify-center gap-6 mt-1 text-xs text-gray-800">
            <span><strong>Mapel:</strong> {subjects.find(s => s.id === selectedSubject)?.name || 'Semua Mapel'}</span>
            <span><strong>Kelas:</strong> {classes.find(c => c.id === selectedClass)?.name || 'Semua Kelas'}</span>
            <span><strong>Tanggal Cetak:</strong> {new Date().toLocaleDateString('id-ID')}</span>
          </div>
        </div>
      </div>

      {/* --- Dynamic Content Area --- */}

      {/* 1. Laporan Nilai view */}
      {activeSubTab === 'nilai' && (
        <div className="space-y-4">
          {/* Quick Average Widget - Print Hidden */}
          {processedGradesData.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:hidden">
              <div className="p-4 bg-purple-50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30 rounded-2xl flex items-center gap-4">
                <div className="p-3 bg-purple-500 text-white rounded-xl">
                  <BarChart2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider block">Nilai Rata-rata Kelas</span>
                  <span className="text-2xl font-extrabold text-gray-800 dark:text-gray-100 font-mono">{averageFinalScore.toFixed(1)}</span>
                </div>
              </div>

              <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/30 rounded-2xl flex items-center gap-4">
                <div className="p-3 bg-green-500 text-white rounded-xl">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-wider block">Jumlah Nilai Ter-input</span>
                  <span className="text-2xl font-extrabold text-gray-800 dark:text-gray-100 font-mono">
                    {processedGradesData.filter(d => d.hasGrade).length} / {processedGradesData.length} siswa
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs overflow-hidden print:border-0 print:shadow-none relative">
            <WatermarkOverlay logoSize="w-80 h-80 md:w-[450px] md:h-[450px]" opacity="opacity-[0.10] print:opacity-[0.14] dark:opacity-[0.05]" />
            <div className="relative z-10">
            {processedGradesData.length === 0 ? (
              <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center">
                <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
                <p className="text-sm font-medium">Data nilai tidak tersedia. Harap pilih kriteria filter kelas/mapel.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider print:bg-gray-100 print:text-gray-800">
                    <th className="py-4 px-6 w-20">No</th>
                    <th className="py-4 px-6 w-32">NIS</th>
                    <th className="py-4 px-6">Nama Lengkap Siswa</th>
                    <th className="py-4 px-6 text-center w-36">Nilai Akhir</th>
                    <th className="py-4 px-6 text-center w-32">Predikat Kelulusan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                  {processedGradesData.map((d, idx) => (
                    <tr key={d.nis} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                      <td className="py-4 px-6 text-gray-400 font-mono">{idx + 1}</td>
                      <td className="py-4 px-6 text-gray-600 dark:text-gray-400 font-mono font-semibold">{d.nis}</td>
                      <td className="py-4 px-6 text-gray-800 dark:text-gray-100 font-bold">{d.fullName}</td>
                      <td className="py-4 px-6 text-center text-gray-800 dark:text-gray-200 font-extrabold font-mono text-base">
                        {d.hasGrade ? d.finalScore.toFixed(1) : '-'}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className={`px-3 py-1 rounded text-xs font-bold font-mono ${
                          d.predicate === 'A' ? 'bg-green-100 text-green-700' :
                          d.predicate === 'B' ? 'bg-[#696cff]/15 text-[#696cff]' :
                          d.predicate === 'C' ? 'bg-[#ffab00]/15 text-[#ffab00]' :
                          d.predicate === 'D' ? 'bg-orange-100 text-orange-700' :
                          'bg-red-100 text-red-600'
                        }`}>
                          {d.predicate}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Laporan Absensi view */}
      {activeSubTab === 'absensi' && (
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs overflow-hidden print:border-0 print:shadow-none relative">
          <WatermarkOverlay logoSize="w-80 h-80 md:w-[450px] md:h-[450px]" opacity="opacity-[0.10] print:opacity-[0.14] dark:opacity-[0.05]" />
          <div className="relative z-10">
          {processedAttendanceData.length === 0 ? (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center">
              <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
              <p className="text-sm font-medium">Data presensi tidak tersedia. Harap pilih kriteria filter kelas.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider print:bg-gray-100 print:text-gray-800">
                  <th className="py-4 px-6 w-20">NIS</th>
                  <th className="py-4 px-6">Nama Lengkap Siswa</th>
                  <th className="py-4 px-6 text-center w-28 text-green-600">Hadir</th>
                  <th className="py-4 px-6 text-center w-28 text-[#02b3d8]">Izin</th>
                  <th className="py-4 px-6 text-center w-28 text-[#ffab00]">Sakit</th>
                  <th className="py-4 px-6 text-center w-28 text-red-500">Alfa</th>
                  <th className="py-4 px-6 text-center w-36">Rasio Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                {processedAttendanceData.map((d) => (
                  <tr key={d.nis} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                    <td className="py-4 px-6 text-gray-600 dark:text-gray-400 font-mono font-semibold">{d.nis}</td>
                    <td className="py-4 px-6 text-gray-800 dark:text-gray-100 font-bold">{d.fullName}</td>
                    <td className="py-4 px-6 text-center font-bold text-green-600">{d.stats.Hadir}</td>
                    <td className="py-4 px-6 text-center font-bold text-[#02b3d8]">{d.stats.Izin}</td>
                    <td className="py-4 px-6 text-center font-bold text-[#ffab00]">{d.stats.Sakit}</td>
                    <td className="py-4 px-6 text-center font-bold text-red-500">{d.stats.Alfa}</td>
                    <td className="py-4 px-6 text-center font-mono font-extrabold text-gray-800 dark:text-gray-200">
                      <span className={`px-2 py-1 rounded text-xs ${
                        d.hadirPct >= 90 ? 'bg-green-100 text-green-700' :
                        d.hadirPct >= 75 ? 'bg-blue-100 text-blue-700' :
                        'bg-red-100 text-red-600'
                      }`}>
                        {d.hadirPct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          </div>
        </div>
      )}

      {/* 3. Laporan Jurnal Mengajar view */}
      {activeSubTab === 'jurnal' && (
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs overflow-hidden print:border-0 print:shadow-none relative">
          <WatermarkOverlay logoSize="w-80 h-80 md:w-[450px] md:h-[450px]" opacity="opacity-[0.10] print:opacity-[0.14] dark:opacity-[0.05]" />
          <div className="relative z-10">
          {processedJournalsData.length === 0 ? (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center">
              <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
              <p className="text-sm font-medium">Jurnal mengajar tidak tersedia pada kriteria pencarian dan tanggal tersebut.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs md:text-sm">
              <thead>
                <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider print:bg-gray-100 print:text-gray-800">
                  <th className="py-4 px-4 w-28">Tanggal</th>
                  <th className="py-4 px-4 w-32">Kelas & Mapel</th>
                  <th className="py-4 px-4 w-28">Waktu Sesi</th>
                  <th className="py-4 px-4">Materi Pembelajaran</th>
                  <th className="py-4 px-4">Metode Belajar</th>
                  <th className="py-4 px-4 text-center w-20">Siswa</th>
                  <th className="py-4 px-4 max-w-xs">Catatan Hambatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-xs md:text-sm">
                {processedJournalsData.map((j) => {
                  const sub = subjects.find(s => s.id === j.subjectId);
                  const cls = classes.find(c => c.id === j.classId);
                  return (
                    <tr key={j.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors align-top">
                      <td className="py-4 px-4 font-mono font-semibold text-gray-500 dark:text-gray-400">{j.date}</td>
                      <td className="py-4 px-4">
                        <span className="font-bold text-gray-800 dark:text-gray-100 block">{cls ? cls.name : 'N/A'}</span>
                        <span className="text-[10px] font-semibold text-gray-400 block mt-0.5">{sub ? sub.code : 'N/A'}</span>
                      </td>
                      <td className="py-4 px-4 text-gray-600 dark:text-gray-400 font-mono text-[11px]">{j.sessionTime}</td>
                      <td className="py-4 px-4 font-bold text-gray-800 dark:text-gray-200 leading-relaxed">{j.topic}</td>
                      <td className="py-4 px-4 text-gray-600 dark:text-gray-400">{j.method}</td>
                      <td className="py-4 px-4 text-center font-bold text-[#ffab00]">{j.attendingCount}</td>
                      <td className="py-4 px-4 text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed text-xs">
                        {j.notes || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          </div>
        </div>
      )}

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
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[#71dd37] hover:bg-[#64c431] text-white text-xs font-bold transition-all shadow-md shadow-[#71dd37]/10 active:scale-[0.98]"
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
