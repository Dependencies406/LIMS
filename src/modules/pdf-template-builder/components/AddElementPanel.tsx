/**
 * Phase 48D — the builder's one place to add elements.
 * A search box over the catalogue (addPanelCatalog.ts), then collapsible categories.
 * Clicking an item calls onAdd once: a basic type string, or a ready element built
 * exactly as the old toolbar / Sections tab built it.
 */

import React, { useMemo, useState } from 'react';
import { ADD_PANEL_CATEGORIES, buildAddPanelPayload, type AddPanelItem } from '../addPanelCatalog';
import type { PdfElement, PdfElementType } from '../types';

export interface AddElementPanelProps {
  onAdd: (payload: PdfElementType | PdfElement) => void;
}

export const AddElementPanel: React.FC<AddElementPanelProps> = ({ onAdd }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const search = query.trim().toLowerCase();

  const visible = useMemo(() => {
    if (!search) return ADD_PANEL_CATEGORIES;
    return ADD_PANEL_CATEGORIES
      .map((c) => ({ ...c, items: c.items.filter((i) => i.name.toLowerCase().includes(search)) }))
      .filter((c) => c.items.length > 0);
  }, [search]);

  const handleClick = (item: AddPanelItem) => {
    onAdd(buildAddPanelPayload(item));
  };

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search elements…"
        aria-label="Search elements"
        className="w-full text-[11px] px-2 py-1 rounded mb-2 outline-none focus:ring-1"
        style={{ border: '1px solid #d1d5db', color: '#111827', backgroundColor: '#ffffff' }}
      />

      {visible.length === 0 && (
        <p className="text-[11px]" style={{ color: '#9ca3af' }}>No elements match “{query.trim()}”.</p>
      )}

      <div className="space-y-0.5">
        {visible.map((category) => {
          const expanded = search ? true : !!open[category.id];
          return (
            <div key={category.id} data-category-id={category.id}>
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [category.id]: !o[category.id] }))}
                disabled={!!search}
                aria-expanded={expanded}
                className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded text-[11px] font-semibold hover:bg-gray-100 transition-colors disabled:cursor-default"
                style={{ color: '#374151' }}
              >
                <span className="w-3 text-[9px]" style={{ color: '#9ca3af' }}>{expanded ? '▾' : '▸'}</span>
                <span className="flex-1 text-left">{category.name}</span>
                <span className="text-[10px] font-normal" style={{ color: '#9ca3af' }}>{category.items.length}</span>
              </button>
              {expanded && (
                <div className="ml-4 mb-1 space-y-px">
                  {category.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleClick(item)}
                      className="w-full text-left px-1.5 py-1 rounded text-[11px] hover:bg-blue-50 transition-colors truncate"
                      style={{ color: '#374151' }}
                      title={`Add ${item.name}`}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
