import React, { useState } from 'react';
import { Flame, Minus, Plus, X } from 'lucide-react';
import { SOUP_IMAGES, SPICE_LEVELS, TOPPING_OPTIONS } from '../data/defaults';
import { TranslationSet } from '../i18n/translations';
import { Lang, MenuItem, SpiceLevel } from '../types';
import { ResolvedImage } from './ResolvedImage';

interface SoupCustomizerModalProps {
  item: MenuItem | null;
  lang: Lang;
  t: TranslationSet;
  onClose: () => void;
  onAdd: (item: MenuItem, qty: number, spiceLevel: SpiceLevel, toppingIds: string[]) => void;
}

export const SoupCustomizerModal: React.FC<SoupCustomizerModalProps> = ({
  item,
  lang,
  t,
  onClose,
  onAdd,
}) => {
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>('medium');
  const [selectedToppings, setSelectedToppings] = useState<string[]>(['lemon_coriander']);
  const [qty, setQty] = useState(1);

  if (!item) return null;

  const itemName = lang === 'bn' ? item.nameBn : lang === 'ur' ? item.nameUr : item.nameEn;
  const itemDesc =
    lang === 'bn' ? item.descriptionBn : lang === 'ur' ? item.descriptionUr : item.descriptionEn;

  const toppingsCost = selectedToppings.reduce((sum, id) => {
    const found = TOPPING_OPTIONS.find((opt) => opt.id === id);
    return sum + (found ? found.pricePkr : 0);
  }, 0);

  const unitTotal = item.pricePkr + toppingsCost;
  const lineTotal = unitTotal * qty;

  const toggleTopping = (id: string) => {
    setSelectedToppings((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    onAdd(item, qty, spiceLevel, selectedToppings);
    onClose();
  };

  const imageSrc = SOUP_IMAGES[item.imageKey];

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={itemName}
    >
      <div
        className="w-full sm:max-w-lg bg-white border border-stone-200 rounded-t-2xl sm:rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
      >
        <div className="relative h-48 bg-zinc-900 shrink-0">
          <ResolvedImage
            srcRef={item.imageUrl}
            fallback={imageSrc}
            alt={itemName}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-4 text-white">
            <div>
              {item.servingSize.trim() && (
                <p className="text-xs text-amber-300 tabular-nums">{item.servingSize}</p>
              )}
              <h3 className="text-lg font-bold leading-snug">{itemName}</h3>
            </div>
            <p className="text-base font-mono-nums font-semibold shrink-0" dir="ltr">
              {t.currency} {item.pricePkr}
            </p>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          <p className="text-sm text-zinc-600 leading-relaxed">{itemDesc}</p>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-red-700" />
              <h4 className="text-sm font-semibold text-zinc-900">{t.spiceTitle}</h4>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SPICE_LEVELS.map((level) => {
                const active = spiceLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSpiceLevel(level)}
                    className={`px-3 py-2.5 rounded-lg text-xs font-medium border text-start transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-50 border-amber-700 text-amber-950'
                        : 'bg-white border-stone-200 text-zinc-700 hover:bg-stone-50'
                    }`}
                  >
                    {t.spiceLevels[level]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-semibold text-zinc-900">{t.toppingsTitle}</h4>
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
              {TOPPING_OPTIONS.map((topping) => {
                const checked = selectedToppings.includes(topping.id);
                const label =
                  lang === 'bn'
                    ? topping.labelBn
                    : lang === 'ur'
                    ? topping.labelUr
                    : topping.labelEn;
                return (
                  <label
                    key={topping.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                      checked ? 'bg-amber-50/60' : 'bg-white hover:bg-stone-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTopping(topping.id)}
                        className="w-4 h-4 accent-amber-700 rounded cursor-pointer"
                      />
                      <span className="text-zinc-800">{label}</span>
                    </span>
                    <span className="text-xs font-mono-nums text-zinc-600 shrink-0" dir="ltr">
                      {topping.pricePkr === 0 ? t.freeLabel : `+${t.currency} ${topping.pricePkr}`}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-stone-200 bg-[#FAF9F6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 border border-stone-200 bg-white rounded-lg p-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-stone-100 text-zinc-800 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-8 text-center text-sm font-mono-nums font-semibold">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(20, q + 1))}
              aria-label="Increase quantity"
              className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-stone-100 text-zinc-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 px-5 py-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold transition-colors flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className="truncate">{t.addToBag}</span>
            <span className="font-mono-nums shrink-0" dir="ltr">
              {t.currency} {lineTotal}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
