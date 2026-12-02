// Cloudflare Worker Entry Point (bekam-arraihan.riadyfornation.workers.dev)
// Handles /api/* edge endpoints and delegates static PWA assets to env.ASSETS.

import servicesData from './backend/src/data/services.json' with { type: 'json' };
import regionsData from './backend/src/data/regions.json' with { type: 'json' };
import therapistsData from './backend/src/data/therapists.json' with { type: 'json' };

const DEFAULT_STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.stunprotocol.org:3478' }
];

let edgeBookings = [];

function jsonResponse(data, status = 200, cacheControl = 'no-store') {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Cache-Control': cacheControl
    }
  });
}

async function handleVoipIceServers(env) {
  const iceServers = [...DEFAULT_STUN_SERVERS];
  let provider = 'stun';

  // Option 1: Cloudflare Realtime TURN (ephemeral TURN credentials via Worker Secret)
  if (env?.CLOUDFLARE_TURN_TOKEN_ID && env?.CLOUDFLARE_TURN_API_TOKEN) {
    try {
      const cfResp = await fetch(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${env.CLOUDFLARE_TURN_TOKEN_ID}/credentials/generate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.CLOUDFLARE_TURN_API_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ ttl: 14400 })
        }
      );
      if (cfResp.ok) {
        const cfData = await cfResp.json();
        if (cfData?.iceServers) {
          const cfServers = Array.isArray(cfData.iceServers) ? cfData.iceServers : [cfData.iceServers];
          iceServers.push(...cfServers);
          provider = 'cloudflare-turn';
        }
      }
    } catch (_) {}
  }

  // Option 2: Metered TURN dynamic REST API (via Worker Secret METERED_DOMAIN + METERED_API_KEY)
  if (provider === 'stun' && env?.METERED_DOMAIN && env?.METERED_API_KEY) {
    try {
      const mResp = await fetch(
        `https://${env.METERED_DOMAIN}/api/v1/turn/credentials?apiKey=${encodeURIComponent(env.METERED_API_KEY)}`
      );
      if (mResp.ok) {
        const mServers = await mResp.json();
        if (Array.isArray(mServers) && mServers.length > 0) {
          iceServers.push(...mServers);
          provider = 'metered-turn';
        }
      }
    } catch (_) {}
  }

  // Option 3: Static Enterprise TURN credentials via Worker Secrets
  if (provider === 'stun' && env?.TURN_URLS && env?.TURN_USERNAME && env?.TURN_CREDENTIAL) {
    iceServers.push({
      urls: env.TURN_URLS.split(',').map(u => u.trim()).filter(Boolean),
      username: env.TURN_USERNAME,
      credential: env.TURN_CREDENTIAL
    });
    provider = 'custom-turn';
  }

  return jsonResponse({ success: true, provider, iceServers });
}

async function handleServices(env) {
  const supabaseUrl = env?.SUPABASE_URL;
  const supabaseKey = env?.SUPABASE_SERVICE_ROLE_KEY || env?.SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const resp = await fetch(
        `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/services?is_active=eq.true&select=*`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      if (resp.ok) {
        const dbServices = await resp.json();
        if (Array.isArray(dbServices) && dbServices.length > 0) {
          return jsonResponse({ success: true, source: 'supabase', count: dbServices.length, data: dbServices }, 200, 'public, max-age=120');
        }
      }
    } catch (_) {}
  }

  return jsonResponse({ success: true, count: servicesData.length, data: servicesData }, 200, 'public, max-age=300');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    if (request.method === 'OPTIONS' && pathname.startsWith('/api/')) {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        }
      });
    }

    if (pathname === '/api/health') {
      return jsonResponse({
        status: 'UP',
        appName: 'Bekam Arraihan to Door',
        version: '1.0.0-worker',
        platform: 'Cloudflare Workers + Static Assets',
        timestamp: new Date().toISOString()
      });
    }

    if (pathname === '/api/voip/ice-servers') {
      return handleVoipIceServers(env);
    }

    if (pathname === '/api/services') {
      return handleServices(env);
    }

    if (pathname === '/api/regions') {
      return jsonResponse({ success: true, count: regionsData.length, data: regionsData }, 200, 'public, max-age=300');
    }

    if (pathname === '/api/therapists') {
      const status = searchParams.get('status');
      const city = searchParams.get('city');
      let list = [...therapistsData];
      if (status === 'online') list = list.filter(t => t.isOnline);
      if (city) list = list.filter(t => t.city.toLowerCase().includes(city.toLowerCase()));
      return jsonResponse({ success: true, count: list.length, data: list });
    }

    if (pathname.startsWith('/api/therapists/')) {
      const parts = pathname.split('/').filter(Boolean);
      const id = parts[2];
      const action = parts[3];
      const therapist = therapistsData.find(t => t.id === id);
      if (!therapist) return jsonResponse({ success: false, message: 'Mitra terapis tidak ditemukan' }, 404);
      if (action === 'toggle-online' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const nextOnline = typeof body.isOnline === 'boolean' ? body.isOnline : !therapist.isOnline;
        return jsonResponse({ success: true, isOnline: nextOnline, message: `Status terapis diubah menjadi ${nextOnline ? 'ONLINE' : 'OFFLINE'}` });
      }
      return jsonResponse({ success: true, data: therapist });
    }

    if (pathname === '/api/bookings') {
      if (request.method === 'GET') {
        const therapistId = searchParams.get('therapistId');
        const status = searchParams.get('status');
        let list = [...edgeBookings];
        if (therapistId) list = list.filter(b => b.assignedTherapistId === therapistId || !b.assignedTherapistId);
        if (status) list = list.filter(b => b.status === status);
        return jsonResponse({ success: true, count: list.length, data: list });
      }
      if (request.method === 'POST') {
        const data = await request.json().catch(() => ({}));
        if (!data.id) data.id = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
        data.updatedAt = new Date().toISOString();
        const idx = edgeBookings.findIndex(b => b.id === data.id);
        if (idx >= 0) edgeBookings[idx] = { ...edgeBookings[idx], ...data };
        else edgeBookings.unshift(data);
        if (edgeBookings.length > 20) edgeBookings = edgeBookings.slice(0, 20);
        return jsonResponse({ success: true, data: edgeBookings[idx >= 0 ? idx : 0] });
      }
    }

    if (pathname.startsWith('/api/wallet/') && request.method === 'POST') {
      const parts = pathname.split('/').filter(Boolean);
      const action = parts[3];
      const body = await request.json().catch(() => ({}));
      const amount = parseInt(body.amount, 10) || 100000;
      if (action === 'withdraw') {
        return jsonResponse({
          success: true,
          message: `Pencairan dana sebesar Rp ${amount.toLocaleString('id-ID')} berhasil diproses seketika.`,
          disbursementId: 'DISB-' + Math.floor(100000 + Math.random() * 900000),
          amount,
          fee: 0,
          channel: 'BI_FAST',
          status: 'SUCCESS',
          timestamp: new Date().toISOString()
        });
      }
      if (action === 'topup-cash') {
        return jsonResponse({
          success: true,
          message: `Top up dompet tunai sebesar Rp ${amount.toLocaleString('id-ID')} berhasil.`,
          amount,
          status: 'SUCCESS',
          timestamp: new Date().toISOString()
        });
      }
    }

    // Serve static files from ./public
    if (env?.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  }
};
