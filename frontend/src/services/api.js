import axios from 'axios';
import { mockApi } from './mockApi';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const client = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 4000,
});

const isStaticHost = () =>
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('github.io') || Boolean(import.meta.env.VITE_STATIC_DEMO));

async function withFallback(liveCall, fallbackCall) {
  if (isStaticHost()) {
    return fallbackCall();
  }
  try {
    return await liveCall();
  } catch {
    return fallbackCall();
  }
}

export const api = {
  // Campaigns
  getCampaigns: () =>
    withFallback(
      async () => (await client.get('/api/campaigns')).data,
      () => mockApi.getCampaigns()
    ),
  getCampaign: (id) =>
    withFallback(
      async () => (await client.get(`/api/campaigns/${id}`)).data,
      () => mockApi.getCampaign(id)
    ),
  createCampaign: (payload) =>
    withFallback(
      async () => (await client.post('/api/campaigns', payload)).data,
      () => mockApi.createCampaign(payload)
    ),
  discoverCreators: (campaignId, payload) =>
    withFallback(
      async () => (await client.post(`/api/campaigns/${campaignId}/discover`, payload)).data,
      () => mockApi.discoverCreators(campaignId, payload)
    ),
  qualifyCampaign: (campaignId, payload = {}) =>
    withFallback(
      async () => (await client.post(`/api/campaigns/${campaignId}/qualify`, payload)).data,
      () => mockApi.qualifyCampaign(campaignId)
    ),
  exportCsvUrl: (campaignId) => `${API_BASE}/api/campaigns/${campaignId}/export.csv`,
  downloadExportCsv: (campaignId) =>
    withFallback(
      async () => {
        const res = await client.get(`/api/campaigns/${campaignId}/export.csv`, {
          responseType: 'blob',
        });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `campaign_${campaignId}_export.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      },
      () => mockApi.downloadExportCsv(campaignId)
    ),

  // Influencers
  getCampaignInfluencers: (campaignId, params = {}) =>
    withFallback(
      async () => (await client.get(`/api/campaigns/${campaignId}/influencers`, { params })).data,
      () => mockApi.getCampaignInfluencers(campaignId, params)
    ),
  getInfluencer: (id) =>
    withFallback(
      async () => (await client.get(`/api/influencers/${id}`)).data,
      () => mockApi.getInfluencer(id)
    ),
  enrichInfluencer: (id) =>
    withFallback(
      async () => (await client.post(`/api/influencers/${id}/enrich`)).data,
      () => mockApi.enrichInfluencer(id)
    ),

  // Outreach Studio & Messages
  generateOutreach: (ciId, payload = {}) =>
    withFallback(
      async () => (await client.post(`/api/campaign-influencers/${ciId}/generate`, payload)).data,
      () => mockApi.generateOutreach(ciId, payload)
    ),
  getOutreachMessage: (msgId) =>
    withFallback(
      async () => (await client.get(`/api/outreach/messages/${msgId}`)).data,
      () => mockApi.getOutreachMessage(msgId)
    ),
  updateOutreachMessage: (msgId, payload) =>
    withFallback(
      async () => (await client.put(`/api/outreach/messages/${msgId}`, payload)).data,
      () => mockApi.updateOutreachMessage(msgId, payload)
    ),
  simulateOutreach: (msgId, channel = 'email') =>
    withFallback(
      async () =>
        (
          await client.post(`/api/outreach/${msgId}/simulate`, null, {
            params: { channel },
          })
        ).data,
      () => mockApi.simulateOutreach(msgId, channel)
    ),
  updateOutreachStatus: (eventId, payload) =>
    withFallback(
      async () => (await client.patch(`/api/outreach/${eventId}/status`, payload)).data,
      () => mockApi.updateOutreachStatus(eventId, payload)
    ),
  getOutreachTracker: (params = {}) =>
    withFallback(
      async () => (await client.get('/api/outreach/tracker', { params })).data,
      () => mockApi.getOutreachTracker(params)
    ),

  // Analytics
  getDashboardAnalytics: () =>
    withFallback(
      async () => (await client.get('/api/analytics/dashboard')).data,
      () => mockApi.getDashboardAnalytics()
    ),

  // Health
  getHealth: () =>
    withFallback(
      async () => (await client.get('/health')).data,
      () => mockApi.getHealth()
    ),
};

export default api;
