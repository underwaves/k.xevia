import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '@/config/site.config';
import type { Category } from '@/types';

interface ZoneCounts {
  preorder: number;
  giveaway: number;
  sale: number;
}

interface SiteContextValue {
  config: SiteConfig;
  categories: Category[];
  zoneCounts: ZoneCounts;
  loading: boolean;
  refreshConfig: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);
const BGM_CACHE_KEY = 'xevie_bgm_cache_v1';

function getInitialCachedConfig(): SiteConfig {
  try {
    const raw = localStorage.getItem(BGM_CACHE_KEY);
    if (!raw) return DEFAULT_SITE_CONFIG;
    const cachedBgm = JSON.parse(raw) as Partial<SiteConfig['bgm']>;
    return {
      ...DEFAULT_SITE_CONFIG,
      bgm: {
        ...DEFAULT_SITE_CONFIG.bgm,
        ...cachedBgm,
      },
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<SiteConfig>(getInitialCachedConfig);
  const [categories, setCategories] = useState<Category[]>([]);
  const [zoneCounts, setZoneCounts] = useState<ZoneCounts>({
    preorder: 0,
    giveaway: 0,
    sale: 0,
  });
  const [loading, setLoading] = useState(true);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return;
      const data = await res.json();
      if (data.config) {
        setConfig(data.config);
        try {
          if (data.config.bgm) {
            localStorage.setItem(BGM_CACHE_KEY, JSON.stringify(data.config.bgm));
          }
        } catch {
          // ignore storage quota errors
        }
      }
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (data.zoneCounts) setZoneCounts(data.zoneCounts);
    } catch {
      // keep default config
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  return (
    <SiteContext.Provider value={{ config, categories, zoneCounts, loading, refreshConfig }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within SiteProvider');
  return ctx;
}
