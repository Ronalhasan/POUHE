/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Edit2, Search, X, Users, AlertCircle, Save, Phone, Mail, CheckCircle2, ShieldCheck, KeyRound } from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { Student, SchoolClass, PerwalianAccount } from '../types';

interface PerwalianViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
}

export default function PerwalianView({ userRole = 'teacher' }: PerwalianViewProps) {
  const userEmail = dbInstance.getCurrentUserEmail();
  const isRonalHasan = userEmail.toLowerCase().trim() === 'ronalhasan644@gmail.com';
  const canEdit = userRole === 'admin' || userRole === 'teacher' || isRonalHasan;

  // State lists
  const [students, setStudents] = useState<Student[]>(dbInstance.getStudents());
  const [classes, setClasses] = useState<SchoolClass[]>(dbInstance.getClasses());
  const [perwalianAccounts, setPerwalianAccounts] = useState<PerwalianAccount[]>(dbInstance.getPerwalianAccounts());

  // Search and class selection
  const classNamesFromDb = classes.map(c => c.name.trim());
  const defaultTargetClasses = ["XI 1", "XI 2", "XI 3", "XI 4", "XII 2"];
  const targetClasses = Array.from(new Set([...defaultTargetClasses, ...classNamesFromDb]));
  const [activeClassTab, setActiveClassTab] = useState<string>("XI 1");
  const [search, setSearch] = useState('');

  // Success message toast
  const [successMsg, setSuccessMsg] = useState('');

  // Edit form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingAccount, setEditingAccount] = useState<PerwalianAccount | null>(null);

  // Form input states
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Sync with Supabase/Storage in real-time
  useEffect(() => {
    const handleSync = () => {
      setStudents(dbInstance.getStudents());
      setClasses(dbInstance.getClasses());
      setPerwalianAccounts(dbInstance.getPerwalianAccounts());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    window.addEventListener('guruku_profile_updated', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
      window.removeEventListener('guruku_profile_updated', handleSync);
    };
  }, []);

  // Helper to resolve perwalian account or return defaults
  const getResolvedPerwalian = (student: Student) => {
    const matchedAccount = perwalianAccounts.find(p => p.studentNis?.trim() === student.nis?.trim());
    const studentUser = student.email 
      ? (student.email.includes('@') ? student.email.split('@')[0] : student.email) 
      : student.nis;

    return {
      exists: !!matchedAccount,
      account: matchedAccount || null,
      parentName: matchedAccount?.parentName || `Wali ${student.fullName}`,
      phone: matchedAccount?.phone || student.parentPhone || '',
      email: matchedAccount?.email || `parent.${(studentUser || '').toLowerCase()}@pouhe.id`,
      password: matchedAccount?.password || student.password || 'password123'
    };
  };

  // Filter students for active class tab and search query
  const currentClass = classes.find(c => c.name.trim() === activeClassTab);
  const classStudents = currentClass 
    ? students.filter(s => s.classId === currentClass.id) 
    : [];

  const filteredClassStudents = classStudents.filter(student => {
    const resolved = getResolvedPerwalian(student);
    const searchLower = search.toLowerCase();
    return (
      (student.fullName?.toLowerCase() || '').includes(searchLower) ||
      (student.nis?.toLowerCase() || '').includes(searchLower) ||
      (resolved.parentName?.toLowerCase() || '').includes(searchLower) ||
      (resolved.email?.toLowerCase() || '').includes(searchLower) ||
      (resolved.phone || '').includes(searchLower)
    );
  });

  const resetForm = () => {
    setEditingStudent(null);
    setEditingAccount(null);
    setParentName('');
    setPhone('');
    setEmail('');
    setPassword('');
    setErrorMsg('');
    setIsFormOpen(false);
  };

  const handleEditClick = (student: Student) => {
    const resolved = getResolvedPerwalian(student);
    setEditingStudent(student);
    setEditingAccount(resolved.account);
    setParentName(resolved.parentName);
    setPhone(resolved.phone);
    setEmail(resolved.email);
    setPassword(resolved.password);
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!parentName.trim() || !phone.trim() || !email.trim() || !password.trim()) {
      setErrorMsg('Semua kolom formulir perwalian wajib diisi!');
      return;
    }

    if (!editingStudent) return;

    if (editingAccount) {
      // Update existing account
      dbInstance.updatePerwalianAccount(editingAccount.id, {
        parentName: parentName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password: password.trim()
      });
    } else {
      // Create new account
      dbInstance.addPerwalianAccount({
        parentName: parentName.trim(),
        studentNis: editingStudent.nis,
        studentName: editingStudent.fullName,
        email: email.trim(),
        phone: phone.trim(),
        password: password.trim()
      });
    }

    // Also sync the student's parent phone field in the main students data!
    dbInstance.updateStudent(editingStudent.id, {
      parentPhone: phone.trim()
    });

    // Refresh states and show toast
    setPerwalianAccounts(dbInstance.getPerwalianAccounts());
    setStudents(dbInstance.getStudents());
    setSuccessMsg(`Data perwalian untuk siswa "${editingStudent.fullName}" berhasil diperbarui!`);
    setTimeout(() => setSuccessMsg(''), 4000);

    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-5 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-500">
              <Users className="w-5 h-5" />
            </div>
            <h1 className="text-base font-bold text-gray-800 dark:text-gray-100 tracking-tight uppercase">
              Perwalian Kelas (Wali Murid)
            </h1>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            {canEdit 
              ? 'Kelola akun perwalian dan kredensial login orang tua murid berdasarkan kelas.' 
              : 'Daftar perwalian dan kontak orang tua murid per kelas.'}
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/10 text-cyan-500 text-[11px] font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>Sinkronisasi Siswa Otomatis Aktif</span>
        </div>
      </div>

      {/* CLASS-WIDE PERWALIAN ACCOUNTS (PALING ATAS) */}
      <div className="bg-white dark:bg-[#1e1e2d] border border-[#696cff]/20 rounded-2xl p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-sm font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <ShieldCheck className="w-4.5 h-4.5 text-[#696cff]" />
            Akun Login Perwalian Utama Kelas
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Gunakan akun perwalian kelas berikut untuk memantau semua aktivitas akademik, melihat semua fitur, dan mengunduh laporan (Mode Baca-Saja).
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {perwalianAccounts.filter(p => p.id?.startsWith("wal-xi") || p.id?.startsWith("wal-xii") || p.parentName?.startsWith("Perwalian") || p.studentName?.startsWith("Seluruh Siswa")).map((p) => (
            <div key={p.id} className="bg-gray-50/50 dark:bg-[#151521]/60 border border-gray-100 dark:border-gray-800/80 p-3.5 rounded-xl flex flex-col justify-between space-y-2">
              <div>
                <span className="text-xs font-bold text-[#696cff] block">{p.parentName}</span>
                <span className="text-[10px] text-gray-500 font-medium">{p.studentName || `Siswa ${p.studentNis}`}</span>
              </div>
              <div className="space-y-1 text-[10px] font-mono text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-gray-800/40 pt-2">
                <div className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">{p.email}</span>
                </div>
                <div className="flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>Sandi: {p.password}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CLASS TABS */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-gray-50/50 dark:bg-[#151521]/60 border border-gray-100 dark:border-gray-800/40 rounded-2xl">
        {targetClasses.map((className) => {
          const isActive = activeClassTab === className;
          const classObj = classes.find(c => c.name.trim() === className);
          const studentCount = classObj 
            ? students.filter(s => s.classId === classObj.id).length 
            : 0;

          return (
            <button
              key={className}
              onClick={() => {
                setActiveClassTab(className);
                setSearch('');
              }}
              className={`flex-1 min-w-[90px] py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
                isActive
                  ? 'bg-white dark:bg-[#1e1e2d] text-[#696cff] border border-gray-100 dark:border-gray-800 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <span>Kelas {className}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${isActive ? 'bg-[#696cff]/10 text-[#696cff]' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}>
                {studentCount}
              </span>
            </button>
          );
        })}
      </div>

      {successMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 rounded-xl flex items-center gap-3 text-xs text-green-700 dark:text-green-400"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </motion.div>
      )}

      {/* SEARCH AND CONTAINER */}
      <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-50 dark:border-gray-800/40 bg-gray-50/20 dark:bg-[#191926]/20">
          <div className="relative max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder={`Cari perwalian di Kelas ${activeClassTab} (nama, NIS, atau email)...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-100 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
            />
          </div>
        </div>

        {filteredClassStudents.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <div className="w-14 h-14 rounded-full bg-gray-50 dark:bg-gray-800/40 flex items-center justify-center mx-auto mb-3.5">
              <Users className="w-7 h-7 text-gray-300" />
            </div>
            <p className="font-bold text-xs text-gray-700 dark:text-gray-300">
              Tidak Ada Data Perwalian
            </p>
            <p className="text-[11px] text-gray-400 mt-1 max-w-xs mx-auto leading-relaxed">
              Belum ada siswa terdaftar di Kelas {activeClassTab} atau hasil pencarian tidak cocok.
              Siswa yang ditambahkan di menu Siswa akan otomatis terupdate di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-50 dark:border-gray-800/40 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 bg-gray-50/50 dark:bg-[#191926]/40">
                  <th className="py-4 px-6 w-12 text-center">No.</th>
                  <th className="py-4 px-6">Siswa (Anak Didik)</th>
                  <th className="py-4 px-6">Nama Wali / Orang Tua</th>
                  <th className="py-4 px-6">Kredensial Akses Wali</th>
                  <th className="py-4 px-6">No. HP / WA Wali</th>
                  {canEdit && <th className="py-4 px-6 text-center">Tindakan</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-xs text-gray-600 dark:text-gray-300">
                {filteredClassStudents.map((student, idx) => {
                  const resolved = getResolvedPerwalian(student);

                  return (
                    <tr key={student.id} className="hover:bg-gray-50/40 dark:hover:bg-[#1c1c2b]/30 transition-colors">
                      <td className="py-4 px-6 text-center font-mono text-gray-400">
                        {idx + 1}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#696cff]/10 dark:bg-[#696cff]/20 flex items-center justify-center text-[#696cff] font-bold text-xs overflow-hidden shrink-0">
                            {student.photoUrl ? (
                              <img src={student.photoUrl} alt="Foto Siswa" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              (student.fullName || 'S').charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <span className="block font-semibold text-gray-800 dark:text-gray-100">{student.fullName}</span>
                            <span className="block text-[10px] text-gray-400 font-mono">NIS. {student.nis}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            resolved.exists 
                              ? 'bg-[#03c3ec]/10 text-[#03c3ec]' 
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                          }`}>
                            {resolved.parentName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="block font-semibold text-gray-800 dark:text-gray-100">
                              {resolved.parentName}
                            </span>
                            {!resolved.exists && (
                              <span className="inline-block px-1.5 py-0.2 bg-gray-100 dark:bg-gray-800 text-gray-400 text-[9px] rounded-sm font-semibold">
                                Default (Auto)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="space-y-1 text-[11px]">
                          <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                            <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span className="font-mono">{resolved.email}</span>
                          </span>
                          <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                            <KeyRound className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span className="font-mono text-[10px]">Sandi: {resolved.password}</span>
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 font-mono">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          {resolved.phone || <em className="text-gray-400 text-[10px] font-sans">Belum diatur</em>}
                        </span>
                      </td>
                      {canEdit && (
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-center">
                            <button
                              onClick={() => handleEditClick(student)}
                              className="px-2.5 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/40 dark:hover:bg-gray-800 text-[#696cff] font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                              title="Edit Perwalian"
                            >
                              <Edit2 className="w-3 h-3" />
                              Atur Wali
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

      {/* FORM MODAL: EDIT PERWALIAN */}
      <AnimatePresence>
        {isFormOpen && editingStudent && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetForm}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-50 dark:border-gray-800/40 mb-4">
                <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm flex items-center gap-1.5 uppercase tracking-wider">
                  <Users className="w-4.5 h-4.5 text-cyan-500" />
                  Atur Kredensial Perwalian
                </h3>
                <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Readonly Context Block */}
              <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-gray-100 dark:border-gray-800/60 text-xs">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Anak Didik / Siswa</span>
                <span className="block font-bold text-gray-800 dark:text-gray-100">{editingStudent.fullName}</span>
                <span className="block text-[10px] text-gray-400 font-mono mt-0.5">NIS: {editingStudent.nis} • Kelas {activeClassTab}</span>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap Wali *</label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Masukkan nama orang tua / wali murid"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Alamat Email Login Wali *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Contoh: parent@gmail.com"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Sandi Akses (Password) *</label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password untuk wali login"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Nomor HP / WhatsApp Wali *</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Masukkan nomor telepon wali"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                <div className="flex gap-3 pt-3 border-t border-gray-50 dark:border-gray-800/40">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-[#696cff]/10 transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    Simpan Perwalian
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
