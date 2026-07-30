/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Edit2, Trash2, Search, X, UserCheck, AlertCircle, Save, Phone, Mail, FileText } from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { KepsekAccount } from '../types';

interface KepsekViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
}

export default function KepsekView({ userRole = 'teacher' }: KepsekViewProps) {
  const [kepsekList, setKepsekList] = useState<KepsekAccount[]>(dbInstance.getKepsekAccounts());
  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const currentEmail = dbInstance.getCurrentUserEmail();
  const isRonalHasan = currentEmail.toLowerCase().trim() === 'ronalhasan644@gmail.com';
  const canEdit = userRole === 'admin' || isRonalHasan;

  // Sync state with Supabase/Storage in real-time
  React.useEffect(() => {
    const handleSync = () => {
      setKepsekList(dbInstance.getKepsekAccounts());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    window.addEventListener('guruku_profile_updated', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
      window.removeEventListener('guruku_profile_updated', handleSync);
    };
  }, []);

  const filteredList = kepsekList.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) || 
    item.nip.toLowerCase().includes(search.toLowerCase()) || 
    item.email.toLowerCase().includes(search.toLowerCase())
  );

  const resetForm = () => {
    setName('');
    setNip('');
    setEmail('');
    setPassword('');
    setPhone('');
    setErrorMsg('');
    setEditId(null);
    setIsFormOpen(false);
  };

  const handleEditClick = (item: KepsekAccount) => {
    setEditId(item.id);
    setName(item.name);
    setNip(item.nip);
    setEmail(item.email);
    setPassword(item.password || 'password123');
    setPhone(item.phone);
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim() || !nip.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg('Semua kolom bertanda bintang wajib diisi!');
      return;
    }

    if (editId) {
      dbInstance.updateKepsekAccount(editId, {
        name: name.trim(),
        nip: nip.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: password.trim() || undefined
      });
    } else {
      dbInstance.addKepsekAccount({
        name: name.trim(),
        nip: nip.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: password.trim() || 'password123'
      });
    }

    setKepsekList(dbInstance.getKepsekAccounts());
    resetForm();
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      dbInstance.deleteKepsekAccount(deleteTargetId);
      setKepsekList(dbInstance.getKepsekAccounts());
      setDeleteTargetId(null);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-5 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
              <UserCheck className="w-5 h-5" />
            </div>
            <h1 className="text-base font-bold text-gray-800 dark:text-gray-100 tracking-tight uppercase">
              Data Kepala Sekolah
            </h1>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            {canEdit 
              ? 'Kelola akun Kepala Sekolah yang memantau perkembangan akademik.' 
              : 'Daftar Kepala Sekolah resmi yang memantau perkembangan akademik sekolah.'}
          </p>
        </div>

        {canEdit && (
          <button
            onClick={() => { resetForm(); setIsFormOpen(true); }}
            className="px-4 py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#696cff]/10 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Kepala Sekolah
          </button>
        )}
      </div>

      {/* SEARCH AND CONTAINER */}
      <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-50 dark:border-gray-800/40 bg-gray-50/20 dark:bg-[#191926]/20">
          <div className="relative max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Cari Kepala Sekolah berdasarkan nama, NIP atau email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-100 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
            />
          </div>
        </div>

        {filteredList.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <div className="w-14 h-14 rounded-full bg-gray-50 dark:bg-gray-800/40 flex items-center justify-center mx-auto mb-3.5">
              <UserCheck className="w-7 h-7 text-gray-300" />
            </div>
            <p className="font-bold text-xs text-gray-700 dark:text-gray-300">Kepala Sekolah Tidak Ditemukan</p>
            <p className="text-[11px] text-gray-400 mt-1 max-w-xs mx-auto">
              Tidak ada data Kepala Sekolah terdaftar atau hasil pencarian tidak cocok.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-50 dark:border-gray-800/40 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 bg-gray-50/50 dark:bg-[#191926]/40">
                  <th className="py-4 px-6">Nama Kepala Sekolah</th>
                  <th className="py-4 px-6">NIP / Kredensial</th>
                  <th className="py-4 px-6">Detail Kontak</th>
                  {canEdit && <th className="py-4 px-6 text-center">Tindakan</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-xs text-gray-600 dark:text-gray-300">
                {filteredList.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/40 dark:hover:bg-[#1c1c2b]/30 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-purple-500/10 dark:bg-purple-500/20 flex items-center justify-center text-purple-500 font-bold text-sm">
                          {item.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className="block font-semibold text-gray-800 dark:text-gray-100">{item.name}</span>
                          <span className="block text-[10px] text-purple-500 font-semibold font-mono tracking-wider">ROLE: KEPALA SEKOLAH</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-mono font-semibold text-gray-500 dark:text-gray-400">
                      NIP. {item.nip}
                    </td>
                    <td className="py-4 px-6">
                      <div className="space-y-1 text-[11px]">
                        <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                          <Mail className="w-3.5 h-3.5 text-gray-400" />
                          {item.email}
                        </span>
                        <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          {item.phone || '-'}
                        </span>
                      </div>
                    </td>
                    {canEdit && (
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEditClick(item)}
                            className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/40 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(item.id)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-500 hover:text-red-600 transition-colors cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* FORM MODAL: ADD / EDIT */}
      <AnimatePresence>
        {isFormOpen && (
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
                  <UserCheck className="w-4.5 h-4.5 text-purple-500" />
                  {editId ? 'Ubah Akun Kepsek' : 'Tambah Kepala Sekolah'}
                </h3>
                <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Drs. H. Ahmad Sudrajat, M.Pd."
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">NIP / Kredensial *</label>
                  <input
                    type="text"
                    required
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="Masukkan NIP resmi"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Alamat Email / Username *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Contoh: kepsek@sekolah.sch.id"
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
                    placeholder="Sandi login akun"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Nomor HP / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 0812345678"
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
                    className="flex-1 py-2.5 bg-purple-500 hover:bg-purple-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-purple-500/10 transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    Simpan Data
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRM DELETE MODAL */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-black/50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 text-center z-10"
            >
              <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/20 text-red-500 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm mb-1.5 uppercase tracking-wider">
                Hapus Akun Kepala Sekolah?
              </h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mb-6 leading-relaxed">
                Tindakan ini permanen. Akun Kepala Sekolah yang bersangkutan tidak akan dapat masuk kembali ke portal pengawasan.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Hapus Permanen
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
