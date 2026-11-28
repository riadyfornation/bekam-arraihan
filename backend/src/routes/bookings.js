const express = require('express');
const router = express.Router();
const { findMatchingTherapists } = require('../engine/dispatch');

module.exports = (db, socketManager) => {
  // GET all orders (with filters)
  router.get('/', (req, res) => {
    const { customerId, therapistId, status } = req.query;
    let list = [...db.orders];

    if (customerId) list = list.filter(o => o.customerId === customerId);
    if (therapistId) list = list.filter(o => o.therapistId === therapistId);
    if (status) list = list.filter(o => o.status === status);

    // Sort by latest
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ success: true, count: list.length, data: list });
  });

  // GET single order by ID
  router.get('/:id', (req, res) => {
    const order = db.orders.find(o => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    res.json({ success: true, data: order });
  });

  // POST create new booking order (On-Demand or Scheduled)
  router.post('/', (req, res) => {
    const {
      customerId = 'cust-' + Date.now().toString().slice(-4),
      patientName,
      patientPhone,
      patientGender = 'male',
      genderPreference = 'male', // 'male', 'female', 'any'
      bookingMode = 'INSTANT', // 'INSTANT' or 'SCHEDULED'
      scheduledTime = null,
      patientLocation, // { lat, lng, address, landmark }
      items, // [{ serviceId, serviceName, subServiceId, subServiceName, durationMinutes, basePrice, addOns, itemTotal }]
      intakeData, // answers to dynamic intake questionnaire
      pricing, // { subtotal, transport, appServiceFee, discount, total }
      paymentMethod = 'QRIS' // 'QRIS', 'GOPAY', 'VA_BCA', 'CASH'
    } = req.body;

    if (!patientLocation || !items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Lokasi dan layanan wajib dipilih' });
    }

    const orderId = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
    const newOrder = {
      id: orderId,
      customerId,
      patientName: patientName || 'Bapak Rahmat Hidayat',
      patientPhone: patientPhone || '+6281298765432',
      patientGender,
      genderPreference,
      bookingMode,
      scheduledTime,
      patientLocation,
      items,
      intakeData: intakeData || {},
      pricing: pricing || { subtotal: 135000, transport: 5000, appServiceFee: 3000, total: 143000 },
      paymentMethod,
      paymentStatus: paymentMethod === 'CASH' ? 'PENDING_CASH' : 'PAID',
      status: 'SEARCHING_THERAPIST',
      therapistId: null,
      therapist: null,
      createdAt: new Date().toISOString(),
      statusHistory: [
        {
          status: 'SEARCHING_THERAPIST',
          timestamp: new Date().toISOString(),
          note: 'Mencari terapis bersertifikasi terdekat...'
        }
      ],
      chatMessages: []
    };

    db.orders.push(newOrder);

    // Notify Super Admin
    socketManager.broadcastToRole('admin', 'new_order_created', { order: newOrder });

    // Trigger Geo-matching & Dispatch Engine if INSTANT booking
    if (bookingMode === 'INSTANT') {
      const candidates = findMatchingTherapists(newOrder, db.therapists, 20);
      console.log(`[Dispatch] Found ${candidates.length} candidate therapists for Order #${orderId}`);
      socketManager.startBidding(newOrder, candidates);
    } else {
      newOrder.status = 'SCHEDULED_CONFIRMED';
    }

    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat, sistem sedang mencari terapis...',
      data: newOrder
    });
  });

  // POST update order status (State transitions)
  router.post('/:id/status', (req, res) => {
    const { status, payload } = req.body;
    const order = db.orders.find(o => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }

    socketManager.handleOrderStatusUpdate({
      orderId: order.id,
      status,
      payload
    });

    res.json({ success: true, message: `Status pesanan diubah ke ${status}`, order });
  });

  // POST submit rating & review
  router.post('/:id/review', (req, res) => {
    const { rating, reviewText } = req.body;
    const order = db.orders.find(o => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }

    order.rating = rating;
    order.reviewText = reviewText;

    if (order.therapistId) {
      const th = db.therapists.find(t => t.id === order.therapistId);
      if (th) {
        th.totalReviews = (th.totalReviews || 0) + 1;
        th.rating = parseFloat(((th.rating * (th.totalReviews - 1) + rating) / th.totalReviews).toFixed(2));
      }
    }

    res.json({ success: true, message: 'Terima kasih atas ulasan Anda!', order });
  });

  return router;
};
