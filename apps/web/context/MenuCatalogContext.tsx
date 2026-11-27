import React, { createContext, useContext, useEffect, useState } from 'react';
import { PERMISSION_REGISTRY } from '../utils/rbacPermissions';

export interface MenuCatalogEntry {
  key: string;
  name: string;
  description: string;
  category: string;
  sortOrder: number;
}

interface MenuCatalogContextType {
  entries: Record<string, MenuCatalogEntry>;
  getName: (key: string) => string;
  getDescription: (key: string) => string;
  getCategory: (key: string) => string;
  // Sort position from the database (superadmin-controlled, see Menu RBAC page). Falls back to a
  // large number for unknown keys so they sort last rather than colliding at 0.
  getOrder: (key: string) => number;
}

const API_URL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api');

const MenuCatalogContext = createContext<MenuCatalogContextType | undefined>(undefined);

// Fetched once on app boot from /api/public/menu-permissions (database-backed, editable by
// superadmin). Falls back to the static PERMISSION_REGISTRY whenever a key is missing from the
// fetched catalog (fetch still loading, request failed, or a brand-new key not seeded yet) so the
// sidebar/RbacGuard never render a blank label.
export const MenuCatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [entries, setEntries] = useState<Record<string, MenuCatalogEntry>>({});

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/public/menu-permissions`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.statusText))))
      .then((data: { items: MenuCatalogEntry[] }) => {
        if (cancelled) return;
        const map: Record<string, MenuCatalogEntry> = {};
        (data.items || []).forEach((item) => {
          map[item.key] = item;
        });
        setEntries(map);
      })
      .catch((error) => console.error('Gagal memuat katalog menu RBAC', error));
    return () => {
      cancelled = true;
    };
  }, []);

  const getName = (key: string) => entries[key]?.name || PERMISSION_REGISTRY[key]?.name || key;
  const getDescription = (key: string) => entries[key]?.description || PERMISSION_REGISTRY[key]?.description || '';
  const getCategory = (key: string) => entries[key]?.category || PERMISSION_REGISTRY[key]?.category || '';
  const getOrder = (key: string) => entries[key]?.sortOrder ?? 9999;

  return (
    <MenuCatalogContext.Provider value={{ entries, getName, getDescription, getCategory, getOrder }}>
      {children}
    </MenuCatalogContext.Provider>
  );
};

export const useMenuCatalog = () => {
  const context = useContext(MenuCatalogContext);
  if (context === undefined) {
    throw new Error('useMenuCatalog must be used within a MenuCatalogProvider');
  }
  return context;
};
