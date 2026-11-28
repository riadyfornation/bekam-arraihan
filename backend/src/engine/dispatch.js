/**
 * Bekam Arraihan to Door - Geospatial Dispatch & Matching Engine
 * Implements Gojek-style nearest-neighbor allocation, skill-tagging,
 * strict gender matching (Syariah/Medical Ethics), and bidding timeout state machine.
 */

// Haversine formula to calculate great-circle distance between two GPS coordinates in KM
function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
}

// Estimate Travel Time (assuming average city motorcycle speed of 25 km/h + 5 min preparation)
function calculateEtaMinutes(distanceKm) {
  const travelMinutes = (distanceKm / 25) * 60;
  return Math.max(5, Math.round(travelMinutes + 5));
}

// Find matched and ranked therapists for an order
function findMatchingTherapists(order, therapistsList, maxRadiusKm = 15) {
  const matched = [];

  for (const th of therapistsList) {
    // 1. Must be online and not in active session
    if (!th.isOnline || th.currentBookingId) {
      continue;
    }

    // 2. Must be KYC verified
    if (th.kycStatus !== 'VERIFIED') {
      continue;
    }

    // 3. Gender preference filter (Critical for Syariah & Medical Ethics)
    if (order.genderPreference && order.genderPreference !== 'any') {
      if (th.gender !== order.genderPreference) {
        continue;
      }
    }

    // 4. Must possess ALL required skills for the ordered services
    const requiredServiceIds = order.items.map(i => i.serviceId);
    const hasAllSkills = requiredServiceIds.every(sId => th.skills.includes(sId));
    if (!hasAllSkills) {
      continue;
    }

    // 5. Distance check (Haversine)
    const distance = calculateDistanceKm(
      order.patientLocation.lat,
      order.patientLocation.lng,
      th.lat,
      th.lng
    );

    if (distance > maxRadiusKm) {
      continue;
    }

    const eta = calculateEtaMinutes(distance);

    matched.push({
      therapist: th,
      distanceKm: distance,
      etaMinutes: eta,
      score: (th.rating * 10) + (th.acceptanceRate * 0.2) - (distance * 1.5)
    });
  }

  // Sort candidates by composite score: nearest, highest rating, highest acceptance rate
  matched.sort((a, b) => b.score - a.score);

  return matched;
}

module.exports = {
  calculateDistanceKm,
  calculateEtaMinutes,
  findMatchingTherapists
};
