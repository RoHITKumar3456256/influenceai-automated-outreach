import { DEMO_CREATORS, DEMO_OUTREACH_EXPORTS } from '../data/demoData';

const STORAGE_KEY = 'influenceai_demo_state_v1';

function countWords(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function evaluateQualification(followers, engagementRate, minFollowers, maxFollowers, minEngagement) {
  const reasons = [];
  if (followers == null) {
    reasons.push('Follower count is unknown or unlisted (requires manual review).');
    return { status: 'Review', reasons };
  }
  if (followers < minFollowers) {
    reasons.push(`Follower count (${followers.toLocaleString()}) is below campaign minimum (${minFollowers.toLocaleString()}).`);
    return { status: 'Fail', reasons };
  }
  if (followers > maxFollowers) {
    reasons.push(`Follower count (${followers.toLocaleString()}) exceeds campaign maximum (${maxFollowers.toLocaleString()}).`);
    return { status: 'Fail', reasons };
  }
  reasons.push(`Follower count (${followers.toLocaleString()}) is within target range (${minFollowers.toLocaleString()} - ${maxFollowers.toLocaleString()}).`);

  if (engagementRate == null) {
    reasons.push('Engagement rate cannot be computed reliably (insufficient video/interaction metrics).');
    return { status: 'Review', reasons };
  }
  if (engagementRate >= minEngagement) {
    reasons.push(`Engagement rate (${engagementRate.toFixed(2)}%) meets/exceeds campaign threshold (${minEngagement.toFixed(2)}%).`);
    return { status: 'Pass', reasons };
  }
  reasons.push(`Engagement rate (${engagementRate.toFixed(2)}%) is below campaign threshold (${minEngagement.toFixed(2)}%).`);
  return { status: 'Fail', reasons };
}

function generateDraft(creator, brandName = 'InfluenceAI', brandProduct = 'creator partnership collaboration') {
  const creatorName = creator?.name || 'Creator';
  const niche = creator?.niche || 'General';
  const bio = creator?.bio || '';
  const firstName = creatorName.split(' ')[0] || 'Creator';

  const subject = `Collaboration inquiry for ${firstName} x ${brandName}`;
  const emailBody =
    `Hi ${firstName},\n\n` +
    `I have been following your channel's work in ${niche} and appreciate your practical tutorials. ` +
    `We are launching an initiative at ${brandName} focused on ${brandProduct}. ` +
    `We admire how clearly you explain concepts to your community and believe your perspective would align nicely with this project.\n\n` +
    `Would you be open to exploring a dedicated sponsorship or video integration this quarter? ` +
    `If so, please share your current media kit and collaboration rates.\n\n` +
    `Best regards,\nThe ${brandName} Team`;

  const dmBody =
    `Hi ${firstName}, love your ${niche} content! We'd love to discuss a partnership with ${brandName}. ` +
    `Could we send details to your business email?`;

  const facts = [
    `Channel: ${creatorName}`,
    `Niche: ${niche}`,
    'Outreach generated via deterministic verified profile template',
  ];
  if (bio) facts.push(`Profile Bio Reference: ${bio.slice(0, 80)}...`);

  return {
    email_subject: subject,
    email_body: emailBody,
    dm_body: dmBody,
    email_word_count: countWords(emailBody),
    dm_word_count: countWords(dmBody),
    generation_model: 'rule-based-deterministic',
    personalization_facts: facts,
  };
}

function buildInitialState() {
  const fitnessCampId = 'camp_fitness_2026';
  const techCampId = 'c701aa3a-6c1a-428f-b850-77fe99515b79';

  const campaigns = [
    {
      id: fitnessCampId,
      name: 'Fitness & Wellness Micro-Creators 2026',
      niche: 'Fitness & Wellness',
      platform: 'YouTube',
      min_followers: 5000,
      max_followers: 100000,
      min_engagement: 2.0,
      objective: 'Promote high-protein hydration fuel bottle with dedicated 60-second tutorial integrations.',
      created_at: '2026-11-10T05:20:00Z',
    },
    {
      id: techCampId,
      name: 'Developer Tools & SaaS Creators',
      niche: 'Tech & Coding',
      platform: 'YouTube',
      min_followers: 10000,
      max_followers: 500000,
      min_engagement: 3.0,
      objective: 'Introduce new AI pairing assistant for full-stack React and Python developers.',
      created_at: '2026-11-10T05:22:00Z',
    },
  ];

  const influencers = DEMO_CREATORS.map((c, idx) => ({
    id: `inf_${idx + 1}`,
    ...c,
    retrieved_at: '2026-11-10T05:24:14Z',
  }));

  const exportByPlatformId = new Map(
    DEMO_OUTREACH_EXPORTS.map((e) => [e.creator_platform_id, e])
  );

  const campaignInfluencers = [];
  const messages = [];
  const events = [];

  influencers.forEach((inf, idx) => {
    const camp = (inf.niche || '').includes('Fitness') ? campaigns[0] : campaigns[1];
    const { status, reasons } = evaluateQualification(
      inf.followers,
      inf.engagement_rate,
      camp.min_followers,
      camp.max_followers,
      camp.min_engagement
    );
    const ciId = `ci_${idx + 1}`;
    campaignInfluencers.push({
      id: ciId,
      campaign_id: camp.id,
      influencer_id: inf.id,
      qualification_status: status,
      qualification_reasons: reasons,
      added_at: '2026-11-10T05:24:14Z',
    });

    const exp = exportByPlatformId.get(inf.platform_user_id);
    if (status === 'Pass' || exp) {
      const draft = exp
        ? {
            email_subject: exp.email_subject,
            email_body: exp.email_body,
            dm_body: exp.dm_body,
            email_word_count: exp.email_word_count,
            dm_word_count: exp.dm_word_count,
            generation_model: exp.generation_model || 'rule-based-deterministic',
            personalization_facts: exp.personalization_facts || [],
          }
        : generateDraft(inf, 'InfluenceAI', camp.objective);

      const msgId = exp?.message_id || `msg_${idx + 1}`;
      messages.push({
        id: msgId,
        campaign_influencer_id: ciId,
        ...draft,
        created_at: exp?.created_at || '2026-11-10T05:24:14Z',
      });

      if (status === 'Pass') {
        events.push({
          id: `evt_${idx + 1}`,
          outreach_message_id: msgId,
          channel: idx % 3 === 0 ? 'instagram_dm' : 'email',
          status: idx % 5 === 0 ? 'Replied' : 'Simulated Sent',
          simulated: true,
          event_time: '2026-11-10T05:25:00Z',
          error_message: null,
        });
      }
    }
  });

  return { campaigns, influencers, campaignInfluencers, messages, events };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const initial = buildInitialState();
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function enrichCampaign(c, state) {
  const items = state.campaignInfluencers.filter((ci) => ci.campaign_id === c.id);
  return {
    ...c,
    influencers_count: items.length,
    passed_count: items.filter((i) => i.qualification_status === 'Pass').length,
    review_count: items.filter((i) => i.qualification_status === 'Review').length,
    failed_count: items.filter((i) => i.qualification_status === 'Fail').length,
  };
}

export const mockApi = {
  getCampaigns: async () => {
    const state = loadState();
    return state.campaigns.map((c) => enrichCampaign(c, state));
  },

  getCampaign: async (id) => {
    const state = loadState();
    const c = state.campaigns.find((x) => x.id === id);
    if (!c) throw new Error('Campaign not found');
    return enrichCampaign(c, state);
  },

  createCampaign: async (payload) => {
    const state = loadState();
    const newCamp = {
      id: `camp_${Date.now().toString(36)}`,
      ...payload,
      created_at: new Date().toISOString(),
    };
    state.campaigns.unshift(newCamp);
    saveState(state);
    return enrichCampaign(newCamp, state);
  },

  discoverCreators: async (campaignId, payload) => {
    const state = loadState();
    const camp = state.campaigns.find((c) => c.id === campaignId);
    if (!camp) throw new Error('Campaign not found');

    const q = (payload?.query || camp.niche || '').toLowerCase();
    const maxResults = payload?.max_results || 15;

    let matches = state.influencers.filter(
      (inf) =>
        inf.name.toLowerCase().includes(q) ||
        (inf.niche || '').toLowerCase().includes(q) ||
        (inf.bio || '').toLowerCase().includes(q)
    );
    if (matches.length === 0) matches = state.influencers.slice(0, maxResults);
    matches = matches.slice(0, maxResults);

    let importedCount = 0;
    let duplicateCount = 0;

    matches.forEach((inf) => {
      const exists = state.campaignInfluencers.some(
        (ci) => ci.campaign_id === campaignId && ci.influencer_id === inf.id
      );
      if (exists) {
        duplicateCount++;
        return;
      }
      const { status, reasons } = evaluateQualification(
        inf.followers,
        inf.engagement_rate,
        camp.min_followers,
        camp.max_followers,
        camp.min_engagement
      );
      state.campaignInfluencers.unshift({
        id: `ci_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        campaign_id: campaignId,
        influencer_id: inf.id,
        qualification_status: status,
        qualification_reasons: reasons,
        added_at: new Date().toISOString(),
      });
      importedCount++;
    });

    saveState(state);
    return {
      message: `Processed ${matches.length} creators (${importedCount} added, ${duplicateCount} duplicates skipped).`,
      source: 'verified_fallback_dataset_demo',
      imported_count: importedCount,
      duplicate_count: duplicateCount,
      creators: matches,
    };
  },

  qualifyCampaign: async (campaignId) => {
    const state = loadState();
    const camp = state.campaigns.find((c) => c.id === campaignId);
    if (!camp) throw new Error('Campaign not found');

    let updated = 0;
    state.campaignInfluencers.forEach((ci) => {
      if (ci.campaign_id === campaignId) {
        const inf = state.influencers.find((i) => i.id === ci.influencer_id);
        if (inf) {
          const { status, reasons } = evaluateQualification(
            inf.followers,
            inf.engagement_rate,
            camp.min_followers,
            camp.max_followers,
            camp.min_engagement
          );
          ci.qualification_status = status;
          ci.qualification_reasons = reasons;
          updated++;
        }
      }
    });
    saveState(state);
    return { message: `Re-evaluated qualification rules for ${updated} creators in ${camp.name}.` };
  },

  downloadExportCsv: async (campaignId) => {
    const state = loadState();
    const camp = state.campaigns.find((c) => c.id === campaignId);
    const rows = state.campaignInfluencers
      .filter((ci) => ci.campaign_id === campaignId)
      .map((ci) => {
        const inf = state.influencers.find((i) => i.id === ci.influencer_id);
        const msg = state.messages.find((m) => m.campaign_influencer_id === ci.id);
        const evt = msg ? state.events.filter((e) => e.outreach_message_id === msg.id).slice(-1)[0] : null;
        return [
          camp?.name || '',
          inf?.name || '',
          inf?.platform || 'YouTube',
          inf?.profile_url || '',
          inf?.followers || 0,
          inf?.avg_views || 0,
          `${inf?.engagement_rate || 0}%`,
          ci.qualification_status,
          (ci.qualification_reasons || []).join('; '),
          inf?.contact_email || 'Not Found',
          msg?.email_subject || 'No Draft',
          evt?.status || (msg ? 'Draft' : 'Not Contacted'),
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',');
      });

    const header = 'Campaign Name,Creator Name,Platform,Profile URL,Followers,Avg Views,Engagement Rate,Qualification Status,Qualification Reasons,Contact Email,Outreach Subject,Outreach Status';
    const csv = [header, ...rows].join('\n');
    const url = window.URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `campaign_${campaignId}_export.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  getCampaignInfluencers: async (campaignId, params = {}) => {
    const state = loadState();
    let list = state.campaignInfluencers.filter((ci) => ci.campaign_id === campaignId);
    if (params.status && params.status.toLowerCase() !== 'all') {
      list = list.filter((ci) => ci.qualification_status === params.status);
    }

    return list
      .map((ci) => {
        const inf = state.influencers.find((i) => i.id === ci.influencer_id);
        if (!inf) return null;
        if (params.search) {
          const q = params.search.toLowerCase();
          if (!inf.name.toLowerCase().includes(q) && !(inf.niche || '').toLowerCase().includes(q)) {
            return null;
          }
        }
        const msg = state.messages.find((m) => m.campaign_influencer_id === ci.id);
        const latestEvt = msg ? state.events.filter((e) => e.outreach_message_id === msg.id).slice(-1)[0] : null;
        return {
          ...ci,
          influencer: inf,
          has_message: Boolean(msg),
          message_id: msg ? msg.id : null,
          outreach_status: latestEvt ? latestEvt.status : msg ? 'Draft' : 'Not Started',
        };
      })
      .filter(Boolean);
  },

  getInfluencer: async (id) => {
    const state = loadState();
    const inf = state.influencers.find((i) => i.id === id);
    if (!inf) throw new Error('Influencer not found');
    return inf;
  },

  enrichInfluencer: async (id) => {
    const state = loadState();
    const inf = state.influencers.find((i) => i.id === id);
    if (!inf) throw new Error('Influencer not found');
    const match = (inf.bio || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (match) {
      inf.contact_email = match[0];
      inf.email_status = 'Found';
    }
    inf.retrieved_at = new Date().toISOString();
    saveState(state);
    return {
      message: 'Enrichment completed using verified public channel metadata.',
      influencer: inf,
    };
  },

  generateOutreach: async (ciId, payload = {}) => {
    const state = loadState();
    const ci = state.campaignInfluencers.find((x) => x.id === ciId);
    if (!ci) throw new Error('Campaign influencer not found');
    const inf = state.influencers.find((i) => i.id === ci.influencer_id);
    const camp = state.campaigns.find((c) => c.id === ci.campaign_id);

    const draft = generateDraft(
      inf,
      payload.brand_name || 'InfluenceAI',
      payload.brand_product || camp?.objective || 'creator partnership collaboration'
    );

    let msg = state.messages.find((m) => m.campaign_influencer_id === ciId);
    if (msg) {
      Object.assign(msg, draft);
    } else {
      msg = {
        id: `msg_${Date.now().toString(36)}`,
        campaign_influencer_id: ciId,
        ...draft,
        created_at: new Date().toISOString(),
      };
      state.messages.push(msg);
    }
    saveState(state);

    const latestEvt = state.events.filter((e) => e.outreach_message_id === msg.id).slice(-1)[0];
    return { ...msg, latest_event: latestEvt || null };
  },

  getOutreachMessage: async (msgId) => {
    const state = loadState();
    const msg = state.messages.find((m) => m.id === msgId);
    if (!msg) throw new Error('Outreach message not found');
    const latestEvt = state.events.filter((e) => e.outreach_message_id === msg.id).slice(-1)[0];
    return {
      ...msg,
      email_word_count: countWords(msg.email_body),
      dm_word_count: countWords(msg.dm_body),
      latest_event: latestEvt || null,
    };
  },

  updateOutreachMessage: async (msgId, payload) => {
    const state = loadState();
    const msg = state.messages.find((m) => m.id === msgId);
    if (!msg) throw new Error('Outreach message not found');
    msg.email_subject = payload.email_subject;
    msg.email_body = payload.email_body;
    msg.dm_body = payload.dm_body;
    msg.email_word_count = countWords(payload.email_body);
    msg.dm_word_count = countWords(payload.dm_body);
    saveState(state);
    const latestEvt = state.events.filter((e) => e.outreach_message_id === msg.id).slice(-1)[0];
    return { ...msg, latest_event: latestEvt || null };
  },

  simulateOutreach: async (msgId, channel = 'email') => {
    const state = loadState();
    const evt = {
      id: `evt_${Date.now().toString(36)}`,
      outreach_message_id: msgId,
      channel,
      status: 'Simulated Sent',
      simulated: true,
      event_time: new Date().toISOString(),
      error_message: null,
    };
    state.events.push(evt);
    saveState(state);
    return { message: 'Simulated outreach event recorded.', event: evt };
  },

  updateOutreachStatus: async (eventId, payload) => {
    const state = loadState();
    const evt = state.events.find((e) => e.id === eventId);
    if (!evt) throw new Error('Outreach event not found');
    evt.status = payload.status;
    evt.event_time = new Date().toISOString();
    saveState(state);
    return evt;
  },

  getOutreachTracker: async (params = {}) => {
    const state = loadState();
    const items = [];
    state.messages.forEach((msg) => {
      const ci = state.campaignInfluencers.find((x) => x.id === msg.campaign_influencer_id);
      if (!ci) return;
      if (params.campaign_id && ci.campaign_id !== params.campaign_id) return;
      const camp = state.campaigns.find((c) => c.id === ci.campaign_id);
      const inf = state.influencers.find((i) => i.id === ci.influencer_id);
      const latestEvt = state.events.filter((e) => e.outreach_message_id === msg.id).slice(-1)[0];

      const status = latestEvt ? latestEvt.status : 'Draft';
      const channel = latestEvt ? latestEvt.channel : 'email';
      if (params.status && params.status !== 'all' && status !== params.status) return;
      if (params.channel && params.channel !== 'all' && channel !== params.channel) return;

      items.push({
        event_id: latestEvt ? latestEvt.id : null,
        message_id: msg.id,
        campaign_influencer_id: ci.id,
        campaign_id: camp?.id,
        campaign_name: camp?.name || '',
        creator_name: inf?.name || '',
        creator_profile_url: inf?.profile_url || '',
        creator_email: inf?.contact_email || null,
        email_status: inf?.email_status || 'Not Found',
        channel,
        status,
        simulated: latestEvt ? latestEvt.simulated : true,
        last_activity: latestEvt ? latestEvt.event_time : msg.created_at,
        email_subject: msg.email_subject,
        error_message: latestEvt ? latestEvt.error_message : null,
      });
    });
    return items.sort((a, b) => new Date(b.last_activity) - new Date(a.last_activity));
  },

  getDashboardAnalytics: async () => {
    const state = loadState();
    const pass = state.campaignInfluencers.filter((i) => i.qualification_status === 'Pass').length;
    const review = state.campaignInfluencers.filter((i) => i.qualification_status === 'Review').length;
    const fail = state.campaignInfluencers.filter((i) => i.qualification_status === 'Fail').length;

    const statusDist = {};
    state.events.forEach((e) => {
      statusDist[e.status] = (statusDist[e.status] || 0) + 1;
    });

    const recentActivity = state.events
      .slice(-8)
      .reverse()
      .map((evt) => {
        const msg = state.messages.find((m) => m.id === evt.outreach_message_id);
        const ci = msg ? state.campaignInfluencers.find((x) => x.id === msg.campaign_influencer_id) : null;
        const inf = ci ? state.influencers.find((i) => i.id === ci.influencer_id) : null;
        const camp = ci ? state.campaigns.find((c) => c.id === ci.campaign_id) : null;
        return {
          id: evt.id,
          creator_name: inf?.name || 'Creator',
          campaign_name: camp?.name || 'Campaign',
          channel: evt.channel,
          status: evt.status,
          simulated: evt.simulated,
          timestamp: evt.event_time,
        };
      });

    return {
      campaign_count: state.campaigns.length,
      discovered_creators_count: state.influencers.length,
      qualification: {
        pass,
        review,
        fail,
        total_campaign_influencers: pass + review + fail,
      },
      drafts_generated: state.messages.length,
      outreach_status_distribution: statusDist,
      recent_activity: recentActivity,
      api_health: {
        youtube_api: 'Demo / Fallback Mode (58 Verified Creators)',
        gemini_api: 'Deterministic Fallback Active',
        database: 'Static Browser Demo Store (localStorage)',
        outreach_mode: 'simulation',
      },
    };
  },

  getHealth: async () => ({ status: 'ok', mode: 'static-demo' }),
};
