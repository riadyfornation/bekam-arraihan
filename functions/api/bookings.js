// Cloudflare Pages Function: Realtime Booking & Dispatch API
// Provides edge synchronization across devices and browsers

let activeBookings = [];

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const therapistId = url.searchParams.get('therapistId');
  const status = url.searchParams.get('status');

  let list = [...activeBookings];
  if (therapistId) {
    list = list.filter(b => b.assignedTherapistId === therapistId || !b.assignedTherapistId);
  }
  if (status) {
    list = list.filter(b => b.status === status);
  }

  return new Response(JSON.stringify({ success: true, count: list.length, data: list }), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestPost({ request }) {
  try {
    const data = await request.json();
    if (!data.id) {
      data.id = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
    }
    data.updatedAt = new Date().toISOString();

    const idx = activeBookings.findIndex(b => b.id === data.id);
    if (idx >= 0) {
      activeBookings[idx] = { ...activeBookings[idx], ...data };
    } else {
      activeBookings.unshift(data);
    }

    // Keep only last 20 orders in memory
    if (activeBookings.length > 20) activeBookings = activeBookings.slice(0, 20);

    return new Response(JSON.stringify({ success: true, data: activeBookings[idx >= 0 ? idx : 0] }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
