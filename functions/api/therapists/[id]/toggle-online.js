// Cloudflare Pages Function: /api/therapists/:id/toggle-online
export async function onRequestPost({ request, params }) {
  try {
    const { id } = params;
    const body = await request.json();
    const isOnline = body.isOnline !== undefined ? body.isOnline : true;

    return new Response(JSON.stringify({
      success: true,
      message: `Status mitra ${id} diperbarui menjadi ${isOnline ? 'ONLINE' : 'OFFLINE'}`,
      data: { id, isOnline }
    }), {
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
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
