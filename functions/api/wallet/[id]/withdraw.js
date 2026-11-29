// Cloudflare Pages Function: /api/wallet/:id/withdraw
export async function onRequestPost({ request, params }) {
  try {
    const { id } = params;
    const body = await request.json();
    const amount = parseInt(body.amount) || 100000;
    const ref = 'DISB-' + Math.floor(100000 + Math.random() * 900000);

    return new Response(JSON.stringify({
      success: true,
      message: `Pencairan dana sebesar Rp ${amount.toLocaleString('id-ID')} berhasil diproses seketika.`,
      disbursementId: ref,
      amount,
      fee: 0,
      channel: 'BI_FAST',
      status: 'SUCCESS',
      timestamp: new Date().toISOString()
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
