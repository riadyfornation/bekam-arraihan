// Cloudflare Pages Function: /api/services
// Queries Supabase securely from server-side environment secrets (hidden from public client),
// falling back to local services.json when offline or unconfigured.
import servicesData from '../../backend/src/data/services.json';

export async function onRequestGet({ env }) {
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
          return new Response(JSON.stringify({
            success: true,
            source: 'supabase',
            count: dbServices.length,
            data: dbServices
          }), {
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'public, max-age=120'
            }
          });
        }
      }
    } catch (_) {
      // Fallback cleanly to embedded catalog without leaking backend errors
    }
  }

  return new Response(JSON.stringify({
    success: true,
    count: servicesData.length,
    data: servicesData
  }), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300'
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
