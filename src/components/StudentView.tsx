/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Edit2, Trash2, Search, X, Users, AlertCircle, Save, Filter, Clock, Check, FileSpreadsheet, Download, Upload, Printer } from 'lucide-react';
import * as XLSX from 'xlsx';
import { dbInstance } from '../lib/storage';
import { Student, SchoolClass } from '../types';
import { WatermarkOverlay } from './WatermarkOverlay';
import { exportHtmlToWord } from '../lib/wordExport';

interface StudentViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
  studentNis?: string | null;
}

export default function StudentView({ userRole = 'teacher', studentNis = null }: StudentViewProps) {
  const userEmail = dbInstance.getCurrentUserEmail();
  const isRonalHasan = userEmail.toLowerCase().trim() === 'ronalhasan644@gmail.com';
  const canEdit = userRole === 'admin' || userRole === 'teacher' || isRonalHasan;
  const [students, setStudents] = useState<Student[]>(dbInstance.getStudents());
  const [classes, setClasses] = useState<SchoolClass[]>(dbInstance.getClasses());
  const [search, setSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState(() => {
    if (userRole === 'student') {
      const currentStudent = studentNis 
        ? (dbInstance.getStudents().find(s => s.nis === studentNis) || dbInstance.getStudents().find(s => s.nis === '10201') || dbInstance.getStudents()[0])
        : (dbInstance.getStudents().find(s => s.nis === '10201') || dbInstance.getStudents()[0]);
      if (currentStudent) return currentStudent.classId;
    }
    return 'ALL';
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'import'>('all');
  const [successMsg, setSuccessMsg] = useState('');

  // Deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form states
  const [nis, setNis] = useState('');
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [address, setAddress] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [classId, setClassId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [syncInfo, setSyncInfo] = useState(() => dbInstance.getSyncInfo());

  // Excel Import state & functions
  const [importClassId, setImportClassId] = useState(() => {
    return selectedClassFilter !== 'ALL' ? selectedClassFilter : (classes[0]?.id || '');
  });
  const [parsedStudents, setParsedStudents] = useState<any[]>([]);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error' | '', message: string }>({ type: '', message: '' });

  React.useEffect(() => {
    const handleSync = () => {
      setStudents(dbInstance.getStudents());
      setClasses(dbInstance.getClasses());
      setSyncInfo(dbInstance.getSyncInfo());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    window.addEventListener('guruku_profile_updated', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
      window.removeEventListener('guruku_profile_updated', handleSync);
    };
  }, []);

  const downloadExcelTemplate = () => {
    const headers = ["Nama Lengkap", "Username", "Password"];
    const rows = [
      ["Budi Santoso", "budi123", "password123"],
      ["Siti Aminah", "siti123", "password123"]
    ];
    
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Siswa");
    
    // Write and download native Excel
    XLSX.writeFile(wb, "format_import_siswa.xlsx");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = (file: File) => {
    setImportStatus({ type: '', message: '' });
    setParsedStudents([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        if (!data) {
          setImportStatus({ type: 'error', message: 'File kosong atau tidak dapat dibaca.' });
          return;
        }

        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        // Convert sheet to JSON array of arrays
        const rawRows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
        if (rawRows.length < 2) {
          setImportStatus({ type: 'error', message: 'File Excel harus berisi minimal baris header dan 1 baris data.' });
          return;
        }

        // Map cells to string arrays
        const rows: string[][] = rawRows.map((r: any) => {
          if (Array.isArray(r)) {
            return r.map(cell => cell !== undefined && cell !== null ? String(cell).trim() : '');
          }
          return [];
        });

        const headers = rows[0].map(h => h.trim().toLowerCase());
        
        const nameIdx = headers.findIndex(h => h.includes('nama lengkap') || h.includes('nama') || h.includes('name') || h.includes('siswa'));
        const emailIdx = headers.findIndex(h => 
          h.includes('username') || 
          h.includes('user name') || 
          h.includes('email') || 
          h.includes('user') || 
          h.includes('nis') || 
          h.includes('no. induk') || 
          h.includes('nomor induk') || 
          h.includes('induk') || 
          h.includes('id')
        );
        const passwordIdx = headers.findIndex(h => h.includes('password') || h.includes('sandi') || h.includes('kata sandi') || h.includes('pass'));

        if (nameIdx === -1 || emailIdx === -1 || passwordIdx === -1) {
          setImportStatus({ 
            type: 'error', 
            message: 'Format header salah! Kolom yang wajib ada di Excel: "Nama Lengkap" (atau Nama), "Username" (atau Email/NIS), dan "Password" (atau Sandi/Pass) (case-insensitive).' 
          });
          return;
        }

        const list: any[] = [];
        const existingNisList = students.map(s => s.nis);

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (row.length === 0 || (row.length === 1 && !row[0])) continue;

          const rowName = row[nameIdx]?.trim() || '';
          const rowEmail = row[emailIdx]?.trim() || '';
          const rowPassword = row[passwordIdx]?.trim() || '';

          if (!rowName || !rowEmail || !rowPassword) {
            list.push({
              rowNum: i + 1,
              isValid: false,
              error: 'Nama Lengkap, Username, dan Password tidak boleh kosong.'
            });
            continue;
          }

          let rowNis = '';
          if (/^\d+$/.test(rowEmail)) {
            rowNis = rowEmail;
          } else {
            rowNis = '10' + Math.floor(100 + Math.random() * 900);
            while (students.some(s => s.nis === rowNis) || list.some(item => item.nis === rowNis)) {
              rowNis = '10' + Math.floor(100 + Math.random() * 900);
            }
          }

          const matchedClass = classes.find(c => c.id === importClassId);
          if (!matchedClass) {
            list.push({
              rowNum: i + 1,
              nis: rowNis,
              fullName: rowName,
              gender: 'Laki-laki',
              className: 'Belum diatur',
              isValid: false,
              error: 'Silakan pilih Kelas Tujuan terlebih dahulu.'
            });
            continue;
          }

          const isFileDuplicate = list.some(item => 
            (item.email && item.email.toLowerCase().trim() === rowEmail.toLowerCase().trim()) ||
            (item.nis && rowNis && item.nis === rowNis)
          );

          if (isFileDuplicate) {
            list.push({
              rowNum: i + 1,
              nis: rowNis,
              fullName: rowName,
              gender: 'Laki-laki',
              className: matchedClass.name,
              classId: matchedClass.id,
              birthPlace: '',
              birthDate: '',
              parentPhone: '',
              address: '',
              email: rowEmail,
              password: rowPassword,
              isValid: false,
              error: 'Baris ganda terdeteksi di dalam file Excel ini.'
            });
          } else {
            const dbStudent = students.find(s => 
              s.nis === rowNis || 
              s.fullName.toLowerCase().trim() === rowName.toLowerCase().trim() ||
              (s.email && s.email.toLowerCase().trim() === rowEmail.toLowerCase().trim())
            );

            list.push({
              rowNum: i + 1,
              nis: dbStudent ? dbStudent.nis : rowNis,
              fullName: dbStudent ? dbStudent.fullName : rowName,
              gender: dbStudent ? dbStudent.gender : 'Laki-laki',
              className: matchedClass.name,
              classId: matchedClass.id,
              birthPlace: dbStudent ? dbStudent.birthPlace : '',
              birthDate: dbStudent ? dbStudent.birthDate : '',
              parentPhone: dbStudent ? dbStudent.parentPhone : '',
              address: dbStudent ? dbStudent.address : '',
              email: rowEmail,
              password: rowPassword,
              isValid: true,
              error: '',
              isUpdate: !!dbStudent,
              id: dbStudent ? dbStudent.id : undefined
            });
          }
        }

        setParsedStudents(list);
        if (list.length === 0) {
          setImportStatus({ type: 'error', message: 'Tidak ada baris data siswa yang terbaca.' });
        } else {
          const validCount = list.filter(item => item.isValid).length;
          setImportStatus({ 
            type: 'success', 
            message: `Berhasil memproses file! Terbaca ${list.length} baris data: ${validCount} baris valid, ${list.length - validCount} baris bermasalah.` 
          });
        }
      } catch (err: any) {
        setImportStatus({ type: 'error', message: `Gagal membaca file: ${err.message}` });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const executeImport = () => {
    const validOnes = parsedStudents.filter(item => item.isValid);
    if (validOnes.length === 0) return;

    const studentsPayload = validOnes.map(item => ({
      id: item.id,
      nis: item.nis,
      fullName: item.fullName,
      gender: item.gender,
      birthPlace: item.birthPlace || '',
      birthDate: item.birthDate || '',
      address: item.address || '',
      parentPhone: item.parentPhone || '',
      classId: item.classId,
      email: item.email || undefined,
      password: item.password || undefined,
      isVerified: true
    }));

    dbInstance.upsertStudentsBulk(studentsPayload);

    setStudents(dbInstance.getStudents());
    setParsedStudents([]);
    setImportStatus({ 
      type: 'success', 
      message: `Selamat! ${validOnes.length} siswa berhasil dimasukkan ke sistem dan akun login mereka diaktifkan secara otomatis.` 
    });
    
    setTimeout(() => {
      setActiveTab('all');
    }, 2500);
  };

  const [primaryKepsek, setPrimaryKepsek] = useState(() => dbInstance.getPrimaryKepsek());

  // Sync state with Supabase in real-time
  React.useEffect(() => {
    const handleSync = () => {
      setStudents(dbInstance.getStudents());
      setClasses(dbInstance.getClasses());
      setSyncInfo(dbInstance.getSyncInfo());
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

  // Filtering Logic
  const filteredStudents = students.filter(std => {
    const matchesSearch = std.fullName.toLowerCase().includes(search.toLowerCase()) || 
                          std.nis.includes(search) || 
                          (std.address && std.address.toLowerCase().includes(search.toLowerCase()));
    
    // Force student to see only their classmates in the same class
    let finalClassFilter = selectedClassFilter;
    if (userRole === 'student') {
      const currentStudent = studentNis 
        ? (dbInstance.getStudents().find(s => s.nis === studentNis) || dbInstance.getStudents().find(s => s.nis === '10201') || dbInstance.getStudents()[0])
        : (dbInstance.getStudents().find(s => s.nis === '10201') || dbInstance.getStudents()[0]);
      if (currentStudent) {
        finalClassFilter = currentStudent.classId;
      }
    }

    const matchesClass = finalClassFilter === 'ALL' || std.classId === finalClassFilter;
    return matchesSearch && matchesClass;
  });

  const resetForm = () => {
    setNis('');
    setFullName('');
    setGender('Laki-laki');
    setBirthPlace('');
    setBirthDate('');
    setAddress('');
    setParentPhone('');
    setClassId(classes[0]?.id || '');
    setEmail('');
    setPassword('');
    setIsVerified(true);
    setErrorMsg('');
    setSuccessMsg('');
    setEditId(null);
    setIsFormOpen(false);
  };

  const handleEditClick = (std: Student) => {
    setEditId(std.id);
    setNis(std.nis);
    setFullName(std.fullName);
    setGender(std.gender);
    setBirthPlace(std.birthPlace || '');
    setBirthDate(std.birthDate || '');
    setAddress(std.address || '');
    setParentPhone(std.parentPhone || '');
    setClassId(std.classId);
    setEmail(std.email || '');
    setPassword(std.password || '');
    setIsVerified(std.isVerified !== false); // default to true
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!nis.trim() || !fullName.trim() || !classId) {
      setErrorMsg('Kolom NIS, Nama Lengkap, dan Kelas wajib diisi!');
      return;
    }

    // Check duplicate NIS
    const isDuplicate = students.some(s => s.nis === nis.trim() && s.id !== editId);
    if (isDuplicate) {
      setErrorMsg('NIS (Nomor Induk Siswa) sudah terdaftar!');
      return;
    }

    const payload = {
      nis: nis.trim(),
      fullName: fullName.trim(),
      gender,
      birthPlace: birthPlace.trim(),
      birthDate,
      address: address.trim(),
      parentPhone: parentPhone.trim(),
      classId,
      email: email.trim() || undefined,
      password: password.trim() || undefined,
      isVerified: isVerified
    };

    if (editId) {
      dbInstance.updateStudent(editId, payload);
    } else {
      dbInstance.addStudent(payload);
    }

    // Refresh state
    setStudents(dbInstance.getStudents());
    resetForm();
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      dbInstance.deleteStudent(deleteTargetId);
      setStudents(dbInstance.getStudents());
      setDeleteTargetId(null);
      setShowDeleteModal(false);
    }
  };

  const getClassBadgeColor = (cId: string) => {
    const cls = classes.find(c => c.id === cId);
    if (!cls) return 'bg-gray-100 text-gray-800';
    if (cls.name.includes('X ')) return 'bg-[#696cff]/10 text-[#696cff]';
    if (cls.name.includes('XI ')) return 'bg-[#03c3ec]/10 text-[#02b3d8]';
    return 'bg-[#71dd37]/10 text-[#71dd37]';
  };

  return (
    <div className="space-y-6">
      
      {/* Header and Add Button */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Users className="w-6 h-6 text-[#71dd37]" />
            Data Siswa
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            {userRole === 'student' 
              ? 'Daftar data seluruh siswa aktif di kelas bimbingan Anda.'
              : 'Kelola profil lengkap data seluruh siswa aktif di kelas bimbingan Anda.'}
          </p>
        </div>

      </div>

      {syncInfo.status === 'error' && syncInfo.error && (syncInfo.error.toLowerCase().includes('column') || syncInfo.error.toLowerCase().includes('email') || syncInfo.error.toLowerCase().includes('is_verified')) && (
        <div className="p-4 bg-amber-50 dark:bg-[#151521] border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs space-y-3 shadow-xs text-left">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-700 dark:text-amber-400">Database Supabase Belum Sinkron (Kesalahan Kolom)</span>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-600 dark:text-gray-300">
                Aplikasi gagal menyinkronkan data siswa ke Supabase karena tabel <code className="font-mono bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900/40 text-red-500">students</code> di database Anda belum memiliki kolom-kolom baru (<code className="font-mono">email</code>, <code className="font-mono">password</code>, atau <code className="font-mono">is_verified</code>) dari pembaruan fitur akun siswa.
              </p>
            </div>
          </div>
          
          <div className="p-3 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800 rounded-xl space-y-2 text-gray-700 dark:text-gray-300">
            <p className="font-bold text-[11px] text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
              💡 Solusi Cepat (Jalankan SQL ini):
            </p>
            <p className="text-[11px] leading-relaxed">
              Silakan salin kode SQL di bawah ini, lalu jalankan di menu <strong>SQL Editor</strong> pada dashboard Supabase Anda:
            </p>
            <div className="relative">
              <pre className="font-mono text-[10px] bg-gray-50 dark:bg-[#151521] p-3 rounded-lg border border-gray-100 dark:border-gray-800 overflow-x-auto text-gray-600 dark:text-gray-400 select-all max-h-32">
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

      {classes.length === 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 text-amber-700 dark:text-amber-400 rounded-2xl text-xs flex flex-col gap-1.5 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="font-bold">Peringatan: Belum Ada Kelas Terdaftar!</span>
          </div>
          <p className="leading-relaxed">
            Anda belum memiliki data kelas di sistem bimbingan. Harap buat kelas bimbingan terlebih dahulu di menu <strong>Kelas</strong> agar bisa mengalokasikan dan menambahkan data siswa baru.
          </p>
        </div>
      )}

      {/* Sub Menu / Navigation Tabs */}
      {classes.length > 0 && canEdit && (
        <div className="flex border-b border-gray-100 dark:border-gray-800/60 bg-white dark:bg-[#1e1e2d] rounded-2xl p-1.5 shadow-xs gap-2">
          <button
            onClick={() => {
              setActiveTab('all');
              setIsFormOpen(false);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`flex-1 md:flex-initial px-5 py-2.5 font-bold text-xs flex items-center justify-center gap-2 rounded-xl transition-all ${
              activeTab === 'all'
                ? 'bg-[#696cff]/10 text-[#696cff] dark:bg-[#696cff]/20'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/20'
            }`}
          >
            <Users className="w-4 h-4" />
            Daftar Seluruh Siswa
            <span className="ml-1.5 px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] text-gray-500 font-bold">
              {students.length}
            </span>
          </button>
          <button
            onClick={() => {
              setActiveTab('import');
              resetForm();
              setIsFormOpen(false);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`flex-1 md:flex-initial px-5 py-2.5 font-bold text-xs flex items-center justify-center gap-2 rounded-xl transition-all ${
              activeTab === 'import'
                ? 'bg-[#03c3ec]/10 text-[#03c3ec] dark:bg-[#03c3ec]/20'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/20'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-[#71dd37]" />
            Import Excel (.xlsx)
          </button>
        </div>
      )}

      {activeTab === 'all' && (
        <>
          {/* Editor Block */}
          {isFormOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-md space-y-4"
            >
              <div className="flex justify-between items-center pb-3 border-b border-gray-50 dark:border-gray-800/40">
                <h3 className="font-bold text-gray-800 dark:text-gray-200">
                  {editId ? 'Edit Biodata Siswa' : 'Tambah Siswa Baru'}
                </h3>
                <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40 rounded-xl text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    NIS (Nomor Induk Siswa)
                  </label>
                  <input
                    type="text"
                    required
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    placeholder="Contoh: 10201"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Nama Lengkap Siswa
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Aditya Pratama"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Kelas
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  >
                    <option value="" disabled>Pilih Kelas</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Jenis Kelamin
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Tempat Lahir
                  </label>
                  <input
                    type="text"
                    value={birthPlace}
                    onChange={(e) => setBirthPlace(e.target.value)}
                    placeholder="Contoh: Jakarta"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    HP Orang Tua (WA)
                  </label>
                  <input
                    type="tel"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="Contoh: 0812xxxxxxxx"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-4">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Alamat Rumah Lengkap
                  </label>
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows={2}
                    placeholder="Masukkan alamat tinggal lengkap..."
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors resize-none"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Email Login Siswa
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Contoh: siswa@pouhe.id"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-1">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Kata Sandi
                  </label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kata sandi login"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-1">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Status Verifikasi
                  </label>
                  <select
                    value={isVerified ? 'true' : 'false'}
                    onChange={(e) => setIsVerified(e.target.value === 'true')}
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-sm transition-colors"
                  >
                    <option value="true">Aktif / Terverifikasi</option>
                    <option value="false">Menunggu Verifikasi</option>
                  </select>
                </div>

                <div className="md:col-span-4 pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-semibold transition-all"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#71dd37] hover:bg-[#64c430] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-[#71dd37]/10"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {editId ? 'Simpan Perubahan' : 'Simpan Siswa'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* List Container */}
          <div className="bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs overflow-hidden">
            
            {/* Filters and Search */}
            <div className="p-5 border-b border-gray-50 dark:border-gray-800/40 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative max-w-md w-full">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari NIS, Nama, Alamat, Email..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-xs transition-colors"
                />
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <Filter className="w-4 h-4 text-gray-400 shrink-0" />
                <select
                  value={selectedClassFilter}
                  onChange={(e) => setSelectedClassFilter(e.target.value)}
                  disabled={userRole === 'student'}
                  className="px-3 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#71dd37] dark:text-gray-100 text-xs transition-colors cursor-pointer w-full md:w-44 disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  <option value="ALL">Semua Kelas</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('student-printable-doc') || document.querySelector('.bg-white.dark\\:bg-\\[\\#1e1e2d\\].rounded-2xl') as HTMLElement || document.body;
                    const selectedClassObj = classes.find(c => c.id === selectedClassFilter);
                    exportHtmlToWord(el, `Data_Siswa_${selectedClassFilter !== 'ALL' ? (selectedClassObj?.name || selectedClassFilter) : 'Semua_Kelas'}.doc`, 'Data Peserta Didik Siswa');
                  }}
                  className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm shrink-0 cursor-pointer print:hidden"
                  title="Unduh Data Siswa dalam Format Dokumen Word (.doc)"
                >
                  <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="hidden sm:inline">Unduh Word (.doc)</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2.5 bg-[#696cff] hover:bg-[#5f61e6] text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm shrink-0 cursor-pointer print:hidden"
                  title="Cetak PDF Data Siswa Per Kelas"
                >
                  <Printer className="w-4 h-4" />
                  <span className="hidden sm:inline">Cetak PDF</span>
                </button>
              </div>
            </div>

            {/* Data Table */}
            {filteredStudents.length === 0 ? (
              <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center">
                <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
                <p className="text-sm font-medium">Data siswa tidak ditemukan atau belum ditambahkan.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">
                      <th className="py-4 px-6 w-20">NIS</th>
                      <th className="py-4 px-6">Nama Lengkap</th>
                      <th className="py-4 px-6">Kelas</th>
                      <th className="py-4 px-6">L/P</th>
                      <th className="py-4 px-6">Akun Login / Status</th>
                      <th className="py-4 px-6">HP Orang Tua</th>
                      {canEdit && <th className="py-4 px-6 text-right w-24">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                    {filteredStudents.map((std) => {
                      const cls = classes.find(c => c.id === std.classId);
                      return (
                        <tr key={std.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                          <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-700 dark:text-gray-300">
                            {std.nis}
                          </td>
                          <td className="py-4 px-6 font-semibold text-gray-800 dark:text-gray-200">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#696cff]/10 dark:bg-[#696cff]/20 flex items-center justify-center text-[#696cff] font-bold text-xs overflow-hidden shrink-0 border border-gray-200 dark:border-gray-700">
                                {std.photoUrl ? (
                                  <img src={std.photoUrl} alt={std.fullName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  (std.fullName || 'S').charAt(0).toUpperCase()
                                )}
                              </div>
                              <span>{std.fullName}</span>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getClassBadgeColor(std.classId)}`}>
                              {cls ? cls.name : 'N/A'}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-gray-600 dark:text-gray-400">
                            {std.gender === 'Laki-laki' ? 'L' : 'P'}
                          </td>
                          <td className="py-4 px-6">
                            {std.email ? (
                              <div className="flex flex-col gap-0.5">
                                <span className="font-mono text-xs font-semibold text-gray-700 dark:text-gray-300">
                                  {std.email}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {std.isVerified !== false ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400">
                                      <Check className="w-3 h-3 stroke-[3]" />
                                      Verified
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
                                      <Clock className="w-3 h-3" />
                                      Pending Approval
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                Belum Registrasi
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-xs font-mono text-gray-600 dark:text-gray-400">
                            {std.parentPhone || '-'}
                          </td>
                          {canEdit && (
                            <td className="py-4 px-6 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleEditClick(std)}
                                  className="p-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
                                  title="Edit Biodata"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(std.id)}
                                  className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                                  title="Hapus Siswa"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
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
        </>
      )}

      {activeTab === 'import' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 p-6 shadow-sm space-y-6"
        >
          {/* Header info */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-50 dark:border-gray-800/40">
            <div>
              <h3 className="font-bold text-gray-800 dark:text-gray-100 text-base flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
                Import Data Siswa Menggunakan Excel (.xlsx)
              </h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Unggah data siswa secara massal langsung melalui file Excel. Akun login masing-masing siswa akan langsung didaftarkan dan diaktifkan secara otomatis.
              </p>
            </div>
            
            <button
              onClick={downloadExcelTemplate}
              className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-emerald-100/50 dark:hover:bg-emerald-950/40 transition-colors self-start md:self-center cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Unduh Format Template Excel
            </button>
          </div>
 
          {/* Target Class Selection */}
          <div className="p-4 bg-blue-50/40 dark:bg-[#03c3ec]/5 border border-blue-100 dark:border-[#03c3ec]/20 rounded-xl space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Pilih Kelas Tujuan untuk Import Siswa:
            </label>
            <select
              value={importClassId}
              onChange={(e) => {
                setImportClassId(e.target.value);
                setParsedStudents([]);
                setImportStatus({ type: '', message: '' });
              }}
              className="px-3.5 py-2 bg-white dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-xs transition-colors font-semibold"
            >
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <p className="text-[10px] text-gray-400">
              * Seluruh siswa dalam berkas Excel yang diunggah akan dialokasikan ke kelas bimbingan yang Anda pilih di atas.
            </p>
          </div>
 
          {/* Quick instructions */}
          <div className="p-4 bg-gray-50 dark:bg-[#151521]/40 border border-gray-100 dark:border-gray-800/60 rounded-xl text-xs text-gray-600 dark:text-gray-300 space-y-2">
            <span className="font-bold text-gray-700 dark:text-gray-200">💡 Langkah Mudah Menggunakan Import Siswa:</span>
            <ol className="list-decimal pl-4 space-y-1 text-gray-500 dark:text-gray-400">
              <li>Pilih <strong>Kelas Tujuan</strong> terlebih dahulu pada menu pilihan di atas.</li>
              <li>Klik tombol <strong>'Unduh Format Template Excel'</strong> untuk mendapatkan file template `.xlsx` yang sangat ringkas.</li>
              <li>Buka file di Microsoft Excel atau Google Sheets, lalu cukup isi kolom: <strong className="text-[#71dd37]">Nama Lengkap</strong>, <strong className="text-[#696cff]">Username</strong>, dan <strong className="text-[#03c3ec]">Password</strong>.</li>
              <li>Kolom informasi tambahan lainnya (seperti Tempat/Tanggal Lahir, HP Orang Tua, Alamat) <strong>sengaja ditiadakan agar pengimportan praktis dan tidak ribet</strong>. Biarkan siswa mengedit sendiri informasi tersebut secara mandiri pada profil akun mereka masing-masing!</li>
              <li>Simpan file Anda lalu unggah berkasnya menggunakan kotak di bawah ini.</li>
            </ol>
          </div>
 
          {/* Drag & Drop Upload Zone */}
          <div className="border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl p-8 text-center hover:border-[#71dd37] dark:hover:border-gray-700 transition-colors relative bg-gray-50/20 dark:bg-[#151521]/20">
            <input
              type="file"
              accept=".xlsx, .xls"
              onChange={handleFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="w-12 h-12 rounded-full bg-[#71dd37]/10 text-[#71dd37] flex items-center justify-center">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
                Pilih file Excel atau tarik ke sini
              </p>
              <p className="text-[11px] text-gray-400">
                Mendukung berkas Excel (.xlsx, .xls) hingga 5MB
              </p>
            </div>
          </div>

          {/* Import Status Alert */}
          {importStatus.type && (
            <div className={`p-4 rounded-xl text-xs font-semibold flex items-start gap-2.5 border ${
              importStatus.type === 'success'
                ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900/30 text-green-700 dark:text-green-400'
                : 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400'
            }`}>
              {importStatus.type === 'success' ? (
                <Check className="w-4.5 h-4.5 text-green-500 shrink-0" />
              ) : (
                <AlertCircle className="w-4.5 h-4.5 text-red-500 shrink-0" />
              )}
              <span>{importStatus.message}</span>
            </div>
          )}

          {/* Preview Parsed Items */}
          {parsedStudents.length > 0 && (
            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  Pratinjau Data yang Terbaca ({parsedStudents.length} siswa)
                </h4>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setParsedStudents([]);
                      setImportStatus({ type: '', message: '' });
                    }}
                    className="px-3 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg text-[11px] font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer"
                  >
                    Kosongkan
                  </button>
                  <button
                    disabled={parsedStudents.filter(s => s.isValid).length === 0}
                    onClick={executeImport}
                    className="px-4 py-1.5 bg-[#71dd37] hover:bg-[#64c430] text-white font-bold text-[11px] rounded-lg shadow-md shadow-[#71dd37]/10 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Simpan & Import ({parsedStudents.filter(s => s.isValid).length} Siswa)
                  </button>
                </div>
              </div>

              <div className="border border-gray-100 dark:border-gray-800/60 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 font-bold uppercase text-[10px] tracking-wider text-gray-400 dark:text-gray-500">
                      <th className="py-2.5 px-4 w-12 text-center">Baris</th>
                      <th className="py-2.5 px-4 w-24">NIS</th>
                      <th className="py-2.5 px-4">Nama Lengkap</th>
                      <th className="py-2.5 px-4 w-16">L/P</th>
                      <th className="py-2.5 px-4">Kelas Tujuan</th>
                      <th className="py-2.5 px-4">Email Login</th>
                      <th className="py-2.5 px-4 text-right">Status Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40">
                    {parsedStudents.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/30 dark:hover:bg-gray-800/10 text-gray-700 dark:text-gray-300">
                        <td className="py-2.5 px-4 text-center font-mono text-[11px] text-gray-400">{item.rowNum}</td>
                        <td className="py-2.5 px-4 font-mono font-bold">{item.nis || '-'}</td>
                        <td className="py-2.5 px-4 font-semibold text-gray-800 dark:text-gray-100">{item.fullName || '-'}</td>
                        <td className="py-2.5 px-4 text-gray-500">{item.gender === 'Perempuan' ? 'P' : 'L'}</td>
                        <td className="py-2.5 px-4">
                          {item.classId ? (
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-[#02b3d8] dark:bg-blue-950/20 font-bold text-[10px]">{item.className}</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-red-50 text-red-500 dark:bg-red-950/20 font-bold text-[10px]">{item.className || 'N/A'}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500">{item.email || '-'}</td>
                        <td className="py-2.5 px-4 text-right">
                          {item.isValid ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-600 bg-green-50 dark:bg-green-950/30 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> Valid / Ready
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-50 dark:bg-red-950/30 px-2 py-0.5 rounded-full" title={item.error}>
                              <X className="w-3 h-3" /> {item.error}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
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
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center text-red-500">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    Hapus Siswa
                  </h3>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">
                    Konfirmasi penghapusan data secara permanen
                  </p>
                </div>
              </div>

              <div className="space-y-3 my-5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-red-50/20 dark:bg-red-950/10 p-4 rounded-xl border border-red-100/50 dark:border-red-900/20">
                <p className="font-semibold text-red-600 dark:text-red-400">
                  Apakah Anda yakin ingin menghapus data siswa ini?
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Seluruh data riwayat nilai, absensi, dan data profil siswa ini akan dihapus secara permanen dari sistem {dbInstance.getAppName().split(' ')[0]}. Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all active:scale-[0.98]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold transition-all shadow-md shadow-red-500/10 active:scale-[0.98]"
                >
                  Ya, Hapus Permanen
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Printable Document for Student Roster PDF */}
      <div id="student-printable-doc" className="hidden print:block text-black font-sans text-xs p-2 relative">
        <WatermarkOverlay showText={true} opacity="opacity-15" />
        
        {/* Kop Surat Header */}
        <div className="flex items-center justify-between border-b-2 border-gray-900 pb-3 mb-4 text-center">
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

        <div className="text-center mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 underline">DAFTAR PESERTA DIDIK SISWA</h3>
          <p className="text-xs font-bold text-gray-800 mt-0.5">
            KELAS: {selectedClassFilter === 'ALL' ? 'SELURUH KELAS' : (classes.find(c => c.id === selectedClassFilter)?.name || selectedClassFilter)}
          </p>
          <p className="text-[10px] text-gray-500">Tahun Ajaran {new Date().getFullYear()}/{new Date().getFullYear() + 1} • Total: {filteredStudents.length} Siswa</p>
        </div>

        {/* Student Table */}
        <table className="w-full border-collapse border border-gray-800 text-[11px] mb-6">
          <thead>
            <tr className="bg-gray-100 text-gray-900 font-bold uppercase text-[10px]">
              <th className="border border-gray-800 px-2 py-1.5 text-center w-8">No</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center w-24">NIS</th>
              <th className="border border-gray-800 px-2 py-1.5 text-left">Nama Lengkap Siswa</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center w-12">L/P</th>
              <th className="border border-gray-800 px-2 py-1.5 text-center w-20">Kelas</th>
              <th className="border border-gray-800 px-2 py-1.5 text-left">Tempat, Tgl Lahir</th>
              <th className="border border-gray-800 px-2 py-1.5 text-left">HP Orang Tua</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((std, idx) => {
              const cls = classes.find(c => c.id === std.classId);
              return (
                <tr key={`print-${std.id}`} className="border-b border-gray-700">
                  <td className="border border-gray-800 px-2 py-1 text-center font-semibold">{idx + 1}</td>
                  <td className="border border-gray-800 px-2 py-1 text-center font-mono">{std.nis}</td>
                  <td className="border border-gray-800 px-2 py-1 font-semibold">{std.fullName}</td>
                  <td className="border border-gray-800 px-2 py-1 text-center">{std.gender === 'Laki-laki' ? 'L' : 'P'}</td>
                  <td className="border border-gray-800 px-2 py-1 text-center font-bold">{cls ? cls.name : '-'}</td>
                  <td className="border border-gray-800 px-2 py-1">{std.birthPlace && std.birthDate ? `${std.birthPlace}, ${std.birthDate}` : '-'}</td>
                  <td className="border border-gray-800 px-2 py-1 font-mono text-[10px]">{std.parentPhone || '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Signature Footer */}
        <div className="flex justify-between items-end mt-8 pt-4 text-xs">
          <div className="text-center">
            <p className="mb-12">Mengetahui,<br/><strong>Kepala Sekolah</strong></p>
            <p className="font-bold underline uppercase">{primaryKepsek?.name || 'Haris Saleh, M.Pd'}</p>
            <p className="text-[10px]">NIP. {primaryKepsek?.nip || '196712031991031002'}</p>
          </div>
          <div className="text-center">
            <p className="mb-12">Popayato, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/><strong>Wali Kelas / Guru Pembimbing</strong></p>
            <p className="font-bold underline uppercase">{dbInstance.getWaliKelasForClass(selectedClassFilter) || dbInstance.getProfile().name || '....................................'}</p>
            <p className="text-[10px]">NIP. {dbInstance.getProfile().nip || '....................................'}</p>
          </div>
        </div>
      </div>

    </div>
  );
}
