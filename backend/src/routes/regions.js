const express = require('express');
const router = express.Router();
const { calculateDistanceKm } = require('../engine/dispatch');

module.exports = (db) => {
  // GET all regions
  router.get('/', (req, res) => {
    res.json({ success: true, count: db.regions.length, data: db.regions });
  });

  // Calculate pricing quote for a specific location and services
  router.post('/quote', (req, res) => {
    const { lat, lng, items, promoCode } = req.body;
    // items: [{ serviceId, subServiceId, quantity, addOns: [{ addonId, quantity }] }]

    if (!lat || !lng || !items || !Array.isArray(items)) {
      return res.status(400).json({ success: false, message: 'Lokasi dan daftar layanan diperlukan' });
    }

    // 1. Find best matching region based on nearest center
    let matchedRegion = db.regions[0]; // fallback
    let minDistance = Infinity;

    for (const r of db.regions) {
      if (!r.active) continue;
      const d = calculateDistanceKm(lat, lng, r.centerLat, r.centerLng);
      if (d < minDistance) {
        minDistance = d;
        matchedRegion = r;
      }
    }

    // 2. Compute Service subtotal
    let subtotal = 0;
    const computedItems = [];

    for (const item of items) {
      const srv = db.services.find(s => s.id === item.serviceId);
      if (!srv) continue;

      const sub = srv.subServices.find(ss => ss.id === item.subServiceId) || srv.subServices[0];
      const basePrice = Math.round(sub.basePrice * (matchedRegion.basePriceMultiplier || 1.0));

      let itemTotal = basePrice * (item.quantity || 1);

      // Add-ons
      const itemAddOns = [];
      if (item.addOns && Array.isArray(item.addOns)) {
        for (const ao of item.addOns) {
          const matchedAddon = srv.addOns.find(a => a.id === ao.addonId);
          if (matchedAddon) {
            const aoCost = matchedAddon.price * (ao.quantity || 1);
            itemTotal += aoCost;
            itemAddOns.push({
              addonId: matchedAddon.id,
              name: matchedAddon.name,
              price: matchedAddon.price,
              quantity: ao.quantity || 1,
              total: aoCost
            });
          }
        }
      }

      subtotal += itemTotal;
      computedItems.push({
        serviceId: srv.id,
        serviceName: srv.name,
        subServiceId: sub.id,
        subServiceName: sub.name,
        durationMinutes: sub.durationMinutes,
        basePrice,
        quantity: item.quantity || 1,
        addOns: itemAddOns,
        itemTotal
      });
    }

    // 3. Compute Transport Fee (Simulated distance to nearest therapist cluster, avg 4.2 km)
    const simulatedDistanceKm = Math.min(matchedRegion.maxRadiusKm, Math.max(1.5, parseFloat((Math.random() * 4 + 2).toFixed(1))));
    let transportFee = 0;
    if (simulatedDistanceKm > matchedRegion.transportFreeKm) {
      const chargeableKm = simulatedDistanceKm - matchedRegion.transportFreeKm;
      transportFee = Math.round(chargeableKm * matchedRegion.transportPricePerKm);
    }

    // 4. Platform App Service Fee
    const appServiceFee = matchedRegion.appServiceFee || 3000;

    // 5. Total
    let discount = 0;
    if (promoCode === 'SEHATBERKAH') {
      discount = 20000;
    }

    const total = Math.max(0, subtotal + transportFee + appServiceFee - discount);

    res.json({
      success: true,
      data: {
        region: {
          id: matchedRegion.id,
          province: matchedRegion.province,
          city: matchedRegion.city,
          multiplier: matchedRegion.basePriceMultiplier
        },
        distanceKm: simulatedDistanceKm,
        items: computedItems,
        pricing: {
          subtotal,
          transport: transportFee,
          appServiceFee,
          discount,
          total
        }
      }
    });
  });

  // PUT update regional tariff (Admin CMS)
  router.put('/:id', (req, res) => {
    const idx = db.regions.findIndex(r => r.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Wilayah tidak ditemukan' });
    }

    db.regions[idx] = {
      ...db.regions[idx],
      ...req.body,
      id: db.regions[idx].id
    };

    res.json({ success: true, message: 'Tarif wilayah berhasil diperbarui', data: db.regions[idx] });
  });

  return router;
};
