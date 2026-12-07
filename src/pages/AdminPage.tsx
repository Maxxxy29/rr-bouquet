import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  Plus,
  Trash2,
  Save,
  Sparkles,
  Check,
  Upload,
  Image as ImageIcon,
  Database,
  HelpCircle,
  X,
  ExternalLink,
  Lock,
  LogOut,
  Eye,
  EyeOff,
  Pencil,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { InstagramIcon } from '../components/InstagramIcon';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { CATEGORIES } from '../data/mockData';
import type { Product } from '../types';
import { useStoreSettings } from '../context/StoreSettingsContext';
import {
  isSupabaseConfigured,
  getAdminSession,
  onAdminAuthStateChange,
  signInAdmin,
  signOutAdmin,
  getAdminProducts,
  createProduct,
  updateProduct,
  toggleProductBestseller,
  removeProduct,
  uploadBouquetImage,
} from '../lib/supabase';

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80';

const INITIAL_FORM_STATE = {
  name: '',
  category: CATEGORIES[1],
  price: 150000,
  description: '',
  imageUrl: '',
  isBestseller: false,
  size: 'Medium' as 'Small' | 'Medium' | 'Large' | 'Extra Large',
};

export const AdminPage: React.FC = () => {
  const { phoneDisplay, instagram: currentInstagram, saveSettings } = useStoreSettings();

  // Auth state (hanya untuk halaman /admin)
  const [session, setSession] = useState<Session | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(isSupabaseConfigured);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard state
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [actionError, setActionError] = useState('');

  // Store settings form (draft null berarti pakai nilai terbaru dari context)
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [instagramDraft, setInstagramDraft] = useState<string | null>(null);
  const phone = phoneDraft ?? phoneDisplay;
  const instagram = instagramDraft ?? currentInstagram;
  const [savingSettings, setSavingSettings] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  // Add / Edit product modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [productForm, setProductForm] = useState(INITIAL_FORM_STATE);

  // Monitor Supabase admin auth session
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let mounted = true;
    getAdminSession().then((activeSession) => {
      if (!mounted) return;
      setSession(activeSession);
      setCheckingAuth(false);
    });

    const unsubscribe = onAdminAuthStateChange((newSession) => {
      setSession(newSession);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const canManage = !isSupabaseConfigured || Boolean(session);
  const loading = canManage && !productsLoaded;

  // Load products when authorized
  useEffect(() => {
    if (!canManage) return;

    let mounted = true;
    getAdminProducts()
      .then((data) => {
        if (!mounted) return;
        setProducts(data);
        setProductsLoaded(true);
      })
      .catch((err) => {
        if (!mounted) return;
        setActionError(err instanceof Error ? err.message : 'Gagal memuat data katalog.');
        setProductsLoaded(true);
      });

    return () => {
      mounted = false;
    };
  }, [canManage]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const activeSession = await signInAdmin(loginEmail, loginPassword);
      setSession(activeSession);
      setLoginPassword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login gagal.';
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setLoginError('Email atau password admin salah.');
      } else {
        setLoginError(msg);
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await signOutAdmin();
      setSession(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal keluar dari sesi admin.');
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setProductForm(INITIAL_FORM_STATE);
    setImageFile(null);
    setImagePreview('');
    setActionError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      category: product.category,
      price: product.price,
      description: product.description,
      imageUrl: product.imageUrl,
      isBestseller: Boolean(product.isBestseller),
      size: product.size || 'Medium',
    });
    setImageFile(null);
    setImagePreview(product.imageUrl);
    setActionError('');
    setIsModalOpen(true);
  };

  const closeProductModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setImageFile(null);
    setImagePreview('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        setActionError('Ukuran foto maksimal 5 MB.');
        return;
      }
      setActionError('');
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleToggleBestseller = async (id: string, currentStatus = false) => {
    setActionError('');
    try {
      const updatedStatus = await toggleProductBestseller(id, currentStatus);
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, isBestseller: updatedStatus } : p))
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memperbarui status bestseller.');
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    setActionError('');
    setDeletingProduct(true);
    try {
      await removeProduct(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menghapus produk.');
      setDeleteTarget(null);
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) return;

    setActionError('');
    setSavingProduct(true);
    try {
      let finalImageUrl = productForm.imageUrl.trim();
      if (imageFile) {
        finalImageUrl = await uploadBouquetImage(imageFile);
      }
      if (!finalImageUrl) {
        finalImageUrl = DEFAULT_IMAGE;
      }

      const slug = productForm.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-');

      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, {
          name: productForm.name.trim(),
          slug: slug || editingProduct.slug,
          price: Number(productForm.price),
          category: productForm.category,
          description: productForm.description.trim(),
          imageUrl: finalImageUrl,
          isBestseller: productForm.isBestseller,
          size: productForm.size,
        });
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      } else {
        const created = await createProduct({
          name: productForm.name.trim(),
          slug: slug || `buket-${Date.now()}`,
          price: Number(productForm.price),
          category: productForm.category,
          description: productForm.description.trim(),
          imageUrl: finalImageUrl,
          isBestseller: productForm.isBestseller,
          size: productForm.size,
          includes: ['Wrapping Waterproof', 'Gratis Kartu Ucapan'],
        });
        setProducts((prev) => [created, ...prev]);
      }

      closeProductModal();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyimpan data buket.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSavingSettings(true);
    try {
      await saveSettings(phone, instagram);
      setPhoneDraft(null);
      setInstagramDraft(null);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan toko.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Loading session check
  if (checkingAuth) {
    return (
      <div className="min-h-[75vh] bg-stone-100 flex items-center justify-center px-4">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-stone-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-stone-500">Memeriksa sesi admin...</p>
        </div>
      </div>
    );
  }

  // Admin Login Screen (ketika Supabase terhubung dan admin belum login)
  if (isSupabaseConfigured && !session) {
    return (
      <div className="min-h-[80vh] bg-stone-100 flex items-center justify-center py-12 px-4 sm:px-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-lg p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-900 flex items-center justify-center mx-auto mb-3 border border-rose-100">
              <Lock className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full">
              Admin Only
            </span>
            <h1 className="font-serif text-2xl font-bold text-stone-900 mt-3">
              Login Dashboard Admin
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              Masuk dengan akun admin Supabase untuk mengelola katalog RR Bouquett.
            </p>
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-stone-700 mb-1">
                Email Admin
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@rrbouquett.com"
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900"
              />
            </div>

            <div>
              <label className="block font-medium text-stone-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full p-2.5 pr-10 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white font-semibold rounded-lg shadow transition"
            >
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-stone-900 transition">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Website</span>
            </Link>
            <span>Pengunjung tidak perlu login</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Admin Header with Supabase Status Indicator */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="bg-rose-100 text-rose-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                CMS Panel
              </span>

              {isSupabaseConfigured ? (
                <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Terhubung ke Supabase ({session?.user.email})
                </span>
              ) : (
                <button
                  onClick={() => setShowSetupGuide(true)}
                  className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-medium px-2.5 py-0.5 rounded-full transition"
                >
                  <Database className="w-3.5 h-3.5 text-amber-600" />
                  Mode Lokal — Klik untuk Hubungkan Cloud
                </button>
              )}
            </div>

            <h1 className="font-serif text-2xl font-bold text-stone-900">
              Dashboard Manajemen RR Bouquett
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              Upload foto buket langsung dari galeri HP/laptop, kelola harga, dan tandai bestseller.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowSetupGuide(true)}
              className="p-2.5 text-stone-600 hover:text-stone-900 rounded-full border border-stone-200 hover:bg-stone-50 transition"
              title="Panduan Supabase & Render"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-full shadow-md transition"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Buket Baru</span>
            </button>
            {isSupabaseConfigured && session && (
              <button
                onClick={handleAdminLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold rounded-full transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            )}
          </div>
        </div>

        {/* Action Error Banner */}
        {actionError && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              onClick={() => setActionError('')}
              className="text-red-500 hover:text-red-700"
              aria-label="Tutup pesan error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Modal Panduan Supabase + Render */}
        {showSetupGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-4">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-serif text-lg font-bold text-stone-900">
                    Panduan Setup GitHub + Supabase + Render
                  </h3>
                </div>
                <button
                  onClick={() => setShowSetupGuide(false)}
                  className="text-stone-400 hover:text-stone-600 p-1 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs text-stone-600 leading-relaxed">
                <p>
                  Seluruh katalog, kontak toko, dan foto buket tersimpan di Supabase, sedangkan website di-host secara otomatis lewat GitHub dan Render:
                </p>
                <ol className="list-decimal pl-4 space-y-2">
                  <li>
                    Buka{' '}
                    <strong>
                      <a
                        href="https://supabase.com"
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-700 underline inline-flex items-center gap-1"
                      >
                        supabase.com <ExternalLink className="w-3 h-3" />
                      </a>
                    </strong>{' '}
                    lalu jalankan isi file <code>supabase/schema.sql</code> di menu <strong>SQL Editor</strong>.
                  </li>
                  <li>
                    Buka <strong>Authentication -&gt; Users -&gt; Add user</strong> untuk membuat email &amp; password Admin. Matikan opsi <em>Allow new users to sign up</em> di <strong>Authentication -&gt; Sign In / Providers</strong> agar orang luar tidak bisa mendaftar.
                  </li>
                  <li>
                    Salin <strong>Project URL</strong> dan <strong>anon/publishable key</strong> dari <strong>Project Settings -&gt; API</strong> ke file <code>.env</code> (lokal) dan ke <strong>Environment Variables</strong> di Render.
                  </li>
                  <li>
                    Push repo ke <strong>GitHub</strong>, lalu hubungkan ke <strong>Render Static Site</strong> (atau Blueprint <code>render.yaml</code>) dengan Build Command <code>npm ci &amp;&amp; npm run build</code>, Publish Directory <code>dist</code>, dan Rewrite <code>/* -&gt; /index.html</code>.
                  </li>
                </ol>
              </div>

              <div className="mt-6 pt-4 border-t border-stone-100 flex justify-end">
                <button
                  onClick={() => setShowSetupGuide(false)}
                  className="px-5 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800"
                >
                  Tutup Panduan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Store Settings Form */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-stone-900 mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Pengaturan Kontak Cepat
          </h2>

          <form onSubmit={handleSaveSettings} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Nomor WhatsApp Toko
              </label>
              <div className="flex items-center gap-2">
                <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="0851-9625-4499"
                  className="w-full text-xs p-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Tautan Instagram
              </label>
              <div className="flex items-center gap-2">
                <InstagramIcon className="w-4 h-4 text-pink-600" />
                <input
                  type="text"
                  required
                  value={instagram}
                  onChange={(e) => setInstagramDraft(e.target.value)}
                  placeholder="https://www.instagram.com/rrbouqett"
                  className="w-full text-xs p-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
              </div>
            </div>

            <div className="sm:col-span-2 flex items-center justify-end pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow transition"
              >
                {isSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                <span>
                  {savingSettings ? 'Menyimpan...' : isSaved ? 'Tersimpan!' : 'Simpan Pengaturan'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Modal Tambah / Edit Buket */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 my-8">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-4">
                <h3 className="font-serif text-lg font-bold text-stone-900">
                  {editingProduct ? 'Edit Detail Buket' : 'Tambah Buket Baru ke Katalog'}
                </h3>
                <button
                  type="button"
                  onClick={closeProductModal}
                  className="text-stone-400 hover:text-stone-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
                {/* Image Upload Box */}
                <div>
                  <label className="block font-medium text-stone-700 mb-1">
                    Foto Buket Asli (Pilih dari HP / Laptop)
                  </label>

                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-stone-300 border-dashed rounded-xl hover:border-stone-400 transition bg-stone-50/60 relative cursor-pointer group">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />

                    {imagePreview ? (
                      <div className="text-center">
                        <img
                          src={imagePreview}
                          alt="Preview Buket"
                          className="h-36 w-auto object-cover rounded-lg mx-auto shadow-md"
                        />
                        <p className="mt-2 text-stone-500 text-[11px]">
                          Klik untuk mengganti foto yang dipilih
                        </p>
                      </div>
                    ) : (
                      <div className="text-center space-y-1">
                        <Upload className="mx-auto h-8 w-8 text-stone-400 group-hover:text-stone-600 transition" />
                        <div className="text-stone-600">
                          <span className="font-semibold text-rose-800">Klik untuk upload foto</span>{' '}
                          atau seret foto ke sini
                        </div>
                        <p className="text-[10px] text-stone-400">
                          Format JPG, PNG, WEBP (Maks 5 MB)
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Or Manual URL option */}
                  <div className="mt-2 flex items-center gap-2">
                    <ImageIcon className="w-3.5 h-3.5 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Atau tempel URL gambar jika ada..."
                      value={productForm.imageUrl}
                      onChange={(e) => {
                        setProductForm({ ...productForm, imageUrl: e.target.value });
                        if (!imageFile) setImagePreview(e.target.value);
                      }}
                      className="flex-1 p-1.5 text-[11px] bg-stone-50 border border-stone-200 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-stone-700 mb-1">Nama Buket</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="Contoh: Buket Mawar Peach Exclusive"
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-stone-700 mb-1">Kategori</label>
                    <select
                      value={productForm.category}
                      onChange={(e) =>
                        setProductForm({ ...productForm, category: e.target.value })
                      }
                      className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg"
                    >
                      {CATEGORIES.filter((c) => c !== 'Semua').map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">Ukuran</label>
                    <select
                      value={productForm.size}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          size: e.target.value as Product['size'] & string,
                        })
                      }
                      className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg"
                    >
                      <option value="Small">Small</option>
                      <option value="Medium">Medium</option>
                      <option value="Large">Large</option>
                      <option value="Extra Large">Extra Large</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-stone-700 mb-1">Harga (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, price: Number(e.target.value) })
                    }
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700 mb-1">Deskripsi Singkat</label>
                  <textarea
                    rows={3}
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm({ ...productForm, description: e.target.value })
                    }
                    placeholder="Penjelasan buket, warna bunga, dan kertas wrap..."
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="bestseller-check"
                    checked={productForm.isBestseller}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isBestseller: e.target.checked })
                    }
                    className="w-4 h-4 text-stone-900 rounded"
                  />
                  <label htmlFor="bestseller-check" className="text-stone-700">
                    Tampilkan sebagai Bestseller di Halaman Beranda
                  </label>
                </div>

                <div className="pt-4 flex justify-end gap-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={closeProductModal}
                    className="px-4 py-2 border border-stone-300 rounded-lg text-stone-700 hover:bg-stone-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="px-5 py-2 bg-stone-900 text-white rounded-lg hover:bg-stone-800 disabled:opacity-50 flex items-center gap-2"
                  >
                    {savingProduct
                      ? 'Menyimpan Buket...'
                      : editingProduct
                      ? 'Simpan Perubahan'
                      : 'Simpan Buket'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Product Catalog List */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-stone-100 flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-stone-900">
              Daftar Buket ({products.length} Produk)
            </h2>
            <span className="text-xs text-stone-500">
              {products.filter((p) => p.isBestseller).length} Ditandai Bestseller
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-stone-500">
              Memuat data katalog...
            </div>
          ) : products.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-500">
              Belum ada produk di katalog. Klik <strong>Tambah Buket Baru</strong> untuk mulai mengisi.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 font-semibold uppercase tracking-wider border-b border-stone-200">
                    <th className="py-3 px-4">Foto</th>
                    <th className="py-3 px-4">Nama Produk</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Harga</th>
                    <th className="py-3 px-4 text-center">Bestseller (Beranda)</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {products.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50/80 transition">
                      <td className="py-3 px-4">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-14 object-cover rounded-md shadow-sm"
                        />
                      </td>
                      <td className="py-3 px-4 font-medium text-stone-900">
                        <div>{item.name}</div>
                        <span className="text-[10px] text-stone-400">{item.size || 'Medium'}</span>
                      </td>
                      <td className="py-3 px-4 text-stone-600">{item.category}</td>
                      <td className="py-3 px-4 font-semibold text-stone-800">
                        Rp {item.price.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleToggleBestseller(item.id, item.isBestseller)}
                          className={`px-3 py-1 rounded-full text-[10px] font-semibold transition ${
                            item.isBestseller
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-stone-100 text-stone-400 hover:text-stone-600'
                          }`}
                        >
                          {item.isBestseller ? '★ Aktif di Beranda' : 'Jadikan Bestseller'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-1.5 text-stone-400 hover:text-stone-900 rounded-lg hover:bg-stone-100 transition"
                            title="Edit Buket"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                            title="Hapus Buket"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Konfirmasi Hapus Buket */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-stone-200">
              <h3 className="font-serif text-lg font-bold text-stone-900">
                Hapus Buket?
              </h3>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Buket <strong>{deleteTarget.name}</strong> akan dihapus permanen dari katalog. Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="mt-5 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  disabled={deletingProduct}
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 border border-stone-300 rounded-lg text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deletingProduct}
                  onClick={handleConfirmDeleteProduct}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg disabled:opacity-50"
                >
                  {deletingProduct ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
