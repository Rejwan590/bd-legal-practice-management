import {
  PlatformAdmin,
  Firm,
  Plan,
  FirmDetailResponse,
  CreateFirmPayload,
  CreateFirmResponse,
  LicenseEvent,
  Payment,
  AdminAuditEntry,
  Device,
  FirmDevicesResponse,
  SiteStateResponse,
  SitePreviewResponse,
  SiteSection,
  SiteVideo,
  SiteUpdate,
} from '../types/adminTypes';

function getAdminApiBase(): string {
  if (typeof import.meta !== 'undefined') {
    let url = (import.meta.env?.VITE_API_URL as string) || '';
    if (!url && import.meta.env?.VITE_API_BASE_URL) {
      url = (import.meta.env.VITE_API_BASE_URL as string).replace(/\/api\/v1\/?$/, '');
    }
    if (url && (url.includes('uaenorth-01.azurewebsites.net') || url.includes('dkdfhydpd2escqdk'))) {
      url = 'https://legalmanagement-in.azurewebsites.net';
    }
    if (url) {
      return url.replace(/\/+$/, '');
    }
  }
  return 'https://legalmanagement-in.azurewebsites.net';
}

const API_BASE = getAdminApiBase();
const ADMIN_TOKEN_KEY = 'bd_legal_admin_token';
let inMemoryAdminToken: string | null = null;

export function getAdminToken(): string | null {
  if (inMemoryAdminToken) return inMemoryAdminToken;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // ignore
  }
  return null;
}

export function setAdminToken(token: string | null): void {
  inMemoryAdminToken = token;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (token) {
        sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      } else {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      }
    }
  } catch {
    // ignore
  }
}

async function adminFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const headers = new Headers(options.headers || {});

  const token = getAdminToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // Cross-origin cookie if enabled + Bearer header fallback
  });

  const contentType = res.headers.get('content-type') || '';
  let data: any = null;
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => null);
  } else {
    data = await res.text().catch(() => null);
  }

  if (!res.ok) {
    const errorMsg = data?.message || data?.error || `Request failed with status ${res.status}`;
    const err = new Error(errorMsg);
    (err as any).status = res.status;
    (err as any).data = data;
    throw err;
  }

  return data as T;
}

