const express = require('express');
const router = express.Router();

module.exports = (db, socketManager) => {
  // GET all therapists (with filters)
  router.get('/', (req, res) => {
    const { status, skill, gender, city } = req.query;
    let list = [...db.therapists];

    if (status === 'online') {
      list = list.filter(t => t.isOnline);
    }
    if (skill) {
      list = list.filter(t => t.skills.includes(skill));
    }
    if (gender) {
      list = list.filter(t => t.gender === gender);
    }
    if (city) {
      list = list.filter(t => t.city.toLowerCase().includes(city.toLowerCase()));
    }

    res.json({ success: true, count: list.length, data: list });
  });

  // GET single therapist profile
  router.get('/:id', (req, res) => {
    const t = db.therapists.find(item => item.id === req.params.id);
    if (!t) {
      return res.status(404).json({ success: false, message: 'Terapis tidak ditemukan' });
    }
    res.json({ success: true, data: t });
  });

  // POST update online/offline status
  router.post('/:id/toggle-online', (req, res) => {
    const { isOnline } = req.body;
    const t = db.therapists.find(item => item.id === req.params.id);
    if (!t) {
      return res.status(404).json({ success: false, message: 'Terapis tidak ditemukan' });
    }

    t.isOnline = typeof isOnline === 'boolean' ? isOnline : !t.isOnline;
    socketManager.handleOnlineToggle({ therapistId: t.id, isOnline: t.isOnline });

    res.json({
      success: true,
      message: `Status terapis diubah menjadi ${t.isOnline ? 'ONLINE' : 'OFFLINE'}`,
      isOnline: t.isOnline
    });
  });

  // POST update location ping
  router.post('/:id/location', (req, res) => {
    const { lat, lng } = req.body;
    const t = db.therapists.find(item => item.id === req.params.id);
    if (!t) {
      return res.status(404).json({ success: false, message: 'Terapis tidak ditemukan' });
    }

    t.lat = parseFloat(lat);
    t.lng = parseFloat(lng);
    socketManager.handleLocationPing({ therapistId: t.id, lat: t.lat, lng: t.lng });

    res.json({ success: true, lat: t.lat, lng: t.lng });
  });

  // PUT verify KYC & STPT (Admin CMS)
  router.put('/:id/kyc', (req, res) => {
    const { kycStatus, skills, stptNumber } = req.body;
    const t = db.therapists.find(item => item.id === req.params.id);
    if (!t) {
      return res.status(404).json({ success: false, message: 'Terapis tidak ditemukan' });
    }

    if (kycStatus) t.kycStatus = kycStatus;
    if (skills && Array.isArray(skills)) t.skills = skills;
    if (stptNumber) t.stptNumber = stptNumber;

    res.json({ success: true, message: 'Data KYC terapis berhasil diperbarui', data: t });
  });

  return router;
};
