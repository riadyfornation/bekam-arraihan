// Cloudflare Pages Function: /api/regions
import regionsData from '../../backend/src/data/regions.json';

export async function onRequestGet() {
  return new Response(JSON.stringify({
    success: true,
    count: regionsData.length,
    data: regionsData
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
