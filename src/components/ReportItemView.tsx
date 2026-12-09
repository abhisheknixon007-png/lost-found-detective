import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ImagePlus,
  Lock,
  MapPin,
  ScanSearch,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { ITEM_CATEGORIES } from '../data/demoData';
import { analyzeItemWithGemini } from '../services/api';
import { ExtractedAttributes, ItemCategory, ReportType } from '../types';
import { formatDateTime, toLocalDateTimeInputValue } from '../utils/format';
import { ErrorRetryBanner, SkeletonLoader } from './SkeletonLoader';
import {
  CategoryIcon,
  ItemMediaFrame,
  ReportTypeBadge,
  StatusBadge,
} from './StatusBadge';

export interface NewReportDraft {
  type: ReportType;
  category: ItemCategory;
  description: string;
  color: string;
  brandOrMarks: string;
  privateDetails?: string;
  location: string;
  timestamp: string;
  reporterName: string;
  reporterContact: string;
  photoUrl?: string;
  extractedAttributes: ExtractedAttributes;
}

const SAMPLE_PHOTOS = [
  {
    label: 'Car Keys',
    url: '/src/assets/images/item_car_keys_1796799230306.jpg',
    category: 'Keys' as ItemCategory,
  },
  {
    label: 'Sage Phone',
    url: '/src/assets/images/item_smartphone_case_1796799230638.jpg',
    category: 'Phone' as ItemCategory,
  },
  {
    label: 'Leather Wallet',
    url: '/src/assets/images/item_leather_wallet_1796799229124.jpg',
    category: 'Wallet' as ItemCategory,
  },
];

interface ReportItemViewProps {
  onSubmitReport: (draft: NewReportDraft) => Promise<void>;
  initialPreset?: 'lost-keys' | 'lost-phone' | 'found-umbrella' | null;
  onClearPreset?: () => void;
}

