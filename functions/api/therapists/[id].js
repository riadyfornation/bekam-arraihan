// Cloudflare Pages Function: /api/therapists/:id
import therapistsData from '../../../backend/src/data/therapists.json';

export async function onRequestGet({ params }) {
  const { id } = params;
  const therapist = therapistsData.find(t => t.id === id);

  if (!therapist) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Mitra terapis tidak ditemukan'
    }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }

  return new Response(JSON.stringify({
    success: true,
    data: therapist
  }), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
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
