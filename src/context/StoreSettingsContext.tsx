import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  SITE_CONFIG,
  normalizeWhatsAppPhone,
  extractInstagramHandle,
  getWhatsAppOrderUrl as buildWhatsAppOrderUrl,
  getWhatsAppCustomOrderUrl as buildWhatsAppCustomOrderUrl,
  getWhatsAppGeneralUrl as buildWhatsAppGeneralUrl,
} from '../config/site';
import { getStoreSettings, updateStoreSettings } from '../lib/supabase';

interface StoreSettingsContextValue {
  phoneDisplay: string;
  phoneRaw: string;
  instagram: string;
  instagramHandle: string;
  saveSettings: (phoneNumber: string, instagramUrl: string) => Promise<void>;
  getWhatsAppOrderUrl: (productName: string, price: number, category?: string) => string;
  getWhatsAppCustomOrderUrl: () => string;
  getWhatsAppGeneralUrl: () => string;
}

const StoreSettingsContext = createContext<StoreSettingsContextValue | null>(null);

export const StoreSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [phoneDisplay, setPhoneDisplay] = useState(SITE_CONFIG.phoneDisplay);
  const [instagram, setInstagram] = useState(SITE_CONFIG.instagram);

  useEffect(() => {
    let active = true;
    getStoreSettings().then((data) => {
      if (!active) return;
      if (data.phoneNumber) setPhoneDisplay(data.phoneNumber);
      if (data.instagramUrl) setInstagram(data.instagramUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const saveSettings = useCallback(async (phoneNumber: string, instagramUrl: string) => {
    const saved = await updateStoreSettings({ phoneNumber, instagramUrl });
    setPhoneDisplay(saved.phoneNumber);
    setInstagram(saved.instagramUrl);
  }, []);

  const phoneRaw = useMemo(() => normalizeWhatsAppPhone(phoneDisplay), [phoneDisplay]);
  const instagramHandle = useMemo(() => extractInstagramHandle(instagram), [instagram]);

  const value = useMemo<StoreSettingsContextValue>(
    () => ({
      phoneDisplay,
      phoneRaw,
      instagram,
      instagramHandle,
      saveSettings,
      getWhatsAppOrderUrl: (productName, price, category) =>
        buildWhatsAppOrderUrl(productName, price, category, phoneRaw),
      getWhatsAppCustomOrderUrl: () => buildWhatsAppCustomOrderUrl(phoneRaw),
      getWhatsAppGeneralUrl: () => buildWhatsAppGeneralUrl(phoneRaw),
    }),
    [phoneDisplay, phoneRaw, instagram, instagramHandle, saveSettings]
  );

  return (
    <StoreSettingsContext.Provider value={value}>
      {children}
    </StoreSettingsContext.Provider>
  );
};

export function useStoreSettings(): StoreSettingsContextValue {
  const ctx = useContext(StoreSettingsContext);
  if (!ctx) {
    throw new Error('useStoreSettings must be used within StoreSettingsProvider');
  }
  return ctx;
}
