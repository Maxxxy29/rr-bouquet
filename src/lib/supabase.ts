import { createClient, type Session } from '@supabase/supabase-js';
import type { Product } from '../types';
import { INITIAL_PRODUCTS } from '../data/mockData';
import { SITE_CONFIG } from '../config/site';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('https://')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const STORAGE_KEY = 'rr_bouquet_products_v1';
const SETTINGS_STORAGE_KEY = 'rr_bouquet_settings_v1';

export interface StoreSettingsData {
  phoneNumber: string;
  instagramUrl: string;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  category: string;
  description: string | null;
  image_url: string;
  is_bestseller: boolean | null;
  size: Product['size'] | null;
  includes: string[] | null;
}

function mapProductRow(item: ProductRow): Product {
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    price: Number(item.price),
    category: item.category,
    description: item.description || '',
    imageUrl: item.image_url,
    isBestseller: Boolean(item.is_bestseller),
    size: item.size || 'Medium',
    includes: item.includes || ['Wrapping Waterproof', 'Gratis Kartu Ucapan'],
  };
}

function getLocalProducts(): Product[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to read from localStorage', e);
  }
  return INITIAL_PRODUCTS;
}

function saveLocalProducts(products: Product[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch (e) {
    console.error('Failed to save to localStorage', e);
  }
}

function getLocalSettings(): StoreSettingsData {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to read settings from localStorage', e);
  }
  return {
    phoneNumber: SITE_CONFIG.phoneDisplay,
    instagramUrl: SITE_CONFIG.instagram,
  };
}

function saveLocalSettings(settings: StoreSettingsData) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings to localStorage', e);
  }
}

// ========================================================
// ADMIN AUTHENTICATION (Hanya untuk halaman /admin)
// ========================================================

export async function getAdminSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.error('Failed to get admin session:', error);
    return null;
  }
  return data.session;
}

export function onAdminAuthStateChange(
  callback: (session: Session | null) => void
): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => data.subscription.unsubscribe();
}

export async function signInAdmin(email: string, password: string): Promise<Session> {
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi pada environment variables.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw error;
  }
  if (!data.session) {
    throw new Error('Login gagal: sesi admin tidak ditemukan.');
  }
  return data.session;
}

export async function signOutAdmin(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

// ========================================================
// PRODUCTS (Public Read, Admin-only Write)
// ========================================================

export async function getProducts(): Promise<Product[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data ?? []).map((item) => mapProductRow(item as ProductRow));
    } catch (err) {
      console.warn('Could not fetch from Supabase, falling back to local data', err);
    }
  }
  return getLocalProducts();
}

export async function getAdminProducts(): Promise<Product[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message || 'Gagal memuat produk dari Supabase.');
    }
    return (data ?? []).map((item) => mapProductRow(item as ProductRow));
  }
  return getLocalProducts();
}

export async function createProduct(product: Omit<Product, 'id'>): Promise<Product> {
  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .insert([
        {
          name: product.name,
          slug: product.slug,
          price: product.price,
          category: product.category,
          description: product.description,
          image_url: product.imageUrl,
          is_bestseller: product.isBestseller ?? false,
          size: product.size ?? 'Medium',
          includes: product.includes ?? ['Wrapping Waterproof', 'Gratis Kartu Ucapan'],
        },
      ])
      .select()
      .single();

    if (error) {
      throw new Error(error.message || 'Gagal menyimpan produk ke Supabase.');
    }
    if (data) {
      return mapProductRow(data as ProductRow);
    }
  }

  const fullProduct: Product = { ...product, id: `prod-${Date.now()}` };
  const current = getLocalProducts();
  saveLocalProducts([fullProduct, ...current]);
  return fullProduct;
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, 'id'>>
): Promise<Product> {
  if (supabase) {
    const payload: Record<string, unknown> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.slug !== undefined) payload.slug = updates.slug;
    if (updates.price !== undefined) payload.price = updates.price;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl;
    if (updates.isBestseller !== undefined) payload.is_bestseller = updates.isBestseller;
    if (updates.size !== undefined) payload.size = updates.size;
    if (updates.includes !== undefined) payload.includes = updates.includes;

    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message || 'Gagal memperbarui produk di Supabase.');
    }
    if (data) {
      return mapProductRow(data as ProductRow);
    }
  }

  const current = getLocalProducts();
  let updatedItem: Product | null = null;
  const updated = current.map((p) => {
    if (p.id === id) {
      updatedItem = { ...p, ...updates };
      return updatedItem;
    }
    return p;
  });
  saveLocalProducts(updated);
  if (!updatedItem) {
    throw new Error('Produk tidak ditemukan.');
  }
  return updatedItem;
}

