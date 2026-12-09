import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { SAFE_PICKUP_ZONES } from '../data/demoData';
import { HandoverPlan, ItemReport, MatchRecord } from '../types';
import { formatDateTime, toLocalDateTimeInputValue } from '../utils/format';
import { MatchCard } from './MatchCard';
import { ErrorRetryBanner, SkeletonLoader } from './SkeletonLoader';
import { ItemMediaFrame, ReportTypeBadge, StatusBadge } from './StatusBadge';
import { Timeline } from './Timeline';

interface CaseDetailViewProps {
  item: ItemReport;
  allReports: ItemReport[];
  matches: MatchRecord[];
  onBack: () => void;
  onSelectCase: (itemId: string) => void;
  onOpenVerification: (match: MatchRecord) => void;
  onRunMatchScan: (item: ItemReport) => Promise<void>;
  onDismissMatch: (matchId: string) => void;
  onScheduleHandover: (
    matchId: string,
    plan: Omit<HandoverPlan, 'scheduledAt'>
  ) => void;
  onMarkRecovered: (matchId: string) => void;
}

export function CaseDetailView({
  item,
  allReports,
  matches,
  onBack,
  onSelectCase,
  onOpenVerification,
  onRunMatchScan,
  onDismissMatch,
  onScheduleHandover,
  onMarkRecovered,
}: CaseDetailViewProps) {
  const relatedMatches = matches
    .filter(
      (m) =>
        !m.dismissed && (m.lostItemId === item.id || m.foundItemId === item.id)
    )
    .sort((a, b) => b.overallConfidence - a.overallConfidence);

  const primaryMatch = relatedMatches[0] ?? null;

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [pickupLocation, setPickupLocation] = useState(
    () => primaryMatch?.handover?.pickupLocation ?? SAFE_PICKUP_ZONES[0]
  );
  const [customLocation, setCustomLocation] = useState('');
  const [pickupTime, setPickupTime] = useState(() =>
    primaryMatch?.handover?.pickupTime
      ? toLocalDateTimeInputValue(new Date(primaryMatch.handover.pickupTime))
      : toLocalDateTimeInputValue(new Date(Date.now() + 2 * 3600 * 1000))
  );
  const [handoverNotes, setHandoverNotes] = useState(
    () => primaryMatch?.handover?.notes ?? ''
  );

  useEffect(() => {
    if (primaryMatch?.handover) {
      setPickupLocation(primaryMatch.handover.pickupLocation);
      setPickupTime(
        toLocalDateTimeInputValue(new Date(primaryMatch.handover.pickupTime))
      );
      setHandoverNotes(primaryMatch.handover.notes);
    }
  }, [primaryMatch?.id]);

  function applyQuickTimeSlot(hoursOffset: number, fixedHour?: number) {
    const d = new Date();
    if (typeof fixedHour === 'number') {
      d.setDate(d.getDate() + (hoursOffset >= 24 ? 1 : 0));
      d.setHours(fixedHour, fixedHour === 17 ? 30 : 0, 0, 0);
    } else {
      d.setTime(d.getTime() + hoursOffset * 3600 * 1000);
    }
    setPickupTime(toLocalDateTimeInputValue(d));
  }

  async function handleScan() {
    setScanning(true);
    setScanError(null);
    try {
      await onRunMatchScan(item);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Match scan failed.');
    } finally {
      setScanning(false);
    }
  }

  function handleSaveHandover(e: React.FormEvent) {
    e.preventDefault();
    if (!primaryMatch) return;
    const chosenLocation =
      pickupLocation === '__custom__' ? customLocation.trim() : pickupLocation;
    if (!chosenLocation) return;
    onScheduleHandover(primaryMatch.id, {
      pickupLocation: chosenLocation,
      pickupTime: new Date(pickupTime).toISOString(),
      notes: handoverNotes.trim(),
    });
  }

  const canScheduleHandover =
    primaryMatch &&
    (primaryMatch.verification?.evaluation?.verdict === 'verified' ||
      item.status === 'Verified' ||
      item.status === 'Recovered');

  return (
    <div className="space-y-7">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#B8ADC7] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Cases</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {item.status !== 'Recovered' && (
            <button
              type="button"
              onClick={handleScan}
              disabled={scanning}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-[#F7F4FB] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#FFC107] ${scanning ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{scanning ? 'Scanning...' : 'Scan Opposite Reports'}</span>
            </button>
          )}
          {primaryMatch && item.status !== 'Verified' && item.status !== 'Recovered' && (
            <button
              type="button"
              onClick={() => onOpenVerification(primaryMatch)}
              className="gradient-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verify Ownership</span>
            </button>
          )}
        </div>
      </div>

      {/* Case Title Banner */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <ReportTypeBadge type={item.type} />
          <span className="font-mono tabular-nums text-xs text-[#9C90AD]">{item.id}</span>
          <StatusBadge status={item.status} size="xs" />
          {item.status === 'Recovered' && <StatusBadge status="Closed" size="xs" />}
        </div>
        <h1 className="font-display-italic text-2xl sm:text-4xl text-[#F7F4FB]">
          {item.title}
        </h1>
      </div>

      {scanError && <ErrorRetryBanner message={scanError} onRetry={handleScan} />}
      {scanning && (
        <SkeletonLoader
          statusMessage="Comparing photo, attributes, timestamp, and location against opposite-type reports..."
          lines={3}
        />
      )}

      {/* Horizontal/Vertical Status Pipeline Card */}
      <section className="detective-card p-6 sm:p-7">
        <p className="section-kicker mb-4">Recovery Status Pipeline</p>
        <Timeline currentStatus={item.status} events={item.timeline} />
      </section>

      {/* Two-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Item Evidence + Gemini Extracted Attributes (5 cols) */}
        <section className="lg:col-span-5 detective-card overflow-hidden">
          <ItemMediaFrame
            photoUrl={item.photoUrl}
            title={item.title}
            category={item.category}
            type={item.type}
          />

          <div className="p-6 space-y-6">
            <div className="space-y-2">
              <p className="section-kicker">Evidence Summary</p>
              <p className="text-sm text-[#D6CCE4] leading-relaxed">{item.description}</p>
            </div>

            <dl className="grid grid-cols-2 gap-4 pt-5 border-t border-white/[0.08] text-xs">
              <div>
                <dt className="text-[#A89CBD]">Location</dt>
                <dd className="text-[#F7F4FB] font-medium mt-1">{item.location}</dd>
              </div>
              <div>
                <dt className="text-[#A89CBD]">Incident Time</dt>
                <dd className="font-mono tabular-nums text-[#F7F4FB] mt-1">
                  {formatDateTime(item.timestamp)}
                </dd>
              </div>
              <div>
                <dt className="text-[#A89CBD]">Primary Color</dt>
                <dd className="text-[#F7F4FB] mt-1">{item.color}</dd>
              </div>
              <div>
                <dt className="text-[#A89CBD]">Brand / Marks</dt>
                <dd className="text-[#F7F4FB] mt-1">{item.brandOrMarks || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#A89CBD]">Reported By</dt>
                <dd className="text-[#F7F4FB] mt-1">{item.reporterName}</dd>
              </div>
              <div>
                <dt className="text-[#A89CBD]">Contact</dt>
                <dd className="text-[#C5BAD6] mt-1 truncate">{item.reporterContact}</dd>
              </div>
            </dl>

            {item.type === 'found' && item.privateDetails && (
              <div className="p-4 rounded-xl bg-[#0F0A17] border border-[#FFC107]/25 flex items-start gap-2.5 text-xs text-[#C8BED8]">
                <Lock className="w-4 h-4 text-[#FFC107] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong className="text-[#F7F4FB]">Sealed custody notes on file.</strong>{' '}
                  Hidden interior details are never displayed here and are used solely by Gemini during ownership verification.
                </p>
              </div>
            )}

            <div className="pt-5 border-t border-white/[0.08] space-y-3">
              <p className="section-kicker text-[#FFC107]">Gemini Extracted Attributes</p>
              <p className="text-xs text-[#C5BAD6] leading-relaxed">
                {item.extractedAttributes.summary}
              </p>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[#A89CBD]">Material</dt>
                  <dd className="text-[#F7F4FB] mt-0.5">{item.extractedAttributes.material}</dd>
                </div>
                <div>
                  <dt className="text-[#A89CBD]">Brand Detected</dt>
                  <dd className="text-[#F7F4FB] mt-0.5">{item.extractedAttributes.brand}</dd>
                </div>
              </dl>
              {item.extractedAttributes.distinguishingFeatures.length > 0 && (
                <ul className="space-y-1.5 text-xs text-[#D6CCE4] pt-1">
                  {item.extractedAttributes.distinguishingFeatures.map((feat, idx) => (
                    <li key={idx}>• {feat}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Right: Matched Pairings & Interactive Safe Handover Panel (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Interactive Handover Hub Selector (when Verified or Recovered) */}
          {canScheduleHandover && primaryMatch && (
            <section className="detective-card p-6 space-y-5 border-emerald-400/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="section-kicker text-emerald-300">Recovery Handover</p>
                  <h2 className="text-lg font-bold text-[#F7F4FB] mt-0.5">
                    Safe Pickup &amp; Case Closure
                  </h2>
                </div>
                {item.status === 'Recovered' && <StatusBadge status="Recovered" />}
              </div>

              {primaryMatch.handover?.completedAt ? (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/25 space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[#9C90AD] block">Safe Exchange Location</span>
                      <span className="text-[#F7F4FB] font-semibold mt-0.5 block">
                        {primaryMatch.handover.pickupLocation}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#9C90AD] block">Recovered At</span>
                      <span className="font-mono tabular-nums text-emerald-300 font-semibold mt-0.5 block">
                        {formatDateTime(primaryMatch.handover.completedAt)}
                      </span>
                    </div>
                  </div>
                  {primaryMatch.handover.notes && (
                    <p className="text-[#C8BED8] pt-1">Notes: {primaryMatch.handover.notes}</p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveHandover} className="space-y-5">
                  {/* Interactive Safe Exchange Hub Cards */}
                  <div className="space-y-2.5">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#D6CCE4]">
                      <MapPin className="w-3.5 h-3.5 text-[#FF8CA3]" aria-hidden="true" />
                      <span>Select a Monitored Safe Exchange Hub</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SAFE_PICKUP_ZONES.slice(0, 4).map((zone) => {
                        const [venue, desk] = zone.split('—').map((s) => s.trim());
                        const active = pickupLocation === zone;
                        return (
                          <motion.button
                            key={zone}
                            type="button"
                            aria-pressed={active}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.99 }}
                            onClick={() => setPickupLocation(zone)}
                            className={`text-left p-3.5 rounded-xl border transition-all space-y-1 ${
                              active
                                ? 'bg-emerald-500/12 border-emerald-400/50 shadow-[0_0_20px_-10px_rgba(52,211,153,0.5)]'
                                : 'bg-[#0F0A17] border-white/[0.08] hover:border-white/[0.18]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#F7F4FB] truncate">
                                {venue}
                              </span>
                              {active && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-[#9C90AD] truncate">{desk}</p>
                            <span className="inline-block text-[10px] font-semibold text-emerald-300/90">
                              Staffed &amp; Monitored
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPickupLocation('__custom__')}
                      className={`text-xs font-semibold transition-colors ${
                        pickupLocation === '__custom__'
                          ? 'text-[#FFC107]'
                          : 'text-[#9C90AD] hover:text-white'
                      }`}
                    >
                      + Use another monitored public venue
                    </button>

                    {pickupLocation === '__custom__' && (
                      <input
                        type="text"
                        value={customLocation}
                        onChange={(e) => setCustomLocation(e.target.value)}
                        placeholder="Enter public exchange venue..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.12] text-sm text-[#F7F4FB]"
                      />
                    )}
                  </div>

                  {/* Quick Time Slot Chips + Custom Picker */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="case-pickup-time"
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#D6CCE4]"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#FFC107]" aria-hidden="true" />
                        <span>Pickup Date &amp; Time</span>
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { label: 'In 2 hrs', fn: () => applyQuickTimeSlot(2) },
                          { label: 'Today 5:30 PM', fn: () => applyQuickTimeSlot(0, 17) },
                          { label: 'Tomorrow 10 AM', fn: () => applyQuickTimeSlot(24, 10) },
                        ].map((slot) => (
                          <button
                            key={slot.label}
                            type="button"
                            onClick={slot.fn}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-medium text-[#FFD65B] transition-colors"
                          >
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            <span>{slot.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      id="case-pickup-time"
                      type="datetime-local"
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-xs font-mono text-[#F7F4FB]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="case-handover-notes"
                      className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                    >
                      Handover Notes (Optional)
                    </label>
                    <input
                      id="case-handover-notes"
                      type="text"
                      value={handoverNotes}
                      onChange={(e) => setHandoverNotes(e.target.value)}
                      placeholder="e.g., Bring photo ID and reference match ID at reception."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5]"
                    />
                  </div>

                  {primaryMatch.handover && (
                    <p className="text-xs text-emerald-300">
                      Scheduled for{' '}
                      <span className="font-mono tabular-nums">
                        {formatDateTime(primaryMatch.handover.pickupTime)}
                      </span>{' '}
                      at {primaryMatch.handover.pickupLocation}.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-[#F7F4FB] transition-colors"
                    >
                      {primaryMatch.handover ? 'Update Handover' : 'Schedule Handover'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkRecovered(primaryMatch.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#071510] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Mark Recovered &amp; Close Case</span>
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {/* Linked Smart Matches */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="section-kicker">Candidate Pairings</p>
                <h2 className="text-lg font-bold text-[#F7F4FB] mt-0.5">
                  Matched Opposite-Type Reports ({relatedMatches.length})
                </h2>
              </div>
            </div>

            {relatedMatches.length === 0 ? (
              <div className="detective-card p-6 space-y-2">
                <p className="text-sm font-semibold text-[#F7F4FB]">No matches linked yet</p>
                <p className="text-xs text-[#9C90AD] leading-relaxed">
                  Click <strong className="text-[#F7F4FB]">Scan Opposite Reports</strong> above to run Gemini across all active{' '}
                  {item.type === 'lost' ? 'Found' : 'Lost'} items.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {relatedMatches.map((m) => {
                  const lost = allReports.find((r) => r.id === m.lostItemId);
                  const found = allReports.find((r) => r.id === m.foundItemId);
                  if (!lost || !found) return null;
                  return (
                    <MatchCard
                      key={m.id}
                      match={m}
                      lostItem={lost}
                      foundItem={found}
                      onVerify={onOpenVerification}
                      onDismiss={onDismissMatch}
                      onInspectCase={onSelectCase}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
