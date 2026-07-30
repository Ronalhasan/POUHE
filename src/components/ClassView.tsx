/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Edit2, Trash2, Search, X, Layers, AlertCircle, Save } from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { SchoolClass } from '../types';

interface ClassViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
  studentNis?: string | null;
}

export default function ClassView({ userRole = 'teacher', studentNis = null }: ClassViewProps) {
  const email = dbInstance.getCurrentUserEmail();
  const isRonalHasan = email.toLowerCase().trim() === 'ronalhasan644@gmail.com';
  const canEdit = userRole === 'admin' || userRole === 'teacher' || isRonalHasan;
  const [classes, setClasses] = useState<SchoolClass[]>(dbInstance.getClasses());
  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [level, setLevel] = useState('X');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [errorMsg, setErrorMsg] = useState('');

  // Sync state with Supabase in real-time
  React.useEffect(() => {
    const handleSync = () => {
      setClasses(dbInstance.getClasses());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
    };
  }, []);

  const levelsList = ['VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'Lainnya'];

  const filteredClasses = classes.filter(cls => 
    cls.name.toLowerCase().includes(search.toLowerCase()) || 
    cls.level.toLowerCase().includes(search.toLowerCase()) ||
    cls.academicYear.toLowerCase().includes(search.toLowerCase())
  );

  const resetForm = () => {
    setName('');
    setLevel('X');
    setAcademicYear('2025/2026');
    setErrorMsg('');
    setEditId(null);
    setIsFormOpen(false);
  };

  const handleEditClick = (cls: SchoolClass) => {
    setEditId(cls.id);
    setName(cls.name);
    setLevel(cls.level);
    setAcademicYear(cls.academicYear);
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim() || !level || !academicYear.trim()) {
      setErrorMsg('Semua kolom form wajib diisi!');
      return;
    }

    // Check duplicate class name
    const isDuplicate = classes.some(c => c.name.toLowerCase() === name.trim().toLowerCase() && c.id !== editId);
    if (isDuplicate) {
      setErrorMsg('Nama Kelas sudah terdaftar!');
      return;
    }

    if (editId) {
      dbInstance.updateClass(editId, { name: name.trim(), level, academicYear: academicYear.trim() });
    } else {
      dbInstance.addClass({ name: name.trim(), level, academicYear: academicYear.trim() });
    }

    // Refresh state
    setClasses(dbInstance.getClasses());
    resetForm();
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      dbInstance.deleteClass(deleteTargetId);
      setClasses(dbInstance.getClasses());
      setDeleteTargetId(null);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header and Add Button */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Layers className="w-6 h-6 text-[#03c3ec]" />
            Data Kelas
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Daftar kelas dan tahun ajaran yang sedang aktif saat ini.
          </p>
        </div>
        {!isFormOpen && canEdit && (
          <button
            onClick={() => setIsFormOpen(true)}
            className="px-4 py-2.5 bg-[#03c3ec] hover:bg-[#02b3d8] text-white rounded-xl font-semibold text-xs shadow-md shadow-[#03c3ec]/20 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Tambah Kelas Baru
          </button>
        )}
      </div>

      {/* Editor Block */}
      {isFormOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-md space-y-4"
        >
          <div className="flex justify-between items-center pb-3 border-b border-gray-50 dark:border-gray-800/40">
            <h3 className="font-bold text-gray-800 dark:text-gray-200">
              {editId ? 'Edit Kelas' : 'Tambah Kelas Baru'}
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

          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Nama Kelas
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Misal: X MIPA 1"
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-sm transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Tingkat Kelas
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-sm transition-colors"
              >
                {levelsList.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Tahun Ajaran
              </label>
              <input
                type="text"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="Misal: 2025/2026"
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-sm transition-colors"
              />
            </div>

            <div className="md:col-span-3 pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-semibold transition-all"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#03c3ec] hover:bg-[#02b3d8] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-[#03c3ec]/10"
              >
                <Save className="w-3.5 h-3.5" />
                {editId ? 'Simpan Perubahan' : 'Simpan Kelas'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* List Container */}
      <div className="bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs overflow-hidden">
        
        {/* Search bar inside list */}
        <div className="p-5 border-b border-gray-50 dark:border-gray-800/40 flex items-center justify-between gap-4">
          <div className="relative max-w-md w-full">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kelas atau tingkat..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-xs transition-colors"
            />
          </div>
          <span className="text-xs text-gray-400 font-mono">
            Total: {filteredClasses.length} records
          </span>
        </div>

        {/* Data Table */}
        {filteredClasses.length === 0 ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center">
            <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
            <p className="text-sm font-medium">Data kelas tidak ditemukan atau belum ditambahkan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">
                  <th className="py-4 px-6 w-20">No</th>
                  <th className="py-4 px-6">Nama Kelas</th>
                  <th className="py-4 px-6">Tingkat</th>
                  <th className="py-4 px-6">Tahun Ajaran</th>
                  {canEdit && <th className="py-4 px-6 text-right w-28">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                {filteredClasses.map((cls, idx) => (
                  <tr key={cls.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                    <td className="py-4 px-6 font-mono text-gray-400">{idx + 1}</td>
                    <td className="py-4 px-6 font-semibold text-gray-800 dark:text-gray-200">
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#03c3ec]/10 text-[#02b3d8]">
                        {cls.name}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-gray-600 dark:text-gray-400">{cls.level}</td>
                    <td className="py-4 px-6 text-gray-600 dark:text-gray-400 font-mono">{cls.academicYear}</td>
                    {canEdit && (
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEditClick(cls)}
                            className="p-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
                            title="Ubah Kelas"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(cls.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                            title="Hapus Kelas"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
                    Hapus Kelas
                  </h3>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">
                    Konfirmasi penghapusan data secara permanen
                  </p>
                </div>
              </div>

              <div className="space-y-3 my-5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-red-50/20 dark:bg-red-950/10 p-4 rounded-xl border border-red-100/50 dark:border-red-900/20">
                <p className="font-semibold text-red-600 dark:text-red-400">
                  Apakah Anda yakin ingin menghapus kelas ini?
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Menghapus kelas ini akan menghapus seluruh data siswa, absensi, nilai, dan jurnal yang terkait dengan kelas ini secara permanen dari sistem {dbInstance.getAppName().split(' ')[0]}. Tindakan ini tidak dapat dibatalkan.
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

    </div>
  );
}