export async function toggleProductBestseller(
  id: string,
  currentStatus: boolean
): Promise<boolean> {
  const newStatus = !currentStatus;

  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .update({ is_bestseller: newStatus })
      .eq('id', id)
      .select('id, is_bestseller');

    if (error) {
      throw new Error(error.message || 'Gagal mengubah status bestseller.');
    }
    if (!data || data.length === 0) {
      throw new Error(
        'Status bestseller tidak berubah di database. Pastikan sesi login admin valid dan policy UPDATE di Supabase aktif.'
      );
    }
    return newStatus;
  }

  const current = getLocalProducts();
  const updated = current.map((p) => (p.id === id ? { ...p, isBestseller: newStatus } : p));
  saveLocalProducts(updated);
  return newStatus;
}

export async function removeProduct(id: string): Promise<boolean> {
  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      throw new Error(error.message || 'Gagal menghapus produk dari Supabase.');
    }
    if (!data || data.length === 0) {
      throw new Error(
        'Produk gagal terhapus di database (0 baris terhapus). Pastikan Anda sudah menjalankan ulang supabase/schema.sql dan login sebagai admin.'
      );
    }
    return true;
  }

  const current = getLocalProducts();
  saveLocalProducts(current.filter((p) => p.id !== id));
  return true;
}

export async function uploadBouquetImage(file: File): Promise<string> {
  if (supabase) {
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `bouquet-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
    const filePath = `uploads/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('bouquets')
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) {
      throw new Error(uploadError.message || 'Gagal mengupload foto ke Supabase Storage.');
    }

    const { data } = supabase.storage.from('bouquets').getPublicUrl(filePath);
    if (!data?.publicUrl) {
      throw new Error('Gagal mendapatkan URL publik gambar.');
    }
    return data.publicUrl;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Gagal membaca file gambar lokal.'));
    reader.readAsDataURL(file);
  });
}

// ========================================================
// STORE SETTINGS (Public Read, Admin-only Write)
// ========================================================

export async function getStoreSettings(): Promise<StoreSettingsData> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('store_settings')
        .select('key, value');

      if (error) throw error;
      if (data && data.length > 0) {
        const map = new Map<string, string>(
          data.map((row: { key: string; value: string }) => [row.key, row.value])
        );
        return {
          phoneNumber: map.get('phone_number') || SITE_CONFIG.phoneDisplay,
          instagramUrl: map.get('instagram_url') || SITE_CONFIG.instagram,
        };
      }
    } catch (err) {
      console.warn('Could not fetch store_settings from Supabase, using fallback', err);
    }
  }
  return getLocalSettings();
}

export async function updateStoreSettings(
  settings: StoreSettingsData
): Promise<StoreSettingsData> {
  if (supabase) {
    const { error } = await supabase.from('store_settings').upsert(
      [
        {
          key: 'phone_number',
          value: settings.phoneNumber.trim(),
          updated_at: new Date().toISOString(),
        },
        {
          key: 'instagram_url',
          value: settings.instagramUrl.trim(),
          updated_at: new Date().toISOString(),
        },
      ],
      { onConflict: 'key' }
    );

    if (error) {
      throw new Error(error.message || 'Gagal menyimpan pengaturan toko ke Supabase.');
    }
    return settings;
  }

  saveLocalSettings(settings);
  return settings;
}
