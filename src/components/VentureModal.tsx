import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpCircle,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Flame,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { GameState, OwnedVenture, VentureKind } from '../types/game';
import { formatTL, roundCurrency } from '../utils/format';
import {
  getVentureDailyRangePreview,
  getVentureOfferPrice,
  getVentureUpgradeCost,
  VENTURE_CATALOG,
  VENTURE_MAX_UPGRADE_LEVEL,
} from '../engine/ventureEngine';

interface VentureOfferModalProps {
  state: GameState;
  onAcquire: (kind: VentureKind) => void;
  onDefer: () => void;
  onDecline: () => void;
}

export function VentureOfferModal({
  state,
  onAcquire,
  onDefer,
  onDecline,
}: VentureOfferModalProps) {
  const [selectedKind, setSelectedKind] = useState<VentureKind>('football');
  const totalBalance = roundCurrency(state.cash + state.bankBalance);
  const offerPrice = getVentureOfferPrice(state);
  const remainingBalance = Math.max(0, roundCurrency(totalBalance - offerPrice));
  const canAfford = offerPrice >= 1000 && totalBalance >= offerPrice;

  const footballPreview = getVentureDailyRangePreview(Math.max(1000, offerPrice), 'football');
  const holdingPreview = getVentureDailyRangePreview(Math.max(1000, offerPrice), 'holding');
  const selectedMeta = VENTURE_CATALOG[selectedKind];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#04111F]/72 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 24, rotateX: 9 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
        transition={{ type: 'spring', stiffness: 390, damping: 25 }}
        style={{ transformPerspective: 1100 }}
        className="w-full max-w-2xl max-h-[94dvh] flex flex-col overflow-hidden hud-cream-panel text-[#1E1B18] rounded-3xl"
      >
        {/* Top 3D Sculpted Header Ribbon */}
        <div className="relative overflow-hidden modal-header-3d text-white px-4 py-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-3 shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-[2px] h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-white/70 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/22 to-transparent card-foil-sweep"
          />
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <motion.div
              animate={{ y: [0, -2, 0] }}
              transition={{ type: 'tween', repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
              className="modal-icon-plaque-3d w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            >
              <BriefcaseBusiness className="w-5 h-5 text-amber-300" />
            </motion.div>
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold text-amber-300 uppercase tracking-wide drop-shadow-[0_1px_1px_rgba(7,17,36,0.55)]">
                {state.day}. Gün Özel Devralma Fırsatı
              </div>
              <h2 className="text-base sm:text-lg font-bold font-display leading-tight truncate drop-shadow-[0_2px_2px_rgba(7,17,36,0.68)]">
                Borçlu Futbol Kulübü veya Holding Satın Al
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onDefer}
            aria-label="Şimdilik Ertele"
            className="relative z-10 modal-close-3d w-8 h-8 rounded-xl flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5 modal-body-3d">
          {/* Price Summary Strip */}
          <div className="modal-card-3d rounded-2xl px-3 py-2 grid grid-cols-3 gap-2 text-center text-xs">
            <div>
              <div className="text-[10px] text-[#6E624C] font-semibold">Toplam Bakiyen</div>
              <div className="font-mono-num font-bold text-[#1E1B18] truncate">
                {formatTL(totalBalance)}
              </div>
            </div>
            <div className="border-x border-[#E5DAC1] px-1">
              <div className="text-[10px] text-amber-800 font-bold">Satın Alma Bedeli (%90)</div>
              <div className="font-mono-num font-bold text-orange-700 truncate">
                {formatTL(offerPrice)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-emerald-700 font-semibold">Elde Kalan (%10)</div>
              <div className="font-mono-num font-bold text-emerald-700 truncate">
                {formatTL(remainingBalance)}
              </div>
            </div>
          </div>

          {/* 2 Selectable Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(['football', 'holding'] as VentureKind[]).map((kind) => {
              const meta = VENTURE_CATALOG[kind];
              const preview = kind === 'football' ? footballPreview : holdingPreview;
              const isSelected = selectedKind === kind;
              const isFootball = kind === 'football';

              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setSelectedKind(kind)}
                  className={`text-left rounded-2xl p-3 border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? isFootball
                        ? 'bg-gradient-to-b from-white via-emerald-50 to-emerald-100/80 border-emerald-500 ring-2 ring-emerald-200 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.95),0_4px_0_#059669,0_8px_16px_rgba(5,150,105,0.16)]'
                        : 'bg-gradient-to-b from-white via-sky-50 to-sky-100/80 border-sky-500 ring-2 ring-sky-200 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.95),0_4px_0_#0284c7,0_8px_16px_rgba(2,132,199,0.16)]'
                      : 'modal-card-3d hover:border-amber-400'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isFootball
                              ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                              : 'bg-sky-100 text-sky-700 border border-sky-300'
                          }`}
                        >
                          {isFootball ? (
                            <Trophy className="w-4 h-4" />
                          ) : (
                            <Building2 className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#1E1B18] truncate">{meta.name}</div>
                          <div className="text-[10px] text-[#5C513D] truncate">{meta.tagline}</div>
                        </div>
                      </div>
                      {isSelected && (
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            isFootball ? 'text-emerald-600' : 'text-sky-600'
                          }`}
                        />
                      )}
                    </div>

                    <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-[10px] font-bold text-amber-900">
                      {meta.badge}
                    </div>

                    <p className="text-[11px] text-[#4A4132] leading-snug">{meta.debtDescription}</p>
                  </div>

                  <div className="pt-1.5 border-t border-[#EAE0CA] space-y-1 text-[10.5px] font-mono-num">
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-700 font-bold">Kârlı Gün Tahmini:</span>
                      <span className="font-bold text-emerald-700">
                        +{formatTL(preview.minProfit)} – +{formatTL(preview.maxProfit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-rose-600 font-bold">Zarar Günü Riski:</span>
                      <span className="font-bold text-rose-600">
                        -{formatTL(preview.minLoss)} – -{formatTL(preview.maxLoss)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {!canAfford && (
            <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-xs text-rose-800 font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Devralma için toplam bakiyen (Nakit + Banka) en az 1.100 TL olmalı. İstersen erteleyip
                bakiye biriktirebilirsin.
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onAcquire(selectedKind)}
              className="hud-gold-cta min-h-[42px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl text-[#3B1E08] font-bold font-display text-xs sm:text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>
                {selectedMeta.name} Satın Al ({formatTL(offerPrice)})
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onDefer}
                className="modal-btn-3d min-h-[42px] px-3.5 py-2 rounded-2xl bg-white border-2 border-[#DFD2B4] hover:bg-[#FAF4E4] text-[#4A4132] font-bold text-xs cursor-pointer"
              >
                Şimdilik Ertele
              </button>
              <button
                type="button"
                onClick={onDecline}
                className="modal-btn-3d min-h-[42px] px-3 py-2 rounded-2xl bg-rose-50 border-2 border-rose-300 hover:bg-rose-100 text-rose-700 font-bold text-xs cursor-pointer"
              >
                Reddet
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

interface VenturePanelProps {
  state: GameState;
  venture: OwnedVenture;
  onUpgrade: () => void;
}

export function VenturePanel({ state, venture, onUpgrade }: VenturePanelProps) {
  const meta = VENTURE_CATALOG[venture.kind];
  const isFootball = venture.kind === 'football';
  const upgradeCost = getVentureUpgradeCost(venture);
  const totalBalance = roundCurrency(state.cash + state.bankBalance);
  const canUpgrade =
    venture.upgradeLevel < VENTURE_MAX_UPGRADE_LEVEL && upgradeCost > 0 && totalBalance >= upgradeCost;
  const preview = getVentureDailyRangePreview(venture.purchasePrice, venture.kind);
  const levelMult = 1 + (venture.upgradeLevel - 1) * 0.14;

  return (
    <div className="space-y-2.5">
      {/* Top 3D Overview Card */}
      <div className="modal-card-3d rounded-2xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EAE0CA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isFootball
                  ? 'bg-gradient-to-b from-emerald-100 to-emerald-200 text-emerald-700 border-2 border-emerald-400 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.85),0_2.5px_0_#059669]'
                  : 'bg-gradient-to-b from-sky-100 to-sky-200 text-sky-700 border-2 border-sky-400 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.85),0_2.5px_0_#0284c7]'
              }`}
            >
              {isFootball ? <Trophy className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm sm:text-base font-bold font-display text-[#1E1B18] truncate">
                  {venture.name}
                </h3>
                <span className="px-2 py-0.5 rounded-lg bg-gradient-to-b from-amber-100 to-amber-200 border border-amber-400 text-[10px] font-bold text-amber-900 shadow-[0_1.5px_0_#d97706] shrink-0">
                  Kademe {venture.upgradeLevel}/{VENTURE_MAX_UPGRADE_LEVEL}
                </span>
              </div>
              <p className="text-[11px] text-[#5C513D] truncate">
                {venture.acquiredDay}. günde {formatTL(venture.purchasePrice)} bedelle devralındı
              </p>
            </div>
          </div>

          <div
            className={`px-2.5 py-1 rounded-xl border text-right shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_0_rgba(0,0,0,0.08)] ${
              venture.totalProfit >= 0
                ? 'bg-gradient-to-b from-emerald-50 to-emerald-100 border-emerald-300'
                : 'bg-gradient-to-b from-rose-50 to-rose-100 border-rose-300'
            }`}
          >
            <div className="text-[9.5px] text-[#6E624C] font-bold">Toplam Net Kâr / Zarar</div>
            <div
              className={`text-base font-bold font-mono-num ${
                venture.totalProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {venture.totalProfit >= 0 ? '+' : ''}
              {formatTL(venture.totalProfit)}
            </div>
          </div>
        </div>

        {/* Reputation & 3D Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] gap-2.5 items-center">
          <div className="bg-gradient-to-b from-[#FFFDF7] to-[#F7E8C3] border border-[#DEC998] rounded-xl px-2.5 py-2 space-y-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#D4BE8C]">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#3B1E08] inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                {isFootball ? 'Takım Formu & Taraftar Desteği' : 'Şirket İtibarı & Güven'}
              </span>
              <span className="font-mono-num font-bold text-emerald-700">
                {venture.reputation}/100
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#E5D7B7] border border-[#CEBC93] shadow-[inset_0_1px_2px_rgba(0,0,0,0.18)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-500 to-emerald-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition-all"
                style={{ width: `${Math.max(5, Math.min(100, venture.reputation))}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
            <div className="bg-gradient-to-b from-white via-emerald-50 to-emerald-100/90 border-2 border-emerald-300 rounded-xl py-1.5 px-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2.5px_0_#6ee7b7]">
              <div className="text-[9.5px] text-emerald-800 font-bold">Kârlı Gün</div>
              <div className="font-mono-num font-bold text-emerald-700">{venture.winsCount}</div>
            </div>
            <div className="bg-gradient-to-b from-white via-rose-50 to-rose-100/90 border-2 border-rose-300 rounded-xl py-1.5 px-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2.5px_0_#fda4af]">
              <div className="text-[9.5px] text-rose-800 font-bold">Zarar Günü</div>
              <div className="font-mono-num font-bold text-rose-600">{venture.lossesCount}</div>
            </div>
            <div className="bg-gradient-to-b from-white via-amber-50 to-amber-100/90 border-2 border-amber-300 rounded-xl py-1.5 px-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2.5px_0_#fcd34d]">
              <div className="text-[9.5px] text-amber-800 font-bold">Seri</div>
              <div className="font-mono-num font-bold text-amber-900">
                {venture.streak > 0
                  ? `+${venture.streak}`
                  : venture.streak < 0
                  ? `${venture.streak}`
                  : '0'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Latest Daily Report + Upgrade Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
        {/* Latest Report */}
        <div className="modal-card-3d rounded-2xl p-3 space-y-2">
          <div className="text-xs font-bold font-display text-[#1E1B18] pb-1 border-b border-[#EAE0CA]">
            Son Gün Bilançosu
          </div>
          {venture.lastReport ? (
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold shadow-[0_1.5px_0_rgba(0,0,0,0.08)] ${
                    venture.lastReport.netDelta >= 0
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                      : 'bg-rose-100 border-rose-300 text-rose-800'
                  }`}
                >
                  {venture.lastReport.day}. Gün · {venture.lastReport.eventBadge}
                </span>
                <span
                  className={`font-mono-num font-bold text-sm ${
                    venture.lastReport.netDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {venture.lastReport.netDelta >= 0 ? '+' : ''}
                  {formatTL(venture.lastReport.netDelta)}
                </span>
              </div>
              <div className="font-bold text-[#1E1B18]">{venture.lastReport.headline}</div>
              <p className="text-[#5C513D] leading-snug">{venture.lastReport.summary}</p>
            </div>
          ) : (
            <div className="panel-row-3d rounded-xl p-2.5 text-[11px] text-[#5C513D] leading-snug">
              İlk maç / şirket bilançosu <strong>{state.day}. günün</strong> (10/10 kart) sonunda
              hesaplanıp kasana yansıyacak.
              <div className="mt-1.5 font-mono-num text-[10.5px] text-emerald-700 font-bold">
                Tahmini Kâr Aralığı: +{formatTL(Math.round(preview.minProfit * levelMult))} – +
                {formatTL(Math.round(preview.maxProfit * levelMult))}
              </div>
            </div>
          )}
        </div>

        {/* Upgrade Box */}
        <div className="modal-card-3d rounded-2xl p-3 flex flex-col justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#EAE0CA]">
              <span className="text-xs font-bold font-display text-[#1E1B18] inline-flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-emerald-100 border border-emerald-300 flex items-center justify-center shadow-[0_1.5px_0_#6ee7b7]">
                  <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                </span>
                <span>{meta.upgradeTitle}</span>
              </span>
              <span className="text-[10px] font-mono-num font-bold text-amber-800">
                Kademe {venture.upgradeLevel}/{VENTURE_MAX_UPGRADE_LEVEL}
              </span>
            </div>
            <p className="text-[11px] text-[#5C513D] leading-snug pt-0.5">{meta.upgradeSubtitle}</p>
            <div className="text-[10.5px] font-semibold text-emerald-700">
              Her kademe +%14 ciro çarpanı, +%3.2 kazanç şansı ve +7 İtibar sağlar.
            </div>
          </div>

          {venture.upgradeLevel >= VENTURE_MAX_UPGRADE_LEVEL ? (
            <div className="px-3 py-2 rounded-xl bg-gradient-to-b from-emerald-50 to-emerald-100 border-2 border-emerald-300 text-emerald-800 font-bold text-xs text-center shadow-[0_2px_0_#6ee7b7]">
              Maksimum Yatırım Kademesine Ulaşıldı!
            </div>
          ) : (
            <button
              type="button"
              disabled={!canUpgrade}
              onClick={onUpgrade}
              className="hud-gold-cta min-h-[42px] w-full px-3 py-2 rounded-xl text-[#3B1E08] font-bold text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
            >
              <span>Yatırım Yap ({formatTL(upgradeCost)})</span>
            </button>
          )}
        </div>
      </div>

      {/* 3D History List */}
      <div className="modal-card-3d rounded-2xl p-3">
        <div className="text-xs font-bold font-display text-[#1E1B18] mb-2">
          Son Günler Kâr / Zarar Geçmişi
        </div>
        {(venture.history ?? []).length === 0 ? (
          <p className="text-[11px] text-[#6E624C] panel-row-3d rounded-xl p-2.5">
            Gün sonları tamamlandıkça günlük kulüp/holding bilançoları burada listelenecek.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-[132px] overflow-y-auto pr-0.5 text-[11px]">
            {venture.history.map((h) => {
              const isGain = h.netDelta >= 0;
              return (
                <div
                  key={h.day}
                  className="panel-row-3d rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex items-center gap-1.5">
                    {isGain ? (
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    )}
                    <span className="font-mono-num font-bold text-[#1E1B18] shrink-0">
                      {h.day}.G
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-[#FAF4E4] border border-[#E5DAC1] text-[9.5px] font-bold text-[#4A4132] shrink-0">
                      {h.eventBadge}
                    </span>
                    <span className="text-[#4A4132] truncate">{h.headline}</span>
                  </div>
                  <span
                    className={`font-mono-num font-bold px-2 py-0.5 rounded-lg border whitespace-nowrap shrink-0 ${
                      isGain
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-600'
                    }`}
                  >
                    {isGain ? '+' : ''}
                    {formatTL(h.netDelta)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
