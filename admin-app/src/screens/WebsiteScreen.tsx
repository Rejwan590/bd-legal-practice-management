import React, { useState, useEffect, useCallback } from 'react';
import {
  Globe,
  Layers,
  Video,
  Newspaper,
  Settings,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Plus,
  Edit2,
  Trash2,
  Archive,
  CheckCircle,
  AlertCircle,
  UploadCloud,
  Pin,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import {
  SitePreviewResponse,
  SiteSection,
  SiteSectionType,
  SiteStateResponse,
  SiteUpdate,
  SiteVideo,
} from '../types/adminTypes';
import { ResponsiveModal } from '../components/ResponsiveModal';

type WebsiteTab = 'sections' | 'videos' | 'updates' | 'settings';

function extractYoutubeIdClient(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0] || '';
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'v')) {
        return /^[A-Za-z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const WebsiteScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<WebsiteTab>('sections');
  const [state, setState] = useState<SiteStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<SitePreviewResponse | null>(null);
  const [previewLang, setPreviewLang] = useState<'en' | 'bn'>('en');

  // Section Editor Modal
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<SiteSection | null>(null);
  const [secKey, setSecKey] = useState('');
  const [secType, setSecType] = useState<SiteSectionType>('custom');
  const [secEnText, setSecEnText] = useState('{}');
  const [secBnText, setSecBnText] = useState('{}');

  // Video Editor Modal
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<SiteVideo | null>(null);
  const [vidKind, setVidKind] = useState<'overview' | 'tutorial' | 'other'>('overview');
  const [vidTitleEn, setVidTitleEn] = useState('');
  const [vidTitleBn, setVidTitleBn] = useState('');
  const [vidDescEn, setVidDescEn] = useState('');
  const [vidDescBn, setVidDescBn] = useState('');
  const [vidYoutubeInput, setVidYoutubeInput] = useState('');
  const [thumbStatus, setThumbStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  // Update Editor Modal
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState<SiteUpdate | null>(null);
  const [updDate, setUpdDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [updTag, setUpdTag] = useState<'NEWS' | 'UPDATE'>('NEWS');
  const [updTitleEn, setUpdTitleEn] = useState('');
  const [updTitleBn, setUpdTitleBn] = useState('');
  const [updBodyEn, setUpdBodyEn] = useState('');
  const [updBodyBn, setUpdBodyBn] = useState('');
  const [updPinned, setUpdPinned] = useState(false);

  // Settings Forms
  const [contactForm, setContactForm] = useState({
    whatsappNumber: '8801712635642',
    whatsappDemoMessageEn: 'Hello, I would like a demo of Lawyers eChamber',
    whatsappCustomPlanMessageEn: 'Hello, I would like a custom plan for Lawyers eChamber',
    ownerName: 'MD Rejwan Ahmed Riad',
    displayPhone: '01712635642',
    domainText: 'lawyersechamber.app',
    appUrl: 'https://app.lawyersechamber.app',
  });

  const [seoForm, setSeoForm] = useState({
    titleEn: 'Lawyers eChamber — Smart Practice Management',
    titleBn: 'লইয়ার্স ই-চেম্বার — স্মার্ট প্র্যাকটিস ম্যানেজমেন্ট',
    descriptionEn: 'Cases, hearings, clients, files and fees in one place. Made for law chambers in Bangladesh.',
    descriptionBn: 'মামলা, শুনানি, মক্কেল, ফাইল এবং ফি সব এক জায়গায়।',
    canonicalUrl: 'https://lawyersechamber.app',
    ogImageUrl: 'https://lawyersechamber.app/brand/lawyers-echamber-logo-full.png',
  });

  const [pricingForm, setPricingForm] = useState({
    headingEn: 'Simple monthly plans',
    headingBn: 'সহজ মাসিক প্ল্যান',
    foundingBadgeEn: 'Founding offer: first 10 chambers, price locked for 12 months',
    foundingBadgeBn: 'ফাউন্ডিং অফার: প্রথম ১০টি চেম্বারের জন্য ১২ মাসের ফিক্সড প্রাইস',
    annualRuleEn: 'Extra user or device: ৳100 per month each. Pay yearly and get 2 months free.',
    annualRuleBn: 'অতিরিক্ত ইউজার বা ডিভাইস: প্রতি মাসে ৳১০০। বার্ষিক পেমেন্টে ২ মাস ফ্রি।',
    customPlanPromptEn: 'Need something different?',
    customPlanPromptBn: 'ভিন্ন কিছু প্রয়োজন?',
    customPlanLinkTextEn: 'Contact us',
    customPlanLinkTextBn: 'যোগাযোগ করুন',
    customPlanSuffixEn: 'for a custom plan.',
    customPlanSuffixBn: 'কাস্টম প্ল্যানের জন্য।',
    highlightedPlanId: 'chamber',
    highlightBadgeEn: 'FOR TEAMS',
    highlightBadgeBn: 'টিমের জন্য',
    foundingSolo: 499,
    foundingChamber: 999,
    foundingProfessional: 1999,
  });

  const loadState = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getSiteState();
      setState(res);

      if (res.settings?.contact) {
        setContactForm((prev) => ({ ...prev, ...(res.settings.contact as Record<string, any>) }));
      }
      if (res.settings?.seo) {
        setSeoForm((prev) => ({ ...prev, ...(res.settings.seo as Record<string, any>) }));
      }
      if (res.settings?.pricing_display) {
        const pd = res.settings.pricing_display as Record<string, any>;
        const fp = (pd.foundingPricesBdt || {}) as Record<string, number>;
        setPricingForm((prev) => ({
          ...prev,
          headingEn: pd.headingEn ?? prev.headingEn,
          headingBn: pd.headingBn ?? prev.headingBn,
          foundingBadgeEn: pd.foundingBadgeEn ?? prev.foundingBadgeEn,
          foundingBadgeBn: pd.foundingBadgeBn ?? prev.foundingBadgeBn,
          annualRuleEn: pd.annualRuleEn ?? prev.annualRuleEn,
          annualRuleBn: pd.annualRuleBn ?? prev.annualRuleBn,
          customPlanPromptEn: pd.customPlanPromptEn ?? prev.customPlanPromptEn,
          customPlanPromptBn: pd.customPlanPromptBn ?? prev.customPlanPromptBn,
          customPlanLinkTextEn: pd.customPlanLinkTextEn ?? prev.customPlanLinkTextEn,
          customPlanLinkTextBn: pd.customPlanLinkTextBn ?? prev.customPlanLinkTextBn,
          customPlanSuffixEn: pd.customPlanSuffixEn ?? prev.customPlanSuffixEn,
          customPlanSuffixBn: pd.customPlanSuffixBn ?? prev.customPlanSuffixBn,
          highlightedPlanId: pd.highlightedPlanId ?? prev.highlightedPlanId,
          highlightBadgeEn: pd.highlightBadgeEn ?? prev.highlightBadgeEn,
          highlightBadgeBn: pd.highlightBadgeBn ?? prev.highlightBadgeBn,
          foundingSolo: typeof fp.solo === 'number' ? fp.solo : prev.foundingSolo,
          foundingChamber: typeof fp.chamber === 'number' ? fp.chamber : prev.foundingChamber,
          foundingProfessional: typeof fp.professional === 'number' ? fp.professional : prev.foundingProfessional,
        }));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load website CMS state');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handlePublishAll = async () => {
    setSaving(true);
    setError(null);
    try {
      await adminApi.publishSite();
      await loadState();
      showToast('All draft changes published to live landing site.');
    } catch (err: any) {
      setError(err.message || 'Failed to publish site');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPreview = async () => {
    setError(null);
    try {
      const data = await adminApi.previewSite();
      setPreviewData(data);
      setPreviewOpen(true);
    } catch (err: any) {
      setError(err.message || 'Failed to load draft preview');
    }
  };

  // --- Sections handlers ---
  const openSectionModal = (sec: SiteSection | null) => {
    setEditingSection(sec);
    if (sec) {
      setSecKey(sec.key);
      setSecType(sec.type);
      setSecEnText(JSON.stringify(sec.contentEnJson, null, 2));
      setSecBnText(JSON.stringify(sec.contentBnJson, null, 2));
    } else {
      setSecKey(`custom-${Date.now().toString().slice(-4)}`);
      setSecType('custom');
      setSecEnText(JSON.stringify({ title: '', paragraphs: [''], items: [] }, null, 2));
      setSecBnText(JSON.stringify({ title: '', paragraphs: [''], items: [] }, null, 2));
    }
    setSectionModalOpen(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const contentEnJson = JSON.parse(secEnText);
      const contentBnJson = JSON.parse(secBnText);
      if (editingSection) {
        await adminApi.updateSiteSection(editingSection.id, {
          contentEnJson,
          contentBnJson,
        });
        showToast(`Section "${editingSection.key}" saved as draft.`);
      } else {
        await adminApi.createSiteSection({
          key: secKey.trim(),
          type: secType,
          sortOrder: (state?.sections.length || 0),
          contentEnJson,
          contentBnJson,
          status: 'draft',
        });
        showToast(`Custom section "${secKey}" created as draft.`);
      }
      setSectionModalOpen(false);
      await loadState();
    } catch (err: any) {
      setError(err.message || 'Failed to save section (check JSON syntax and plain-text rules)');
    } finally {
      setSaving(false);
    }
  };

  const handleReorderSection = async (idx: number, dir: -1 | 1) => {
    if (!state) return;
    const list = [...state.sections];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    try {
      await adminApi.reorderSiteSections(list.map((s) => s.id));
      await loadState();
      showToast('Section order updated.');
    } catch (err: any) {
      setError(err.message || 'Failed to reorder sections');
    }
  };

  const handleToggleSectionVisible = async (sec: SiteSection) => {
    try {
      await adminApi.toggleSiteSectionVisibility(sec.id, !sec.visible);
      await loadState();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle visibility');
    }
  };

  const handleDeleteSection = async (sec: SiteSection) => {
    try {
      await adminApi.deleteSiteSection(sec.id);
      await loadState();
      showToast(`Section "${sec.key}" removed.`);
    } catch (err: any) {
      setError(err.message || 'Failed to delete section');
    }
  };

  // --- Videos handlers ---
  const openVideoModal = (vid: SiteVideo | null) => {
    setEditingVideo(vid);
    setThumbStatus('idle');
    if (vid) {
      setVidKind(vid.kind);
      setVidTitleEn(vid.titleEn);
      setVidTitleBn(vid.titleBn);
      setVidDescEn(vid.descriptionEn);
      setVidDescBn(vid.descriptionBn);
      setVidYoutubeInput(vid.youtubeId);
    } else {
      setVidKind('other');
      setVidTitleEn('');
      setVidTitleBn('');
      setVidDescEn('');
      setVidDescBn('');
      setVidYoutubeInput('');
    }
    setVideoModalOpen(true);
  };

  const extractedYoutubeId = extractYoutubeIdClient(vidYoutubeInput);

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingVideo) {
        await adminApi.updateSiteVideo(editingVideo.id, {
          kind: vidKind,
          titleEn: vidTitleEn,
          titleBn: vidTitleBn,
          descriptionEn: vidDescEn,
          descriptionBn: vidDescBn,
          youtubeId: vidYoutubeInput,
        });
        showToast('Video updated as draft.');
      } else {
        await adminApi.createSiteVideo({
          kind: vidKind,
          titleEn: vidTitleEn,
          titleBn: vidTitleBn,
          descriptionEn: vidDescEn,
          descriptionBn: vidDescBn,
          youtubeId: vidYoutubeInput,
          sortOrder: state?.videos.length || 0,
        });
        showToast('Video added as draft.');
      }
      setVideoModalOpen(false);
      await loadState();
    } catch (err: any) {
      setError(err.message || 'Failed to save video');
    } finally {
      setSaving(false);
    }
  };

  const handleReorderVideo = async (idx: number, dir: -1 | 1) => {
    if (!state) return;
    const list = [...state.videos];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    try {
      await adminApi.reorderSiteVideos(list.map((v) => v.id));
      await loadState();
    } catch (err: any) {
      setError(err.message || 'Failed to reorder videos');
    }
  };

  const handleToggleVideoVisible = async (vid: SiteVideo) => {
    try {
      await adminApi.toggleSiteVideoVisibility(vid.id, !vid.visible);
      await loadState();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle video visibility');
    }
  };

  const handleDeleteVideo = async (vid: SiteVideo) => {
    try {
      await adminApi.deleteSiteVideo(vid.id);
      await loadState();
      showToast('Video removed.');
    } catch (err: any) {
      setError(err.message || 'Failed to remove video');
    }
  };

  // --- Updates handlers ---
  const openUpdateModal = (upd: SiteUpdate | null) => {
    setEditingUpdate(upd);
    if (upd) {
      setUpdDate(upd.date);
      setUpdTag(upd.tag);
      setUpdTitleEn(upd.titleEn);
      setUpdTitleBn(upd.titleBn);
      setUpdBodyEn(upd.bodyEn);
      setUpdBodyBn(upd.bodyBn);
      setUpdPinned(upd.pinned);
    } else {
      setUpdDate(new Date().toISOString().slice(0, 10));
      setUpdTag('NEWS');
      setUpdTitleEn('');
      setUpdTitleBn('');
      setUpdBodyEn('');
      setUpdBodyBn('');
      setUpdPinned(false);
    }
    setUpdateModalOpen(true);
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingUpdate) {
        await adminApi.updateSiteUpdate(editingUpdate.id, {
          date: updDate,
          tag: updTag,
          titleEn: updTitleEn,
          titleBn: updTitleBn,
          bodyEn: updBodyEn,
          bodyBn: updBodyBn,
          pinned: updPinned,
        });
        showToast('Update saved.');
      } else {
        await adminApi.createSiteUpdate({
          date: updDate,
          tag: updTag,
          titleEn: updTitleEn,
          titleBn: updTitleBn,
          bodyEn: updBodyEn,
          bodyBn: updBodyBn,
          pinned: updPinned,
          status: 'draft',
        });
        showToast('Update created as draft.');
      }
      setUpdateModalOpen(false);
      await loadState();
    } catch (err: any) {
      setError(err.message || 'Failed to save update');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleUpdatePublish = async (upd: SiteUpdate) => {
    try {
      await adminApi.updateSiteUpdate(upd.id, {
        status: upd.status === 'published' ? 'draft' : 'published',
      });
      await loadState();
    } catch (err: any) {
      setError(err.message || 'Failed to update status');
    }
  };

  const handleArchiveUpdate = async (upd: SiteUpdate) => {
    try {
      await adminApi.archiveSiteUpdate(upd.id);
      await loadState();
      showToast('Update archived.');
    } catch (err: any) {
      setError(err.message || 'Failed to archive update');
    }
  };

  // --- Settings handlers ---
  const handleSaveSettings = async (key: 'contact' | 'seo' | 'pricing_display') => {
    setSaving(true);
    setError(null);
    try {
      if (key === 'contact') {
        await adminApi.updateSiteSettings('contact', contactForm);
      } else if (key === 'seo') {
        await adminApi.updateSiteSettings('seo', seoForm);
      } else {
        await adminApi.updateSiteSettings('pricing_display', {
          headingEn: pricingForm.headingEn,
          headingBn: pricingForm.headingBn,
          foundingBadgeEn: pricingForm.foundingBadgeEn,
          foundingBadgeBn: pricingForm.foundingBadgeBn,
          annualRuleEn: pricingForm.annualRuleEn,
          annualRuleBn: pricingForm.annualRuleBn,
          customPlanPromptEn: pricingForm.customPlanPromptEn,
          customPlanPromptBn: pricingForm.customPlanPromptBn,
          customPlanLinkTextEn: pricingForm.customPlanLinkTextEn,
          customPlanLinkTextBn: pricingForm.customPlanLinkTextBn,
          customPlanSuffixEn: pricingForm.customPlanSuffixEn,
          customPlanSuffixBn: pricingForm.customPlanSuffixBn,
          highlightedPlanId: pricingForm.highlightedPlanId,
          highlightBadgeEn: pricingForm.highlightBadgeEn,
          highlightBadgeBn: pricingForm.highlightBadgeBn,
          foundingPricesBdt: {
            solo: Number(pricingForm.foundingSolo) || 0,
            chamber: Number(pricingForm.foundingChamber) || 0,
            professional: Number(pricingForm.foundingProfessional) || 0,
          },
        });
      }
      await loadState();
      showToast(`Saved ${key} settings.`);
    } catch (err: any) {
      setError(err.message || `Failed to save ${key} settings`);
    } finally {
      setSaving(false);
    }
  };

  const lastPublishedAt = state?.settings?.general?.lastPublishedAt;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-indigo-400" />
            <span>Website CMS (lawyersechamber.app)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Edit bilingual landing page sections, YouTube walkthroughs, news updates, and contact settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
            Last published:{' '}
            <span className="text-slate-200 font-semibold">
              {lastPublishedAt ? new Date(lastPublishedAt).toLocaleString() : 'Never'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleOpenPreview}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold min-h-[44px] transition-colors"
          >
            <Eye className="w-4 h-4 text-indigo-400" />
            Preview Draft
          </button>

          <button
            type="button"
            onClick={handlePublishAll}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px] shadow-lg shadow-indigo-600/25 disabled:opacity-50 transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            Publish
          </button>
        </div>
      </div>

      {/* Status Alerts */}
      {error && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {(
          [
            { id: 'sections', label: 'Sections', icon: Layers, count: state?.sections.length },
            { id: 'videos', label: 'Videos', icon: Video, count: state?.videos.length },
            { id: 'updates', label: 'Updates', icon: Newspaper, count: state?.updates.length },
            { id: 'settings', label: 'Contact & Settings', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {'count' in tab && typeof tab.count === 'number' && (
                <span className="px-1.5 py-0.5 text-xs rounded-md bg-black/25">{tab.count}</span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={loadState}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 min-h-[44px]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* TAB 1: SECTIONS */}
      {activeTab === 'sections' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              Page Sections (Ordered)
            </h2>
            <button
              type="button"
              onClick={() => openSectionModal(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Add Custom Section
            </button>
          </div>

          <div className="space-y-3">
            {(state?.sections || []).map((sec, idx) => (
              <div
                key={sec.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-100 text-sm">{sec.key}</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 uppercase">
                      {sec.type}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                        sec.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {sec.status}
                    </span>
                    {!sec.visible && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-300">
                        HIDDEN
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    EN: {(sec.contentEnJson?.headline || sec.contentEnJson?.title || 'Structured copy') as string}
                    {' · '}
                    BN: {(sec.contentBnJson?.headline || sec.contentBnJson?.title || 'বাংলা কপি') as string}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleReorderSection(idx, -1)}
                    className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Move Up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === (state?.sections.length || 1) - 1}
                    onClick={() => handleReorderSection(idx, 1)}
                    className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Move Down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSectionVisible(sec)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium min-h-[44px]"
                  >
                    {sec.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {sec.visible ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openSectionModal(sec)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-semibold min-h-[44px]"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit EN / BN
                  </button>
                  {sec.type === 'custom' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSection(sec)}
                      className="p-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 min-h-[44px] min-w-[44px] flex items-center justify-center"
                      title="Delete custom section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: VIDEOS */}
      {activeTab === 'videos' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              Walkthrough &amp; Tutorial Videos
            </h2>
            <button
              type="button"
              onClick={() => openVideoModal(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Add Video
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(state?.videos || []).map((vid, idx) => (
              <div key={vid.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/20 text-indigo-300 uppercase">
                        {vid.kind}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                          vid.status === 'published'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {vid.status}
                      </span>
                      {!vid.visible && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-300">
                          HIDDEN
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-100 mt-1">{vid.titleEn}</h3>
                    <p className="text-xs text-slate-400">{vid.titleBn}</p>
                    <p className="text-xs font-mono text-indigo-400 mt-1">YouTube ID: {vid.youtubeId}</p>
                  </div>
                  <img
                    src={`https://i.ytimg.com/vi/${vid.youtubeId}/mqdefault.jpg`}
                    alt={vid.titleEn}
                    className="w-28 h-16 object-cover rounded-lg border border-slate-700 bg-slate-950 shrink-0"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleReorderVideo(idx, -1)}
                    className="p-2 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-30 min-h-[40px]"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === (state?.videos.length || 1) - 1}
                    onClick={() => handleReorderVideo(idx, 1)}
                    className="p-2 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-30 min-h-[40px]"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVideoVisible(vid)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs min-h-[40px]"
                  >
                    {vid.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {vid.visible ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openVideoModal(vid)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-indigo-600/20 text-indigo-300 text-xs font-semibold min-h-[40px]"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteVideo(vid)}
                    className="ml-auto p-2 rounded-lg bg-rose-500/10 text-rose-400 min-h-[40px]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: UPDATES */}
      {activeTab === 'updates' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              News &amp; Changelog Updates (Archive-Only)
            </h2>
            <button
              type="button"
              onClick={() => openUpdateModal(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Add Update
            </button>
          </div>

          <div className="space-y-3">
            {(state?.updates || []).map((upd) => (
              <div
                key={upd.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">{upd.date}</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300">
                      {upd.tag}
                    </span>
                    {upd.pinned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300">
                        <Pin className="w-3 h-3" /> PINNED
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                        upd.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : upd.status === 'archived'
                            ? 'bg-slate-700 text-slate-400'
                            : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {upd.status}
                    </span>
                  </div>
                  <div className="font-bold text-slate-100 text-sm">{upd.titleEn}</div>
                  <div className="text-xs text-slate-400">{upd.titleBn}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {upd.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => handleToggleUpdatePublish(upd)}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium min-h-[40px]"
                    >
                      {upd.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openUpdateModal(upd)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-indigo-600/20 text-indigo-300 text-xs font-semibold min-h-[40px]"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit EN / BN
                  </button>
                  {upd.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => handleArchiveUpdate(upd)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-500/10 text-rose-300 text-xs font-medium min-h-[40px]"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      Archive
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CONTACT & SETTINGS */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contact Settings */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-100">Contact &amp; WhatsApp Settings</h3>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">WhatsApp Number (digits only, e.g. 8801712635642)</label>
                <input
                  value={contactForm.whatsappNumber}
                  onChange={(e) => setContactForm({ ...contactForm, whatsappNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Demo Request Message</label>
                <input
                  value={contactForm.whatsappDemoMessageEn}
                  onChange={(e) => setContactForm({ ...contactForm, whatsappDemoMessageEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Custom Plan Message</label>
                <input
                  value={contactForm.whatsappCustomPlanMessageEn}
                  onChange={(e) => setContactForm({ ...contactForm, whatsappCustomPlanMessageEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Footer Name</label>
                  <input
                    value={contactForm.ownerName}
                    onChange={(e) => setContactForm({ ...contactForm, ownerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Display Phone</label>
                  <input
                    value={contactForm.displayPhone}
                    onChange={(e) => setContactForm({ ...contactForm, displayPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Domain Label</label>
                  <input
                    value={contactForm.domainText}
                    onChange={(e) => setContactForm({ ...contactForm, domainText: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Chamber App URL (https://)</label>
                  <input
                    value={contactForm.appUrl}
                    onChange={(e) => setContactForm({ ...contactForm, appUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveSettings('contact')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              Save Contact Settings
            </button>
          </div>

          {/* SEO Settings */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-100">SEO &amp; Open Graph</h3>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Page Title (EN)</label>
                  <input
                    value={seoForm.titleEn}
                    onChange={(e) => setSeoForm({ ...seoForm, titleEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Page Title (BN)</label>
                  <input
                    value={seoForm.titleBn}
                    onChange={(e) => setSeoForm({ ...seoForm, titleBn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Meta Description (EN)</label>
                  <textarea
                    rows={3}
                    value={seoForm.descriptionEn}
                    onChange={(e) => setSeoForm({ ...seoForm, descriptionEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Meta Description (BN)</label>
                  <textarea
                    rows={3}
                    value={seoForm.descriptionBn}
                    onChange={(e) => setSeoForm({ ...seoForm, descriptionBn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Canonical URL (https://)</label>
                <input
                  value={seoForm.canonicalUrl}
                  onChange={(e) => setSeoForm({ ...seoForm, canonicalUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Open Graph Image URL (https://)</label>
                <input
                  value={seoForm.ogImageUrl}
                  onChange={(e) => setSeoForm({ ...seoForm, ogImageUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveSettings('seo')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              Save SEO Settings
            </button>
          </div>

          {/* Pricing Display Settings */}
          <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-100">Pricing Section Display &amp; Founding Offer</h3>
              <span className="text-xs text-indigo-300">
                Regular prices, included users/devices &amp; extra rates are computed live from Plans &amp; Pricing.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Section Heading (EN)</label>
                <input
                  value={pricingForm.headingEn}
                  onChange={(e) => setPricingForm({ ...pricingForm, headingEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Section Heading (BN)</label>
                <input
                  value={pricingForm.headingBn}
                  onChange={(e) => setPricingForm({ ...pricingForm, headingBn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Founding Offer Pill (EN)</label>
                <input
                  value={pricingForm.foundingBadgeEn}
                  onChange={(e) => setPricingForm({ ...pricingForm, foundingBadgeEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Founding Offer Pill (BN)</label>
                <input
                  value={pricingForm.foundingBadgeBn}
                  onChange={(e) => setPricingForm({ ...pricingForm, foundingBadgeBn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Annual &amp; Extra User Rule (EN)</label>
                <input
                  value={pricingForm.annualRuleEn}
                  onChange={(e) => setPricingForm({ ...pricingForm, annualRuleEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Annual &amp; Extra User Rule (BN)</label>
                <input
                  value={pricingForm.annualRuleBn}
                  onChange={(e) => setPricingForm({ ...pricingForm, annualRuleBn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Founding Price: Solo (৳)</label>
                <input
                  type="number"
                  value={pricingForm.foundingSolo}
                  onChange={(e) => setPricingForm({ ...pricingForm, foundingSolo: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Founding Price: Chamber (৳)</label>
                <input
                  type="number"
                  value={pricingForm.foundingChamber}
                  onChange={(e) => setPricingForm({ ...pricingForm, foundingChamber: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Founding Price: Professional (৳)</label>
                <input
                  type="number"
                  value={pricingForm.foundingProfessional}
                  onChange={(e) => setPricingForm({ ...pricingForm, foundingProfessional: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveSettings('pricing_display')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              Save Pricing Display Settings
            </button>
          </div>
        </div>
      )}

      {/* SECTION EDITOR MODAL (Side-by-Side EN / BN) */}
      <ResponsiveModal
        isOpen={sectionModalOpen}
        onClose={() => setSectionModalOpen(false)}
        title={editingSection ? `Edit Section: ${editingSection.key}` : 'Add Custom Section'}
        maxWidth="xl"
      >
        <form onSubmit={handleSaveSection} className="space-y-4">
          {!editingSection && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Section Key (lowercase slug)</label>
                <input
                  required
                  value={secKey}
                  onChange={(e) => setSecKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Section Type</label>
                <input
                  disabled
                  value="custom"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-400 text-sm"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-indigo-300 mb-1">
                English Content (JSON — plain text only)
              </label>
              <textarea
                rows={14}
                value={secEnText}
                onChange={(e) => setSecEnText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-emerald-300 mb-1">
                Bangla Content (JSON — plain text only)
              </label>
              <textarea
                rows={14}
                value={secBnText}
                onChange={(e) => setSecBnText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSectionModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-medium min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              Save Draft
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* VIDEO EDITOR MODAL (with YouTube URL -> ID + Thumbnail check) */}
      <ResponsiveModal
        isOpen={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
        title={editingVideo ? 'Edit Video' : 'Add YouTube Video'}
        maxWidth="xl"
      >
        <form onSubmit={handleSaveVideo} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Video Kind</label>
              <select
                value={vidKind}
                onChange={(e) => setVidKind(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="overview">overview</option>
                <option value="tutorial">tutorial</option>
                <option value="other">other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Paste YouTube URL or 11-char ID</label>
              <input
                required
                placeholder="https://www.youtube.com/watch?v=..."
                value={vidYoutubeInput}
                onChange={(e) => {
                  setVidYoutubeInput(e.target.value);
                  setThumbStatus('idle');
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              />
            </div>
          </div>

          {vidYoutubeInput.trim() && (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-4">
              {extractedYoutubeId ? (
                <>
                  <img
                    src={`https://i.ytimg.com/vi/${extractedYoutubeId}/mqdefault.jpg`}
                    alt="YouTube thumbnail preview"
                    onLoad={() => setThumbStatus('ok')}
                    onError={() => setThumbStatus('error')}
                    className="w-32 h-18 object-cover rounded-lg border border-slate-700"
                  />
                  <div className="text-xs space-y-1">
                    <div className="text-slate-300">
                      Extracted ID: <span className="font-mono font-bold text-indigo-400">{extractedYoutubeId}</span>
                    </div>
                    <div className={thumbStatus === 'ok' ? 'text-emerald-400' : thumbStatus === 'error' ? 'text-amber-400' : 'text-slate-400'}>
                      {thumbStatus === 'ok'
                        ? 'Thumbnail check passed'
                        : thumbStatus === 'error'
                          ? 'Thumbnail not found (private/unlisted or placeholder ID)'
                          : 'Checking thumbnail...'}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-xs text-rose-400">
                  Invalid YouTube URL or 11-character ID.
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-indigo-300 mb-1">Title (English)</label>
                <input
                  required
                  value={vidTitleEn}
                  onChange={(e) => setVidTitleEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-indigo-300 mb-1">Description (English)</label>
                <textarea
                  required
                  rows={3}
                  value={vidDescEn}
                  onChange={(e) => setVidDescEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-emerald-300 mb-1">Title (Bangla)</label>
                <input
                  required
                  value={vidTitleBn}
                  onChange={(e) => setVidTitleBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-300 mb-1">Description (Bangla)</label>
                <textarea
                  required
                  rows={3}
                  value={vidDescBn}
                  onChange={(e) => setVidDescBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVideoModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-medium min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !extractedYoutubeId}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px] disabled:opacity-50"
            >
              Save Draft
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* UPDATE EDITOR MODAL (Side-by-Side EN / BN) */}
      <ResponsiveModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        title={editingUpdate ? 'Edit News / Update' : 'New News / Update'}
        maxWidth="xl"
      >
        <form onSubmit={handleSaveUpdate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Date (YYYY-MM-DD)</label>
              <input
                type="date"
                required
                value={updDate}
                onChange={(e) => setUpdDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Tag</label>
              <select
                value={updTag}
                onChange={(e) => setUpdTag(e.target.value as 'NEWS' | 'UPDATE')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="NEWS">NEWS</option>
                <option value="UPDATE">UPDATE</option>
              </select>
            </div>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={updPinned}
                onChange={(e) => setUpdPinned(e.target.checked)}
                className="rounded border-slate-600"
              />
              <span>Pin to top</span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-indigo-300 mb-1">Title (English)</label>
                <input
                  required
                  value={updTitleEn}
                  onChange={(e) => setUpdTitleEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-indigo-300 mb-1">Body (English)</label>
                <textarea
                  required
                  rows={4}
                  value={updBodyEn}
                  onChange={(e) => setUpdBodyEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-emerald-300 mb-1">Title (Bangla)</label>
                <input
                  required
                  value={updTitleBn}
                  onChange={(e) => setUpdTitleBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-300 mb-1">Body (Bangla)</label>
                <textarea
                  required
                  rows={4}
                  value={updBodyBn}
                  onChange={(e) => setUpdBodyBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUpdateModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-medium min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold min-h-[44px]"
            >
              Save
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* DRAFT PREVIEW MODAL */}
      <ResponsiveModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Draft Preview (Includes Unpublished & Hidden Items)"
        maxWidth="xl"
      >
        {previewData && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    previewLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('bn')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    previewLang === 'bn' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <span className="text-xs text-slate-400">
                {previewData.sections.length} sections · {previewData.videos.length} videos ·{' '}
                {previewData.updates.length} updates
              </span>
            </div>

            <div className="space-y-3">
              {previewData.sections.map((sec) => {
                const copy = previewLang === 'en' ? sec.contentEn : sec.contentBn;
                return (
                  <div key={sec.key} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-indigo-400 uppercase">
                        {sec.key} ({sec.type})
                      </span>
                      <span className="text-slate-400">
                        {sec.status} · {sec.visible ? 'visible' : 'hidden'}
                      </span>
                    </div>
                    <div className="text-slate-200 font-semibold">
                      {(copy?.headline || copy?.title || '') as string}
                    </div>
                    <pre className="text-xs text-slate-400 whitespace-pre-wrap overflow-x-auto">
                      {JSON.stringify(copy, null, 2)}
                    </pre>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-indigo-400 uppercase flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5" />
                Live Pricing Payload (From Plans Table)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {previewData.pricing.plans.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="font-bold text-slate-100">{p.name}</div>
                    <div className="text-lg font-extrabold text-indigo-400">
                      ৳{p.foundingPriceBdt ?? p.regularPriceBdt} / mo
                    </div>
                    <div className="text-xs text-slate-400">
                      {p.includedUsers} users · {p.includedDevices} devices (Reg ৳{p.regularPriceBdt})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </ResponsiveModal>
    </div>
  );
};
