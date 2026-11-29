// Cloudflare Pages Function: /api/wallet/:id/topup-cash
export async function onRequestPost({ request, params }) {
  try {
    const { id } = params;
    const body = await request.json();
    const amount = parseInt(body.amount) || 100000;
    const ref = 'TOPUP-' + Math.floor(100000 + Math.random() * 900000);

    return new Response(JSON.stringify({
      success: true,
      message: `Top up dompet tunai sebesar Rp ${amount.toLocaleString('id-ID')} berhasil.`,
      transactionId: ref,
      amount,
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
