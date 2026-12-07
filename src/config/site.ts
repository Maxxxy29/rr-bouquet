export const SITE_CONFIG = {
  name: 'RR Bouquett',
  tagline: 'Setiap Buket Punya Cerita, Setiap Hadiah Punya Makna.',
  description: 'Rangkaian buket bunga cantik, kreatif, dan berkelas untuk wisuda, anniversary, ulang tahun, dan momen spesial Anda.',
  phoneRaw: '6285196254499', // WhatsApp format
  phoneDisplay: '0851-9625-4499',
  instagram: 'https://www.instagram.com/rrbouqett?xtok=MXVqMGFxZThyNjB2bA==',
  instagramHandle: '@rrbouqett',
  address: 'Indonesia',
  operatingHours: 'Setiap Hari: 08.00 - 20.00 WIB',
  orderLeadTime: 'Menerima pesanan H-1 & Same Day (konfirmasi via chat)',
};

/**
 * Normalize Indonesian phone number into WhatsApp international format (62...)
 */
export function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return SITE_CONFIG.phoneRaw;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

/**
 * Extract @handle from an Instagram URL or handle string
 */
export function extractInstagramHandle(urlOrHandle: string): string {
  const trimmed = urlOrHandle.trim();
  if (!trimmed) return SITE_CONFIG.instagramHandle;
  if (trimmed.startsWith('@')) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const segment = url.pathname.split('/').filter(Boolean)[0];
    return segment ? `@${segment}` : SITE_CONFIG.instagramHandle;
  } catch {
    return SITE_CONFIG.instagramHandle;
  }
}

/**
 * Generate dynamic WhatsApp order link
 */
export function getWhatsAppOrderUrl(
  productName: string,
  price: number,
  category?: string,
  phoneRaw: string = SITE_CONFIG.phoneRaw
): string {
  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(price);

  const message = `Halo RR Bouquett, saya tertarik memesan produk berikut dari website:
- *Nama Produk:* ${productName}
- *Perkiraan Harga:* ${formattedPrice}${category ? `\n- *Kategori:* ${category}` : ''}

Mohon info ketersediaan slot dan jadwal pengirimannya. Terima kasih!`;

  return `https://wa.me/${phoneRaw}?text=${encodeURIComponent(message)}`;
}

/**
 * Generate custom order WhatsApp link
 */
export function getWhatsAppCustomOrderUrl(phoneRaw: string = SITE_CONFIG.phoneRaw): string {
  const message = `Halo RR Bouquett, saya ingin konsultasi pemesanan buket kustom:
- *Acara/Momen:* (Wisuda / Anniversary / Ulang Tahun / Event)
- *Target Budget:* Rp ...
- *Tema Warna / Request Khusus:* ...

Mohon bantuan rekomendasi desain dan ketersediaan slotnya. Terima kasih!`;

  return `https://wa.me/${phoneRaw}?text=${encodeURIComponent(message)}`;
}

/**
 * Generate general consultation WhatsApp link
 */
export function getWhatsAppGeneralUrl(phoneRaw: string = SITE_CONFIG.phoneRaw): string {
  const message = `Halo RR Bouquett, saya ingin bertanya dan konsultasi seputar pemesanan buket bunga.`;
  return `https://wa.me/${phoneRaw}?text=${encodeURIComponent(message)}`;
}
