import React from 'react';
import { X } from 'lucide-react';
import { CardInstance } from '../game/types';
import { CardVisual } from './CardVisual';

interface DeckModalProps {
  title: string;
  subtitle?: string;
  cards: CardInstance[];
  selectableFilter?: (card: CardInstance) => boolean;
  onSelectCard?: (card: CardInstance) => void;
  onClose: () => void;
}

export const DeckModal: React.FC<DeckModalProps> = ({
  title,
  subtitle,
  cards,
  selectableFilter,
  onSelectCard,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-4xl max-h-[85vh] rounded-2xl bg-[#111624] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-amber-200">{title}</h2>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pt-8 pb-8">
          {cards.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              カードがありません。
            </div>
          ) : (
            <div className="flex flex-wrap gap-5 justify-center">
              {cards.map((card) => {
                const canSelect = selectableFilter ? selectableFilter(card) : false;
                return (
                  <CardVisual
                    key={card.uid}
                    card={card}
                    compact
                    playable={onSelectCard ? canSelect : true}
                    onClick={
                      onSelectCard && canSelect ? () => onSelectCard(card) : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
