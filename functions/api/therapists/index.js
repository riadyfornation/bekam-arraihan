// Cloudflare Pages Function: /api/therapists
import therapistsData from '../../../backend/src/data/therapists.json';

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  const city = url.searchParams.get('city');

  let list = [...therapistsData];
  if (status === 'online') {
    list = list.filter(t => t.isOnline);
  }
  if (city) {
    list = list.filter(t => t.city.toLowerCase().includes(city.toLowerCase()));
  }

  return new Response(JSON.stringify({
    success: true,
    count: list.length,
    data: list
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
