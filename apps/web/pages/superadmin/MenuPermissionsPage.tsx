import React, { useEffect, useMemo, useState } from 'react';
import { ListChecks, Save, RotateCcw, AlertCircle, CheckCircle2, ChevronUp, ChevronDown } from 'lucide-react';
import { superadminService } from '../../services/superadminService';
import { MenuPermission } from '../../types';

type Draft = { name: string; description: string };

const MenuPermissionsPage: React.FC = () => {
  const [items, setItems] = useState<MenuPermission[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [categoryNameDrafts, setCategoryNameDrafts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    setIsLoading(true);
    try {
      const res = await superadminService.getMenuPermissions();
      setItems(res.items);
      const nextDrafts: Record<string, Draft> = {};
      const nextCategoryDrafts: Record<string, string> = {};
      res.items.forEach((item) => {
        nextDrafts[item.key] = { name: item.name, description: item.description };
        nextCategoryDrafts[item.category] = item.category;
      });
      setDrafts(nextDrafts);
      setCategoryNameDrafts(nextCategoryDrafts);
    } catch (err) {
      console.error('Gagal memuat katalog menu RBAC', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // `items` arrives from the API already sorted by sortOrder, so both `categories` (via Set,
  // which preserves insertion order) and each category's item list naturally come out in the
  // current display order too — no extra sorting needed here.
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => set.add(item.category));
    return Array.from(set);
  }, [items]);

  const groupedByCategory = useMemo(() => {
    const map: Record<string, MenuPermission[]> = {};
    for (const category of categories) map[category] = [];
    for (const item of items) {
      (map[item.category] ||= []).push(item);
    }
    return map;
  }, [items, categories]);

  const isItemDirty = (item: MenuPermission) => {
    const draft = drafts[item.key];
    if (!draft) return false;
    return draft.name !== item.name || draft.description !== item.description;
  };

  const isCategoryDirty = (category: string) => {
    const draft = categoryNameDrafts[category];
    return draft !== undefined && draft.trim() !== '' && draft.trim() !== category;
  };

  const dirtyItemCount = items.filter(isItemDirty).length;
  const dirtyCategoryCount = categories.filter(isCategoryDirty).length;
  const totalDirty = dirtyItemCount + dirtyCategoryCount;

  const updateDraft = (key: string, field: keyof Draft, value: string) => {
    setDrafts((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  };

  const resetItemDraft = (item: MenuPermission) => {
    setDrafts((prev) => ({ ...prev, [item.key]: { name: item.name, description: item.description } }));
  };

  const resetCategoryDraft = (category: string) => {
    setCategoryNameDrafts((prev) => ({ ...prev, [category]: category }));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    setMessage(null);
    try {
      // Category renames first (bulk-affects many rows), then per-item name/description edits —
      // both live behind this single button so there's exactly one way to save on this page.
      const renamedCategories = categories.filter(isCategoryDirty);
      for (const category of renamedCategories) {
        await superadminService.renameMenuCategory(category, categoryNameDrafts[category].trim());
      }

      const changedItems = items.filter(isItemDirty);
      await Promise.all(
        changedItems.map((item) => superadminService.updateMenuPermission(item.key, drafts[item.key]))
      );

      setMessage({ type: 'success', text: `${renamedCategories.length + changedItems.length} perubahan berhasil disimpan.` });
      await load();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Gagal menyimpan perubahan.' });
    } finally {
      setIsSaving(false);
    }
  };

  const applyReorder = async (order: string[]) => {
    setIsReordering(true);
    setMessage(null);
    try {
      const res = await superadminService.reorderMenuPermissions(order);
      setItems(res.items);
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Gagal mengurutkan menu RBAC.' });
    } finally {
      setIsReordering(false);
    }
  };

  const moveCategory = (category: string, direction: 'up' | 'down') => {
    const idx = categories.indexOf(category);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const newCategoryOrder = categories.slice();
    [newCategoryOrder[idx], newCategoryOrder[targetIdx]] = [newCategoryOrder[targetIdx], newCategoryOrder[idx]];
    const order = newCategoryOrder.flatMap((cat) => groupedByCategory[cat].map((i) => i.key));
    applyReorder(order);
  };

  const moveItem = (item: MenuPermission, direction: 'up' | 'down') => {
    const list = groupedByCategory[item.category];
    const idx = list.findIndex((i) => i.key === item.key);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const newList = list.slice();
    [newList[idx], newList[targetIdx]] = [newList[targetIdx], newList[idx]];
    const order = categories.flatMap((cat) => (cat === item.category ? newList : groupedByCategory[cat]).map((i) => i.key));
    applyReorder(order);
  };

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 -mx-6 md:-mx-8 px-6 md:px-8 py-4 bg-slate-100/90 backdrop-blur border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-slate-700" />
            Katalog Menu RBAC
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ubah nama grup, nama menu, & deskripsi — perubahan langsung tampil di sidebar &amp; pesan RBAC aplikasi tenant setelah disimpan.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {totalDirty > 0 && (
            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full">
              {totalDirty} perubahan belum disimpan
            </span>
          )}
          <button
            onClick={handleSaveAll}
            disabled={isSaving || totalDirty === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold rounded-xl text-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 text-sm rounded-xl px-4 py-3 ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {message.text}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center p-16 text-slate-500">
          <div className="w-6 h-6 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mr-3"></div>
          Memuat katalog menu...
        </div>
      ) : (
        <div className={`space-y-5 transition-opacity ${isReordering ? 'opacity-60 pointer-events-none' : ''}`}>
          {categories.map((category, categoryIdx) => {
            const categoryDirty = isCategoryDirty(category);
            return (
              <div key={category} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className={`px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3 ${categoryDirty ? 'bg-amber-50/60' : 'bg-slate-50'}`}>
                  <div className="flex items-center gap-2 min-w-0 flex-1 max-w-xs">
                    <input
                      value={categoryNameDrafts[category] ?? category}
                      onChange={(e) => setCategoryNameDrafts((prev) => ({ ...prev, [category]: e.target.value }))}
                      className="w-full font-bold text-sm text-slate-800 bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-300 focus:bg-white rounded-lg px-2 py-1 outline-none transition-colors"
                    />
                    {categoryDirty && (
                      <button
                        type="button"
                        onClick={() => resetCategoryDraft(category)}
                        title="Batalkan perubahan nama grup"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={categoryIdx === 0}
                      onClick={() => moveCategory(category, 'up')}
                      title="Pindahkan grup ke atas"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={categoryIdx === categories.length - 1}
                      onClick={() => moveCategory(category, 'down')}
                      title="Pindahkan grup ke bawah"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {groupedByCategory[category].map((item, itemIdx) => {
                    const draft = drafts[item.key] || { name: item.name, description: item.description };
                    const dirty = isItemDirty(item);
                    return (
                      <div key={item.key} className={`p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start ${dirty ? 'bg-amber-50/40' : ''}`}>
                        <div className="md:col-span-3 flex items-start gap-1">
                          <div className="flex flex-col shrink-0 pt-0.5">
                            <button
                              type="button"
                              disabled={itemIdx === 0}
                              onClick={() => moveItem(item, 'up')}
                              title="Pindahkan menu ke atas"
                              className="p-1 rounded text-slate-300 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={itemIdx === groupedByCategory[category].length - 1}
                              onClick={() => moveItem(item, 'down')}
                              title="Pindahkan menu ke bawah"
                              className="p-1 rounded text-slate-300 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="font-mono text-[11px] text-slate-400 break-all pt-1">{item.key}</div>
                        </div>
                        <div className="md:col-span-4">
                          <label className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">Nama Menu</label>
                          <input
                            value={draft.name}
                            onChange={(e) => updateDraft(item.key, 'name', e.target.value)}
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                        <div className="md:col-span-4">
                          <label className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">Deskripsi</label>
                          <input
                            value={draft.description}
                            onChange={(e) => updateDraft(item.key, 'description', e.target.value)}
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                        <div className="md:col-span-1 flex md:justify-end pt-5">
                          {dirty && (
                            <button
                              type="button"
                              onClick={() => resetItemDraft(item)}
                              title="Batalkan perubahan"
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MenuPermissionsPage;
