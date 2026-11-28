const express = require('express');
const router = express.Router();

module.exports = (db) => {
  // GET all services (with optional category filter)
  router.get('/', (req, res) => {
    const { category, search } = req.query;
    let list = [...db.services];

    if (category) {
      list = list.filter(s => s.category.toLowerCase().includes(category.toLowerCase()));
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, count: list.length, data: list });
  });

  // GET single service by ID or Slug
  router.get('/:idOrSlug', (req, res) => {
    const s = db.services.find(item =>
      item.id === req.params.idOrSlug || item.slug === req.params.idOrSlug
    );
    if (!s) {
      return res.status(404).json({ success: false, message: 'Layanan terapi tidak ditemukan' });
    }
    res.json({ success: true, data: s });
  });

  // POST create new dynamic service (Admin CMS)
  router.post('/', (req, res) => {
    const {
      name,
      category,
      icon,
      badge,
      description,
      contraindications,
      preparations,
      subServices,
      addOns,
      dynamicIntakeForm,
      requiredCertifications
    } = req.body;

    if (!name || !category) {
      return res.status(400).json({ success: false, message: 'Nama layanan dan kategori wajib diisi' });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newService = {
      id: 'srv-' + Date.now(),
      name,
      slug,
      category,
      icon: icon || '🌿',
      badge: badge || 'Layanan Baru',
      description: description || '',
      contraindications: contraindications || [],
      preparations: preparations || [],
      subServices: subServices || [
        {
          id: 'sub-' + Date.now(),
          name: `${name} Standar`,
          durationMinutes: 60,
          basePrice: 100000,
          description: `Sesi terapi ${name} standar 60 menit.`
        }
      ],
      addOns: addOns || [],
      dynamicIntakeForm: dynamicIntakeForm || [
        {
          id: 'q_complaint',
          question: 'Keluhan utama yang dirasakan:',
          type: 'text',
          required: true
        }
      ],
      requiredCertifications: requiredCertifications || ['STPT']
    };

    db.services.push(newService);
    res.status(201).json({ success: true, message: 'Layanan terapi berhasil ditambahkan', data: newService });
  });

  // PUT update service
  router.put('/:id', (req, res) => {
    const idx = db.services.findIndex(s => s.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Layanan tidak ditemukan' });
    }

    db.services[idx] = {
      ...db.services[idx],
      ...req.body,
      id: db.services[idx].id // keep original ID
    };

    res.json({ success: true, message: 'Layanan berhasil diperbarui', data: db.services[idx] });
  });

  // DELETE service
  router.delete('/:id', (req, res) => {
    const idx = db.services.findIndex(s => s.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Layanan tidak ditemukan' });
    }

    const removed = db.services.splice(idx, 1)[0];
    res.json({ success: true, message: `Layanan "${removed.name}" berhasil dihapus`, data: removed });
  });

  return router;
};