export const adminApi = {
  // Auth
  async login(email: string, password: string): Promise<{ success: boolean; admin: PlatformAdmin; token?: string }> {
    const res = await adminFetch<{ success: boolean; admin: PlatformAdmin; token?: string }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) {
      setAdminToken(res.token);
    }
    return res;
  },

  async logout(): Promise<void> {
    try {
      await adminFetch('/api/admin/auth/logout', { method: 'POST' });
    } finally {
      setAdminToken(null);
    }
  },

  async getMe(): Promise<{ admin: PlatformAdmin }> {
    return adminFetch<{ admin: PlatformAdmin }>('/api/admin/auth/me');
  },

  // Firms
  async listFirms(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  } = {}): Promise<{ firms: Firm[]; total: number; page: number; limit: number; totalPages: number }> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.search) q.set('search', params.search);
    if (params.status && params.status !== 'all') q.set('status', params.status);

    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return adminFetch<{ firms: Firm[]; total: number; page: number; limit: number; totalPages: number }>(
      `/api/admin/firms${queryStr}`
    );
  },

  async getFirm(id: string): Promise<FirmDetailResponse> {
    return adminFetch<FirmDetailResponse>(`/api/admin/firms/${id}`);
  },

  async createFirm(payload: CreateFirmPayload): Promise<CreateFirmResponse> {
    return adminFetch<CreateFirmResponse>('/api/admin/firms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateFirm(id: string, updates: Partial<Firm>): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  async suspendFirm(id: string): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}/suspend`, {
      method: 'POST',
    });
  },

  async disableFirm(id: string): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}/disable`, {
      method: 'POST',
    });
  },

  async reactivateFirm(id: string): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}/reactivate`, {
      method: 'POST',
    });
  },

  async deleteFirm(id: string, confirmFirmName: string): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ confirmFirmName }),
    });
  },

  async listFirmUsers(firmId: string): Promise<{ users: any[] }> {
    return adminFetch<{ users: any[] }>(`/api/admin/firms/${firmId}/users`);
  },

  async resetUserPassword(
    firmId: string,
    userId: string
  ): Promise<{ message: string; temporaryPassword: string; user: any }> {
    return adminFetch<{ message: string; temporaryPassword: string; user: any }>(
      `/api/admin/firms/${firmId}/users/${userId}/reset-password`,
      {
        method: 'POST',
      }
    );
  },

  // Plans
  async listPlans(): Promise<{ plans: Plan[] }> {
    return adminFetch<{ plans: Plan[] }>('/api/admin/plans');
  },

  async createPlan(payload: {
    id?: string;
    name: string;
    priceBdt: number;
    includedUsers: number;
    includedDevices: number;
    extraUserPriceBdt: number;
    extraDevicePriceBdt: number;
    durationMonths?: number;
    features?: string[];
  }): Promise<{ message: string; plan: Plan }> {
    return adminFetch<{ message: string; plan: Plan }>('/api/admin/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updatePlan(
    id: string,
    payload: {
      includedUsers?: number;
      includedDevices?: number;
      extraUserPriceBdt?: number;
      extraDevicePriceBdt?: number;
      name?: string;
      priceBdt?: number;
      durationMonths?: number;
      status?: 'active' | 'archived';
      features?: string[];
    }
  ): Promise<{ message: string; plan: Plan }> {
    return adminFetch<{ message: string; plan: Plan }>(`/api/admin/plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // License & Payments
  async updateLicense(
    id: string,
    payload: {
      planId?: string;
      billingCycle?: 'monthly' | 'annual';
      customBasePriceBdt?: number | null;
      customAnnualPriceBdt?: number | null;
      customExtraUserPriceBdt?: number | null;
      customExtraDevicePriceBdt?: number | null;
      priceLockedUntil?: string | null;
      pricingNote?: string | null;
      maxUsers?: number;
      maxDevices?: number;
      startDate?: string;
      expiryDate?: string;
      trialPriceBdt?: number;
    }
  ): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}/license`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async renewLicense(id: string, months = 12): Promise<{ message: string; firm: Firm; licenseExpiresAt: string }> {
    return adminFetch<{ message: string; firm: Firm; licenseExpiresAt: string }>(`/api/admin/firms/${id}/renew`, {
      method: 'POST',
      body: JSON.stringify({ months }),
    });
  },

  async extendTrial(id: string, days: number): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}/extend-trial`, {
      method: 'POST',
      body: JSON.stringify({ days }),
    });
  },

  async convertToPaid(
    id: string,
    payload: { planId: string; billingCycle: 'monthly' | 'annual'; expiryDate?: string }
  ): Promise<{ message: string; firm: Firm }> {
    return adminFetch<{ message: string; firm: Firm }>(`/api/admin/firms/${id}/convert-to-paid`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async recordPayment(
    id: string,
    payload: { amount: number; method: 'bKash' | 'Nagad' | 'bank'; txnId: string; note?: string }
  ): Promise<{ message: string; payment: Payment }> {
    return adminFetch<{ message: string; payment: Payment }>(`/api/admin/firms/${id}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async listLicenseEvents(firmId: string): Promise<LicenseEvent[]> {
    return adminFetch<LicenseEvent[]>(`/api/admin/firms/${firmId}/license-events`);
  },

  async listPayments(firmId: string): Promise<Payment[]> {
    return adminFetch<Payment[]>(`/api/admin/firms/${firmId}/payments`);
  },

  async listAdminAudits(limit = 50, offset = 0): Promise<{ logs: AdminAuditEntry[]; limit: number; offset: number }> {
    return adminFetch<{ logs: AdminAuditEntry[]; limit: number; offset: number }>(
      `/api/admin/audit?limit=${limit}&offset=${offset}`
    );
  },

  // Device Management (Step D: Web-app level browser install authorization)
  async getFirmDevices(firmId: string): Promise<FirmDevicesResponse> {
    return adminFetch<FirmDevicesResponse>(`/api/admin/firms/${firmId}/devices`);
  },

  async approveDevice(deviceId: string): Promise<{ message: string; device: Device }> {
    return adminFetch<{ message: string; device: Device }>(`/api/admin/devices/${deviceId}/approve`, {
      method: 'POST',
    });
  },

  async rejectDevice(deviceId: string): Promise<{ message: string; device: Device }> {
    return adminFetch<{ message: string; device: Device }>(`/api/admin/devices/${deviceId}/reject`, {
      method: 'POST',
    });
  },

  async revokeDevice(deviceId: string): Promise<{ message: string; device: Device }> {
    return adminFetch<{ message: string; device: Device }>(`/api/admin/devices/${deviceId}/revoke`, {
      method: 'POST',
    });
  },

  // Landing Site CMS (Website Screen)
  async getSiteState(): Promise<SiteStateResponse> {
    return adminFetch<SiteStateResponse>('/api/admin/site');
  },

  async previewSite(): Promise<SitePreviewResponse> {
    return adminFetch<SitePreviewResponse>('/api/admin/site/preview');
  },

  async publishSite(): Promise<{ message: string; lastPublishedAt: string }> {
    return adminFetch<{ message: string; lastPublishedAt: string }>('/api/admin/site/publish', {
      method: 'POST',
    });
  },

  async createSiteSection(payload: {
    key: string;
    type: string;
    sortOrder?: number;
    visible?: boolean;
    contentEnJson: Record<string, unknown>;
    contentBnJson: Record<string, unknown>;
    status?: 'draft' | 'published';
  }): Promise<{ section: SiteSection }> {
    return adminFetch<{ section: SiteSection }>('/api/admin/site/sections', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSiteSection(
    id: string,
    payload: Partial<{
      key: string;
      type: string;
      sortOrder: number;
      visible: boolean;
      contentEnJson: Record<string, unknown>;
      contentBnJson: Record<string, unknown>;
      status: 'draft' | 'published';
    }>
  ): Promise<{ section: SiteSection }> {
    return adminFetch<{ section: SiteSection }>(`/api/admin/site/sections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async reorderSiteSections(orderedIds: string[]): Promise<{ orderedIds: string[] }> {
    return adminFetch<{ orderedIds: string[] }>('/api/admin/site/sections/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    });
  },

  async toggleSiteSectionVisibility(id: string, visible: boolean): Promise<{ section: SiteSection }> {
    return adminFetch<{ section: SiteSection }>(`/api/admin/site/sections/${id}/${visible ? 'show' : 'hide'}`, {
      method: 'POST',
    });
  },

  async deleteSiteSection(id: string): Promise<{ section: SiteSection }> {
    return adminFetch<{ section: SiteSection }>(`/api/admin/site/sections/${id}`, {
      method: 'DELETE',
    });
  },

  async createSiteVideo(payload: {
    kind: 'overview' | 'tutorial' | 'other';
    titleEn: string;
    titleBn: string;
    descriptionEn: string;
    descriptionBn: string;
    youtubeId: string;
    sortOrder?: number;
    visible?: boolean;
    status?: 'draft' | 'published';
  }): Promise<{ video: SiteVideo }> {
    return adminFetch<{ video: SiteVideo }>('/api/admin/site/videos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSiteVideo(
    id: string,
    payload: Partial<{
      kind: 'overview' | 'tutorial' | 'other';
      titleEn: string;
      titleBn: string;
      descriptionEn: string;
      descriptionBn: string;
      youtubeId: string;
      sortOrder: number;
      visible: boolean;
      status: 'draft' | 'published';
    }>
  ): Promise<{ video: SiteVideo }> {
    return adminFetch<{ video: SiteVideo }>(`/api/admin/site/videos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async reorderSiteVideos(orderedIds: string[]): Promise<{ orderedIds: string[] }> {
    return adminFetch<{ orderedIds: string[] }>('/api/admin/site/videos/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    });
  },

  async toggleSiteVideoVisibility(id: string, visible: boolean): Promise<{ video: SiteVideo }> {
    return adminFetch<{ video: SiteVideo }>(`/api/admin/site/videos/${id}/${visible ? 'show' : 'hide'}`, {
      method: 'POST',
    });
  },

  async deleteSiteVideo(id: string): Promise<{ video: SiteVideo }> {
    return adminFetch<{ video: SiteVideo }>(`/api/admin/site/videos/${id}`, {
      method: 'DELETE',
    });
  },

  async createSiteUpdate(payload: {
    date: string;
    tag: 'NEWS' | 'UPDATE';
    titleEn: string;
    titleBn: string;
    bodyEn: string;
    bodyBn: string;
    pinned?: boolean;
    status?: 'draft' | 'published' | 'archived';
  }): Promise<{ update: SiteUpdate }> {
    return adminFetch<{ update: SiteUpdate }>('/api/admin/site/updates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSiteUpdate(
    id: string,
    payload: Partial<{
      date: string;
      tag: 'NEWS' | 'UPDATE';
      titleEn: string;
      titleBn: string;
      bodyEn: string;
      bodyBn: string;
      pinned: boolean;
      status: 'draft' | 'published' | 'archived';
    }>
  ): Promise<{ update: SiteUpdate }> {
    return adminFetch<{ update: SiteUpdate }>(`/api/admin/site/updates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async archiveSiteUpdate(id: string): Promise<{ update: SiteUpdate }> {
    return adminFetch<{ update: SiteUpdate }>(`/api/admin/site/updates/${id}/archive`, {
      method: 'POST',
    });
  },

  async updateSiteSettings(key: 'contact' | 'seo' | 'pricing_display', value: Record<string, unknown>): Promise<unknown> {
    return adminFetch(`/api/admin/site/settings/${key}`, {
      method: 'PUT',
      body: JSON.stringify(value),
    });
  },
};

