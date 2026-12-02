// Cloudflare Pages Function: /api/voip/ice-servers
// Provides STUN + TURN relay configuration securely from server environment secrets.

const DEFAULT_STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.stunprotocol.org:3478' }
];

export async function onRequestGet({ env }) {
  const iceServers = [...DEFAULT_STUN_SERVERS];
  let provider = 'stun';

  // Option 1: Cloudflare Realtime Calls TURN (ephemeral credentials via server secret)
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

  // Option 2: Metered TURN dynamic REST API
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

  // Option 3: Custom Enterprise TURN configured in Cloudflare Secrets
  if (provider === 'stun' && env?.TURN_URLS && env?.TURN_USERNAME && env?.TURN_CREDENTIAL) {
    iceServers.push({
      urls: env.TURN_URLS.split(',').map(u => u.trim()).filter(Boolean),
      username: env.TURN_USERNAME,
      credential: env.TURN_CREDENTIAL
    });
    provider = 'custom-turn';
  }

  return new Response(JSON.stringify({
    success: true,
    provider,
    iceServers
  }), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
