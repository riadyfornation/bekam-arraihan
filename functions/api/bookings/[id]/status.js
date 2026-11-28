// Cloudflare Pages Function: Update Booking Status
export async function onRequestPost({ request, params }) {
  try {
    const { id } = params;
    const { status, payload } = await request.json();

    return new Response(JSON.stringify({
      success: true,
      message: `Status order ${id} diubah ke ${status}`,
      status,
      payload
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
