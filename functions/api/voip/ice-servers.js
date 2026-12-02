// Cloudflare Pages Function: /api/voip/ice-servers
// Provides STUN + TURN relay configuration securely from server environment secrets.

const DEFAULT_STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' }
];

// Public OpenRelay fallback so cross-cellular / symmetric NAT works out-of-the-box
const FALLBACK_TURN_SERVERS = [
  {
    urls: [
      'turn:openrelay.metered.ca:80',
      'turn:openrelay.metered.ca:80?transport=tcp',
      'turn:openrelay.metered.ca:443',
      'turns:openrelay.metered.ca:443?transport=tcp'
    ],
    username: 'openrelayproject',
    credential: 'openrelayproject'
  }
];

export async function onRequestGet({ env }) {
  const iceServers = [...DEFAULT_STUN_SERVERS];
  let provider = 'stun+openrelay';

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

  // Option 2: Custom Enterprise TURN configured in Cloudflare Secrets
  if (provider === 'stun+openrelay' && env?.TURN_URLS && env?.TURN_USERNAME && env?.TURN_CREDENTIAL) {
    iceServers.push({
      urls: env.TURN_URLS.split(',').map(u => u.trim()).filter(Boolean),
      username: env.TURN_USERNAME,
      credential: env.TURN_CREDENTIAL
    });
    provider = 'custom-turn';
  }

  // Option 3: Fallback OpenRelay TURN
  if (provider === 'stun+openrelay') {
    iceServers.push(...FALLBACK_TURN_SERVERS);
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