export function ReportItemView({
  onSubmitReport,
  initialPreset,
  onClearPreset,
}: ReportItemViewProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [type, setType] = useState<ReportType>('lost');
  const [category, setCategory] = useState<ItemCategory>('Keys');
  const [color, setColor] = useState('');
  const [brandOrMarks, setBrandOrMarks] = useState('');
  const [location, setLocation] = useState('');
  const [timestamp, setTimestamp] = useState(() => toLocalDateTimeInputValue());
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');

  const [description, setDescription] = useState('');
  const [privateDetails, setPrivateDetails] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoMimeType, setPhotoMimeType] = useState<string | undefined>(undefined);
  const [isDragging, setIsDragging] = useState(false);

  const [extracted, setExtracted] = useState<ExtractedAttributes | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialPreset) {
      applyPreset(initialPreset);
      onClearPreset?.();
    }
  }, [initialPreset]);

  function applyPreset(preset: 'lost-keys' | 'lost-phone' | 'found-umbrella') {
    setErrorMsg(null);
    setExtracted(null);
    setPhotoDataUrl(undefined);
    setPhotoMimeType(undefined);
    if (preset === 'lost-keys') {
      setType('lost');
      setCategory('Keys');
      setColor('Tan Leather & Matte Black');
      setBrandOrMarks('Braided tan leather strap, brass clasp, 3-button matte black Subaru fob');
      setLocation('Northside Park — South Walking Path');
      setTimestamp(toLocalDateTimeInputValue(new Date(Date.now() - 2.5 * 3600 * 1000)));
      setReporterName('Alex Rivera');
      setReporterContact('alex.rivera@example.com');
      setDescription(
        'Dropped my Subaru car key fob and three house keys clipped to a braided tan leather keychain while walking my dog near the granite benches at Northside Park this afternoon.'
      );
      setPrivateDetails('');
    } else if (preset === 'lost-phone') {
      setType('lost');
      setCategory('Phone');
      setColor('Sage Green & Dark Titanium');
      setBrandOrMarks('Matte sage MagSafe silicone case, tiny chip on bottom-left screen protector');
      setLocation('Bistro Terrazzo, Civic Plaza');
      setTimestamp(toLocalDateTimeInputValue(new Date(Date.now() - 3.3 * 3600 * 1000)));
      setReporterName('Samira Okafor');
      setReporterContact('samira.okafor@example.com');
      setDescription(
        'Left my dark titanium iPhone Pro in a muted sage green silicone MagSafe case on the coffee counter at Bistro Terrazzo near Civic Plaza.'
      );
      setPrivateDetails('');
    } else {
      setType('found');
      setCategory('Umbrella');
      setColor('Matte Black & Cedar Wood');
      setBrandOrMarks('Curved cedar wood crook handle, brass collar ring, woven black wrist strap');
      setLocation('Riverfront Ferry Terminal — Pier 3 Bench');
      setTimestamp(toLocalDateTimeInputValue(new Date(Date.now() - 5.2 * 3600 * 1000)));
      setReporterName('Daniel Cho');
      setReporterContact('daniel.cho@example.com');
      setDescription(
        'Found a matte black compact automatic folding umbrella with a curved natural cedar handle and small brass collar ring left on the sheltered bench at Riverfront Ferry Pier 3.'
      );
      setPrivateDetails(
        'Inside canopy has a small silver stitched tailor tag reading "C.L. 2024". Automatic button has a faint scratch.'
      );
    }
    setStep(2);
  }

  function processImageFile(file: File) {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Image file must be smaller than 6 MB.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setPhotoMimeType(file.type);
        setExtracted(null);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processImageFile(file);
  }

  async function attachSamplePhoto(url: string, cat: ItemCategory) {
    setErrorMsg(null);
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotoDataUrl(reader.result);
          setPhotoMimeType(blob.type || 'image/jpeg');
          setCategory(cat);
          setExtracted(null);
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      setErrorMsg('Could not load sample photo.');
    }
  }

  function handleNextStep() {
    if (!location.trim()) {
      setErrorMsg('Please enter the location where the item was lost or found before continuing.');
      return;
    }
    setErrorMsg(null);
    setStep(2);
  }

  async function runGeminiExtraction() {
    if (!description.trim() && !photoDataUrl) {
      setErrorMsg('Add a description or upload a photo before running Gemini analysis.');
      return;
    }
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const attrs = await analyzeItemWithGemini({
        type,
        category,
        description,
        color,
        brandOrMarks,
        location,
        timestamp,
        imageBase64: photoDataUrl,
        imageMimeType: photoMimeType,
      });
      setExtracted(attrs);
      if (!color.trim() && attrs.color) setColor(attrs.color);
      const matchedCat = ITEM_CATEGORIES.find(
        (c) => c.toLowerCase() === attrs.category.toLowerCase()
      );
      if (matchedCat) setCategory(matchedCat);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to analyze item with Gemini.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!location.trim()) {
      setStep(1);
      setErrorMsg('Location is required to file a report.');
      return;
    }
    if (!description.trim() && !photoDataUrl) {
      setErrorMsg('Please enter an item description or upload a photo.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      let finalAttributes = extracted;
      if (!finalAttributes) {
        try {
          finalAttributes = await analyzeItemWithGemini({
            type,
            category,
            description,
            color,
            brandOrMarks,
            location,
            timestamp,
            imageBase64: photoDataUrl,
            imageMimeType: photoMimeType,
          });
          setExtracted(finalAttributes);
        } catch (err) {
          finalAttributes = {
            conciseTitle: `${color ? `${color} ` : ''}${category}`.trim(),
            category,
            color: color || 'Unspecified',
            material: 'Unspecified',
            brand: brandOrMarks || 'Unspecified',
            distinguishingFeatures: brandOrMarks
              ? brandOrMarks
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
              : ['Filed manually (pending Gemini extraction)'],
            summary: description.slice(0, 140),
          };
          setErrorMsg(
            err instanceof Error
              ? `${err.message} Saved with manual details.`
              : 'Gemini extraction failed; saved with manual details.'
          );
        }
      }

      const isoTimestamp = timestamp
        ? new Date(timestamp).toISOString()
        : new Date().toISOString();

      await onSubmitReport({
        type,
        category,
        description: description.trim() || `${category} reported at ${location}`,
        color: color.trim() || finalAttributes.color,
        brandOrMarks: brandOrMarks.trim() || finalAttributes.brand,
        privateDetails:
          type === 'found' && privateDetails.trim() ? privateDetails.trim() : undefined,
        location: location.trim(),
        timestamp: isoTimestamp,
        reporterName: reporterName.trim() || 'Anonymous Reporter',
        reporterContact: reporterContact.trim() || 'Not provided',
        photoUrl: photoDataUrl,
        extractedAttributes: finalAttributes,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to file report.');
    } finally {
      setSubmitting(false);
    }
  }

  const livePreviewTitle =
    extracted?.conciseTitle ||
    (color.trim() ? `${color.trim()} ${category}` : `Untitled ${category}`);

  const previewTimestamp = timestamp
    ? formatDateTime(new Date(timestamp).toISOString())
    : 'Just now';

  const readinessScore = Math.min(
    100,
    (location.trim() ? 25 : 0) +
      (color.trim() ? 15 : 0) +
      (brandOrMarks.trim() ? 15 : 0) +
      (description.trim().length > 20 ? 25 : description.trim().length > 0 ? 10 : 0) +
      (photoDataUrl ? 20 : 0)
  );

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="section-kicker">Intake Workflow</p>
          <h1 className="font-display-italic text-3xl sm:text-4xl text-[#F7F4FB]">
            Report a <span className="gradient-text">Lost or Found Item</span>
          </h1>
          <p className="text-sm text-[#B8ADC7]">
            Complete two guided steps with live preview. Drag &amp; drop a photo to test Gemini multimodal analysis.
          </p>
        </div>

        {/* Quick Fill Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="section-kicker text-[10px] mr-1">Demo Fill:</span>
          <button
            type="button"
            onClick={() => applyPreset('lost-keys')}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[#FFD65B] font-medium transition-colors"
          >
            Lost Keys
          </button>
          <button
            type="button"
            onClick={() => applyPreset('lost-phone')}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[#FFD65B] font-medium transition-colors"
          >
            Lost Phone
          </button>
          <button
            type="button"
            onClick={() => applyPreset('found-umbrella')}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[#FFD65B] font-medium transition-colors"
          >
            Found Umbrella
          </button>
        </div>
      </div>

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 detective-card p-6 sm:p-7 space-y-6 overflow-hidden"
        >
          {/* Stepper Header */}
          <div className="flex items-center gap-3 pb-5 border-b border-white/[0.08]">
            <button
              type="button"
              aria-current={step === 1 ? 'step' : undefined}
              onClick={() => setStep(1)}
              className="flex items-center gap-2.5 text-left group"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all ${
                  step === 1
                    ? 'text-[#120916] shadow-[0_0_16px_rgba(255,94,126,0.45)]'
                    : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                }`}
                style={step === 1 ? { background: 'var(--accent-gradient)' } : undefined}
              >
                {step > 1 ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : '1'}
              </span>
              <div>
                <span className="block text-[10px] uppercase tracking-widest text-[#A89CBD]">
                  Step 1 of 2
                </span>
                <span
                  className={`text-xs font-semibold ${
                    step === 1 ? 'text-[#F7F4FB]' : 'text-[#C5BAD6] group-hover:text-white'
                  }`}
                >
                  Type &amp; Basics
                </span>
              </div>
            </button>

            <div className="h-0.5 flex-1 bg-white/[0.08] rounded-full overflow-hidden">
              <motion.div
                animate={{ width: step === 2 ? '100%' : '0%' }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
                style={{ background: 'var(--accent-gradient)' }}
              />
            </div>

            <button
              type="button"
              aria-current={step === 2 ? 'step' : undefined}
              onClick={handleNextStep}
              className="flex items-center gap-2.5 text-left group"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all ${
                  step === 2
                    ? 'text-[#120916] shadow-[0_0_16px_rgba(255,94,126,0.45)]'
                    : 'bg-[#0F0A17] border border-white/[0.12] text-[#A89CBD]'
                }`}
                style={step === 2 ? { background: 'var(--accent-gradient)' } : undefined}
              >
                2
              </span>
              <div>
                <span className="block text-[10px] uppercase tracking-widest text-[#A89CBD]">
                  Step 2 of 2
                </span>
                <span
                  className={`text-xs font-semibold ${
                    step === 2 ? 'text-[#F7F4FB]' : 'text-[#A89CBD] group-hover:text-white'
                  }`}
                >
                  Details &amp; Photo
                </span>
              </div>
            </button>
          </div>

          {errorMsg && (
            <ErrorRetryBanner
              message={errorMsg}
              onRetry={step === 2 ? runGeminiExtraction : undefined}
            />
          )}

          <AnimatePresence mode="wait" initial={false}>
            {step === 1 ? (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-5"
              >
                {/* Report Type Cards */}
                <div className="space-y-2">
                  <span className="section-kicker block">Report Type</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          val: 'lost' as const,
                          title: 'I Lost an Item',
                          desc: 'Search custody records & verify ownership',
                        },
                        {
                          val: 'found' as const,
                          title: 'I Found an Item',
                          desc: 'Log evidence & match with its owner',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = type === opt.val;
                      return (
                        <motion.button
                          key={opt.val}
                          type="button"
                          aria-pressed={active}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => setType(opt.val)}
                          className={`p-4 rounded-2xl border text-left transition-all ${
                            active
                              ? opt.val === 'lost'
                                ? 'bg-[#FF5E7E]/12 border-[#FF5E7E]/50 shadow-[0_0_24px_-8px_rgba(255,94,126,0.45)]'
                                : 'bg-[#FFC107]/12 border-[#FFC107]/50 shadow-[0_0_24px_-8px_rgba(255,193,7,0.4)]'
                              : 'bg-[#0F0A17] border-white/[0.08] hover:border-white/[0.16]'
                          }`}
                        >
                          <ReportTypeBadge type={opt.val} />
                          <p className="text-sm font-bold text-[#F7F4FB] mt-2">{opt.title}</p>
                          <p className="text-xs text-[#B8ADC7] mt-0.5">{opt.desc}</p>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Visual Category Tile Selector */}
                <div className="space-y-2">
                  <span className="section-kicker block">Category</span>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {ITEM_CATEGORIES.map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setCategory(cat)}
                          className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-[11px] font-semibold transition-all ${
                            active
                              ? 'bg-[#FF5E7E]/15 border-[#FF5E7E]/50 text-[#F7F4FB]'
                              : 'bg-[#0F0A17] border-white/[0.07] text-[#B8ADC7] hover:text-white hover:border-white/[0.16]'
                          }`}
                        >
                          <CategoryIcon
                            category={cat}
                            className={`w-4 h-4 ${active ? 'text-[#FFC107]' : 'text-[#A89CBD]'}`}
                          />
                          <span className="truncate max-w-full">{cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="wizard-location"
                      className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                    >
                      Location *
                    </label>
                    <input
                      id="wizard-location"
                      type="text"
                      required
                      aria-required="true"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Northside Park, Central Station"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FF5E7E]/60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-time"
                      className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                    >
                      Date &amp; Time
                    </label>
                    <input
                      id="wizard-time"
                      type="datetime-local"
                      value={timestamp}
                      onChange={(e) => setTimestamp(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-xs font-mono text-[#F7F4FB] focus:border-[#FF5E7E]/60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="wizard-color"
                      className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                    >
                      Primary Color
                    </label>
                    <input
                      id="wizard-color"
                      type="text"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="e.g., Sage green, Dark espresso"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FF5E7E]/60"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wizard-brand"
                      className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                    >
                      Brand / Unique Marks
                    </label>
                    <input
                      id="wizard-brand"
                      type="text"
                      value={brandOrMarks}
                      onChange={(e) => setBrandOrMarks(e.target.value)}
                      placeholder="e.g., Yellow pin, sticker, brass clasp"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FF5E7E]/60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.07]">
                  <div>
                    <label
                      htmlFor="wizard-name"
                      className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="wizard-name"
                      type="text"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FF5E7E]/60"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wizard-contact"
                      className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                    >
                      Contact Email
                    </label>
                    <input
                      id="wizard-contact"
                      type="email"
                      value={reporterContact}
                      onChange={(e) => setReporterContact(e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FF5E7E]/60"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="gradient-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs"
                  >
                    <span>Continue to Details &amp; Photo</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-5"
              >
                {/* Description */}
                <div>
                  <label
                    htmlFor="wizard-description"
                    className="block text-xs font-semibold text-[#D6CCE4] mb-1.5"
                  >
                    Detailed Description *
                  </label>
                  <textarea
                    id="wizard-description"
                    rows={4}
                    required
                    aria-required="true"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe where it was last seen or found, visible wear, materials, and context..."
                    className="w-full px-3.5 py-3 rounded-xl bg-[#0F0A17] border border-white/[0.1] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FF5E7E]/60 resize-none"
                  />
                </div>

                {/* Sealed Custody Details for Found items */}
                {type === 'found' && (
                  <div className="p-4 rounded-2xl bg-[#0F0A17] border border-[#FFC107]/25 space-y-2">
                    <label
                      htmlFor="wizard-private"
                      className="flex items-center gap-2 text-xs font-semibold text-[#FFD65B]"
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sealed Custody Details (Hidden from Claimants)</span>
                    </label>
                    <p className="text-[11px] text-[#B8ADC7]">
                      Only the Gemini verification agent can see these details to verify the true owner.
                    </p>
                    <textarea
                      id="wizard-private"
                      rows={2}
                      value={privateDetails}
                      onChange={(e) => setPrivateDetails(e.target.value)}
                      placeholder="e.g., Engravings inside, pocket contents, lockscreen image, hidden tags..."
                      className="w-full px-3 py-2.5 rounded-xl bg-[#130E1C] border border-white/[0.08] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FFC107]/60 resize-none"
                    />
                  </div>
                )}

                {/* Interactive Drag-and-Drop Photo Upload + Sample Photos */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#D6CCE4]">
                      Item Photo (Drag &amp; Drop or Click — Gemini Vision)
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <ImagePlus className="w-3.5 h-3.5 text-[#A89CBD]" aria-hidden="true" />
                      <span className="text-[#A89CBD]">Try sample:</span>
                      {SAMPLE_PHOTOS.map((s) => (
                        <button
                          key={s.label}
                          type="button"
                          onClick={() => attachSamplePhoto(s.url, s.category)}
                          className="text-[#FFC107] hover:underline"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {photoDataUrl ? (
                    <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#0F0A17] border border-[#FF5E7E]/35">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={photoDataUrl}
                          alt="Uploaded preview"
                          className="w-16 h-16 rounded-xl object-cover border border-white/[0.1]"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F7F4FB]">
                            Photo attached &amp; ready
                          </p>
                          <p className="text-[11px] text-[#9C90AD]">
                            Click &ldquo;Analyze with Gemini AI&rdquo; below to extract visual clues
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoDataUrl(undefined);
                          setPhotoMimeType(undefined);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-2 rounded-lg text-[#9C90AD] hover:text-white hover:bg-white/[0.06]"
                        aria-label="Remove photo"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      className={`w-full flex flex-col items-center justify-center gap-2 py-7 px-4 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
                        isDragging
                          ? 'border-[#FF5E7E] bg-[#FF5E7E]/10 shadow-[0_0_28px_-8px_rgba(255,94,126,0.5)] scale-[1.01]'
                          : 'border-white/[0.15] bg-[#0F0A17] hover:border-[#FF5E7E]/50 hover:bg-[#150E20]'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-white/[0.05] text-[#FF8CA3] flex items-center justify-center">
                        <Upload className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-semibold text-[#F7F4FB]">
                        {isDragging
                          ? 'Drop photo right here'
                          : 'Drag & drop a photo here, or click to browse'}
                      </span>
                      <span className="text-[11px] text-[#A89CBD]">
                        JPG, PNG, or WebP · Max 6 MB
                      </span>
                    </div>
                  )}
                </div>

                {/* Gemini Multimodal Extraction Button + Skeleton Loader */}
                {analyzing ? (
                  <SkeletonLoader
                    statusMessage={
                      photoDataUrl
                        ? 'Analyzing photo and extracting structured attributes...'
                        : 'Analyzing description and extracting structured attributes...'
                    }
                    lines={3}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={runGeminiExtraction}
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-xs font-semibold text-[#F7F4FB] transition-colors disabled:opacity-50"
                  >
                    <ScanSearch className="w-4 h-4 text-[#FFC107]" aria-hidden="true" />
                    <span>
                      {extracted ? 'Re-Analyze with Gemini' : 'Analyze with Gemini AI'}
                    </span>
                  </button>
                )}

                {submitting && (
                  <SkeletonLoader
                    statusMessage="Filing report and scanning opposite-type records for smart matches..."
                    lines={2}
                  />
                )}

                {/* Step 2 Navigation Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#D6CCE4] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Back to Basics</span>
                  </button>

                  <button
                    type="submit"
                    disabled={submitting || analyzing}
                    className="gradient-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {submitting
                        ? 'Submitting & Matching...'
                        : 'Submit Report & Scan Matches'}
                    </span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Right Side: Live Item Preview Card with Match Readiness Meter */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="detective-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
              <span className="section-kicker">Live Report Preview</span>
              <StatusBadge status="Reported" size="xs" />
            </div>

            <ItemMediaFrame
              photoUrl={photoDataUrl}
              title={livePreviewTitle}
              category={category}
              type={type}
              aspectClass="aspect-[16/10]"
            />

            <div className="p-5 space-y-4">
              {/* Match Signal Strength Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#9C90AD] font-medium">Match Signal Strength</span>
                  <span className="font-mono tabular-nums font-semibold text-[#FFC107]">
                    {readinessScore}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                  <motion.div
                    animate={{ width: `${readinessScore}%` }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full"
                    style={{ background: 'var(--accent-gradient)' }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <ReportTypeBadge type={type} />
                <span className="text-xs text-[#9C90AD]">{category}</span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#F7F4FB] leading-snug">
                  {livePreviewTitle}
                </h2>
                <p className="text-xs text-[#B8ADC7] mt-1.5 leading-relaxed line-clamp-3">
                  {description.trim() ||
                    'Your item description will appear here as you complete Step 2.'}
                </p>
              </div>

              <div className="space-y-2 pt-3 border-t border-white/[0.07] text-xs">
                <div className="flex items-center gap-2 text-[#C8BED8]">
                  <MapPin className="w-3.5 h-3.5 text-[#FF8CA3] shrink-0" aria-hidden="true" />
                  <span className="truncate">{location.trim() || 'Location not set yet'}</span>
                </div>
                <div className="flex items-center gap-2 text-[#9C90AD]">
                  <Calendar className="w-3.5 h-3.5 text-[#FFC107] shrink-0" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{previewTimestamp}</span>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.07] text-xs">
                <div>
                  <dt className="text-[#A89CBD]">Color</dt>
                  <dd className="text-[#F7F4FB] font-medium mt-0.5 truncate">
                    {color.trim() || extracted?.color || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A89CBD]">Brand / Marks</dt>
                  <dd className="text-[#F7F4FB] font-medium mt-0.5 truncate">
                    {brandOrMarks.trim() || extracted?.brand || '—'}
                  </dd>
                </div>
              </dl>

              {extracted && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pt-4 border-t border-white/[0.08] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="section-kicker text-[#FFC107]">
                      Gemini Extracted Traits
                    </span>
                    <span className="text-[11px] text-emerald-300 font-medium">Ready</span>
                  </div>
                  <p className="text-xs text-[#B8ADC7] leading-relaxed">
                    Material: <strong className="text-[#F7F4FB]">{extracted.material}</strong>
                  </p>
                  <ul className="space-y-1 text-xs text-[#C8BED8]">
                    {extracted.distinguishingFeatures.slice(0, 4).map((feat, idx) => (
                      <li key={idx} className="leading-snug">
                        • {feat}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
