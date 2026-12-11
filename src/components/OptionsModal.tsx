import React, { useState } from 'react';
import { Flag, RotateCcw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { GameOptions } from '../game/types';

interface OptionsModalProps {
  options: GameOptions;
  inRun: boolean;
  onUpdateOptions: (next: GameOptions) => void;
  onAbandonRun: () => void;
  onRestartRun: () => void;
  onClose: () => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  options,
  inRun,
  onUpdateOptions,
  onAbandonRun,
  onRestartRun,
  onClose,
}) => {
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-md rounded-2xl bg-[#111624] border border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-lg font-bold text-slate-100">
              設定・オプション
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Audio Mute & Volume */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-200">効果音（SFX）</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateOptions({ ...options, muted: !options.muted })
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-100 cursor-pointer"
              >
                {options.muted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    ミュート中
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                    オン
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 w-10">音量</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(options.volume * 100)}
                disabled={options.muted}
                onChange={(e) =>
                  onUpdateOptions({
                    ...options,
                    volume: Number(e.target.value) / 100,
                  })
                }
                className="flex-1 accent-amber-500 cursor-pointer"
              />
              <span className="font-mono-num text-xs text-slate-300 w-10 text-right">
                {Math.round(options.volume * 100)}%
              </span>
            </div>
          </div>

          {/* Toggle Rows */}
          <div className="space-y-3 pt-3 border-t border-slate-800">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-200">高速モード</div>
                <div className="text-xs text-slate-400">
                  戦闘の斬撃・敵ターン演出をテンポアップする
                </div>
              </div>
              <input
                type="checkbox"
                checked={options.fastMode}
                onChange={(e) =>
                  onUpdateOptions({ ...options, fastMode: e.target.checked })
                }
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-200">画面揺れ演出</div>
                <div className="text-xs text-slate-400">
                  強撃や大ダメージ時のカメラ振動を有効にする
                </div>
              </div>
              <input
                type="checkbox"
                checked={options.screenShake}
                onChange={(e) =>
                  onUpdateOptions({ ...options, screenShake: e.target.checked })
                }
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-200">
                  カード番号ショートカット表示
                </div>
                <div className="text-xs text-slate-400">
                  手札の右下に [1]〜[9] のキー表示を出す
                </div>
              </div>
              <input
                type="checkbox"
                checked={options.showShortcuts}
                onChange={(e) =>
                  onUpdateOptions({ ...options, showShortcuts: e.target.checked })
                }
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>
          </div>

          {/* Run Actions (Restart / Give Up) */}
          {inRun && (
            <div className="pt-4 border-t border-slate-800 space-y-2.5">
              <button
                type="button"
                onClick={onRestartRun}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-medium text-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-sky-400" />
                最初からやり直す
              </button>

              {!confirmAbandon ? (
                <button
                  type="button"
                  onClick={() => setConfirmAbandon(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-700/70 text-sm font-bold text-rose-200 cursor-pointer"
                >
                  <Flag className="w-4 h-4 text-rose-400" />
                  ギブアップ（冒険を諦める）
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-600/80 space-y-2 text-center">
                  <p className="text-xs text-rose-200 font-medium">
                    本当にこの冒険をギブアップしますか？
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAbandon(false)}
                      className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                    >
                      キャンセル
                    </button>
                    <button
                      type="button"
                      onClick={onAbandonRun}
                      className="flex-1 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
                    >
                      ギブアップ確定
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
