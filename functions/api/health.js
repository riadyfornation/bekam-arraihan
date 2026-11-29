// Cloudflare Pages Function: /api/health
export async function onRequestGet() {
  return new Response(JSON.stringify({
    status: 'UP',
    appName: 'Bekam Arraihan to Door',
    version: '1.0.0-edge',
    platform: 'Cloudflare Pages & Edge Functions',
    timestamp: new Date().toISOString()
  }), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
