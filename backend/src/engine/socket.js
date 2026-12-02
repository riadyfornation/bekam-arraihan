/**
 * Bekam Arraihan to Door - Real-Time WebSocket Hub
 * Manages Live GPS Tracking, Driver Bidding Alert, State Machine Sync, and In-App Chat.
 */

const { calculateDistanceKm, calculateEtaMinutes } = require('./dispatch');

class SocketManager {
  constructor() {
    this.wss = null;
    this.clients = new Map(); // ws -> { role, id, meta }
    this.activeBids = new Map(); // orderId -> { timeoutHandle, candidateIndex, candidates }
  }

  init(wss, db) {
    this.wss = wss;
    this.db = db;

    wss.on('connection', (ws) => {
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });

      ws.on('message', (messageRaw) => {
        try {
          const payload = JSON.parse(messageRaw);
          this.handleMessage(ws, payload);
        } catch (err) {
          console.error('[WS Error] Invalid JSON:', err.message);
        }
      });

      ws.on('close', () => {
        const clientInfo = this.clients.get(ws);
        if (clientInfo) {
          console.log(`[WS Closed] ${clientInfo.role} (${clientInfo.id}) disconnected`);
          this.clients.delete(ws);
        }
      });
    });

    // Heartbeat keep-alive every 30s
    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (!ws.isAlive) return ws.terminate();
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);
  }

  handleMessage(ws, data) {
    const { event, payload } = data;

    switch (event) {
      case 'register':
        this.clients.set(ws, {
          role: payload.role, // 'customer', 'therapist', 'admin'
          id: payload.id,
          meta: payload.meta || {}
        });
        this.send(ws, 'registered', { status: 'OK', role: payload.role, id: payload.id });
        console.log(`[WS Registered] ${payload.role} (${payload.id})`);
        break;

      case 'therapist_location_ping':
        this.handleLocationPing(payload);
        break;

      case 'therapist_online_toggle':
        this.handleOnlineToggle(payload);
        break;

      case 'bid_response':
        this.handleBidResponse(payload);
        break;

      case 'order_status_update':
        this.handleOrderStatusUpdate(payload);
        break;

      case 'chat_message':
        this.handleChatMessage(payload);
        break;

      case 'simulate_movement':
        this.handleSimulateMovement(payload);
        break;

      case 'VOICE_CALL_REQUEST':
      case 'VOICE_CALL_OFFER':
      case 'VOICE_CALL_ACCEPTED':
      case 'VOICE_CALL_QUICK_REPLY':
      case 'VOICE_CALL_ICE_CANDIDATE':
      case 'VOICE_CALL_ICE_BATCH':
      case 'VOICE_CALL_ICE_RESTART':
      case 'VOICE_CALL_ICE_RESTART_ANSWER':
      case 'VOICE_CALL_REJECTED':
      case 'VOICE_CALL_ENDED':
        for (const clientWs of this.wss.clients) {
          if (clientWs !== ws && clientWs.readyState === 1) {
            this.send(clientWs, event, payload);
          }
        }
        break;

      default:
        console.warn(`[WS Warning] Unhandled event: ${event}`);
    }
  }

  send(ws, event, payload) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify({ event, payload }));
    }
  }

  broadcastToRole(role, event, payload) {
    for (const [ws, info] of this.clients.entries()) {
      if (info.role === role) {
        this.send(ws, event, payload);
      }
    }
  }

  broadcastToUser(role, id, event, payload) {
    for (const [ws, info] of this.clients.entries()) {
      if (info.role === role && info.id === id) {
        this.send(ws, event, payload);
      }
    }
  }

  broadcastAll(event, payload) {
    for (const ws of this.clients.keys()) {
      this.send(ws, event, payload);
    }
  }

  // Handle Location Ping from Therapist App (FusedLocationProviderClient equivalent)
  handleLocationPing({ therapistId, lat, lng }) {
    const therapist = this.db.therapists.find(t => t.id === therapistId);
    if (!therapist) return;

    therapist.lat = lat;
    therapist.lng = lng;

    // Broadcast to Admins for live fleet map
    this.broadcastToRole('admin', 'therapist_moved', {
      therapistId,
      lat,
      lng,
      isOnline: therapist.isOnline,
      currentBookingId: therapist.currentBookingId
    });

    // If therapist has active booking, stream live GPS to the assigned customer
    if (therapist.currentBookingId) {
      const order = this.db.orders.find(o => o.id === therapist.currentBookingId);
      if (order && order.customerId) {
        const distance = calculateDistanceKm(lat, lng, order.patientLocation.lat, order.patientLocation.lng);
        const eta = calculateEtaMinutes(distance);
        
        this.broadcastToUser('customer', order.customerId, 'therapist_location_update', {
          orderId: order.id,
          therapistId,
          lat,
          lng,
          distanceKm: distance,
          etaMinutes: eta
        });
      }
    }
  }

  handleOnlineToggle({ therapistId, isOnline }) {
    const therapist = this.db.therapists.find(t => t.id === therapistId);
    if (!therapist) return;

    therapist.isOnline = isOnline;
    console.log(`[Therapist Status] ${therapist.name} is now ${isOnline ? 'ONLINE' : 'OFFLINE'}`);

    this.broadcastAll('therapist_status_changed', {
      therapistId,
      isOnline,
      name: therapist.name
    });
  }

  // Start Bidding sequence for an order
  startBidding(order, candidates) {
    if (!candidates || candidates.length === 0) {
      order.status = 'NO_THERAPIST_FOUND';
      this.broadcastToUser('customer', order.customerId, 'order_status_update', {
        orderId: order.id,
        status: 'NO_THERAPIST_FOUND',
        message: 'Mohon maaf, belum ada terapis yang tersedia saat ini di radius Anda.'
      });
      return;
    }

    const state = {
      orderId: order.id,
      candidateIndex: 0,
      candidates,
      timeoutHandle: null
    };

    this.activeBids.set(order.id, state);
    this.sendBidToCandidate(order, state);
  }

  sendBidToCandidate(order, state) {
    if (state.candidateIndex >= state.candidates.length) {
      order.status = 'NO_THERAPIST_FOUND';
      this.broadcastToUser('customer', order.customerId, 'order_status_update', {
        orderId: order.id,
        status: 'NO_THERAPIST_FOUND',
        message: 'Semua terapis di sekitar sedang sibuk. Silakan coba beberapa saat lagi.'
      });
      this.activeBids.delete(order.id);
      return;
    }

    const candidate = state.candidates[state.candidateIndex];
    const th = candidate.therapist;

    console.log(`[Bidding Alert] Sending 30s ping to ${th.name} for Order #${order.id}`);

    // Notify therapist app with full screen incoming ping payload
    this.broadcastToUser('therapist', th.id, 'incoming_order_bid', {
      orderId: order.id,
      services: order.items.map(i => i.serviceName),
      patientName: order.patientName,
      patientGender: order.patientGender,
      distanceKm: candidate.distanceKm,
      etaMinutes: candidate.etaMinutes,
      netEarnings: Math.round(order.pricing.subtotal * 0.80),
      totalFee: order.pricing.total,
      address: order.patientLocation.address,
      landmark: order.patientLocation.landmark,
      complaint: order.intakeData?.q_complaint || 'Pemeriksaan rutin kesehatan',
      timeoutSeconds: 30
    });

    // 30 seconds countdown timer
    state.timeoutHandle = setTimeout(() => {
      console.log(`[Bidding Timeout] ${th.name} did not respond within 30s. Moving to next candidate.`);
      // Slightly decrease acceptance rate
      th.acceptanceRate = Math.max(70, parseFloat((th.acceptanceRate - 0.5).toFixed(1)));
      
      this.broadcastToUser('therapist', th.id, 'bid_expired', { orderId: order.id });
      
      state.candidateIndex++;
      this.sendBidToCandidate(order, state);
    }, 30000);
  }

  handleBidResponse({ orderId, therapistId, accepted, rejectReason }) {
    const state = this.activeBids.get(orderId);
    if (state && state.timeoutHandle) {
      clearTimeout(state.timeoutHandle);
    }

    const order = this.db.orders.find(o => o.id === orderId);
    const therapist = this.db.therapists.find(t => t.id === therapistId);

    if (!order || !therapist) return;

    if (accepted) {
      this.activeBids.delete(orderId);

      // Lock therapist and update order state
      order.status = 'THERAPIST_ASSIGNED';
      order.therapistId = therapist.id;
      order.therapist = {
        id: therapist.id,
        name: therapist.name,
        phone: therapist.phone,
        avatar: therapist.avatar,
        rating: therapist.rating,
        stptNumber: therapist.stptNumber,
        vehicle: therapist.vehicle,
        lat: therapist.lat,
        lng: therapist.lng
      };

      therapist.currentBookingId = order.id;

      // Broadcast order accepted to Customer, Therapist, and Admin
      this.broadcastToUser('customer', order.customerId, 'therapist_assigned', {
        orderId: order.id,
        status: order.status,
        therapist: order.therapist,
        etaMinutes: 15
      });

      this.broadcastToUser('therapist', therapist.id, 'bid_accepted_success', {
        orderId: order.id,
        order
      });

      this.broadcastToRole('admin', 'order_status_changed', {
        orderId: order.id,
        status: order.status,
        therapistName: therapist.name
      });

    } else {
      console.log(`[Bid Rejected] ${therapist.name} rejected Order #${orderId}. Reason: ${rejectReason}`);
      therapist.acceptanceRate = Math.max(60, parseFloat((therapist.acceptanceRate - 1.0).toFixed(1)));

      if (state) {
        state.candidateIndex++;
        this.sendBidToCandidate(order, state);
      }
    }
  }

  handleOrderStatusUpdate({ orderId, status, payload = {} }) {
    const order = this.db.orders.find(o => o.id === orderId);
    if (!order) return;

    order.status = status;
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status,
      timestamp: new Date().toISOString(),
      payload
    });

    // If pre-screening check, store vitals
    if (status === 'PRE_SCREENING_CHECK') {
      order.preScreening = payload;
    }

    // If completed, trigger settlement
    if (status === 'COMPLETED') {
      order.postTreatmentNotes = payload;
      this.executeSettlement(order);
    }

    // If cancelled
    if (status === 'CANCELLED') {
      if (order.therapistId) {
        const th = this.db.therapists.find(t => t.id === order.therapistId);
        if (th) th.currentBookingId = null;
      }
    }

    // Broadcast to Customer, Therapist, Admin
    if (order.customerId) {
      this.broadcastToUser('customer', order.customerId, 'order_status_update', {
        orderId: order.id,
        status,
        payload
      });
    }

    if (order.therapistId) {
      this.broadcastToUser('therapist', order.therapistId, 'order_status_update', {
        orderId: order.id,
        status,
        payload
      });
    }

    this.broadcastToRole('admin', 'order_status_changed', {
      orderId: order.id,
      status,
      therapistId: order.therapistId,
      payload
    });
  }

  // 80% Mitra / 20% Platform split settlement
  executeSettlement(order) {
    const therapist = this.db.therapists.find(t => t.id === order.therapistId);
    if (!therapist) return;

    therapist.currentBookingId = null;
    therapist.completedOrders = (therapist.completedOrders || 0) + 1;

    const subtotal = order.pricing.subtotal;
    const transport = order.pricing.transport;
    const partnerCut = Math.round((subtotal * 0.80) + transport);
    const platformCommission = Math.round(subtotal * 0.20) + (order.pricing.appServiceFee || 3000);

    if (order.paymentMethod === 'CASH') {
      // Cash payment: Patient paid full cash to therapist directly
      // Platform cuts 20% commission from therapist's Cash Wallet
      therapist.wallets.cashWallet -= platformCommission;
      console.log(`[Settlement Cash] Order #${order.id}: Therapist collected cash. Platform deducted Rp ${platformCommission}`);
    } else {
      // Cashless payment (QRIS / VA / E-wallet):
      // Platform credits 80% earnings to therapist's Earning Wallet
      therapist.wallets.earningWallet += partnerCut;
      console.log(`[Settlement Cashless] Order #${order.id}: Credited Rp ${partnerCut} to ${therapist.name}'s Earning Wallet`);
    }

    order.settlement = {
      partnerCut,
      platformCommission,
      settledAt: new Date().toISOString()
    };
  }

  handleChatMessage({ orderId, senderRole, senderName, text }) {
    const order = this.db.orders.find(o => o.id === orderId);
    if (!order) return;

    order.chatMessages = order.chatMessages || [];
    const msg = {
      id: 'msg-' + Date.now(),
      senderRole,
      senderName,
      text,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    order.chatMessages.push(msg);

    // Forward to both customer and therapist
    if (order.customerId) {
      this.broadcastToUser('customer', order.customerId, 'new_chat_message', { orderId, message: msg });
    }
    if (order.therapistId) {
      this.broadcastToUser('therapist', order.therapistId, 'new_chat_message', { orderId, message: msg });
    }
  }

  // Smooth simulator for demo: Moves therapist incrementally toward patient location
  handleSimulateMovement({ orderId, therapistId, steps = 10 }) {
    const order = this.db.orders.find(o => o.id === orderId);
    const therapist = this.db.therapists.find(t => t.id === therapistId);
    if (!order || !therapist) return;

    const startLat = therapist.lat;
    const startLng = therapist.lng;
    const destLat = order.patientLocation.lat;
    const destLng = order.patientLocation.lng;

    let step = 0;
    const interval = setInterval(() => {
      step++;
      const progress = step / steps;
      const currentLat = startLat + (destLat - startLat) * progress;
      const currentLng = startLng + (destLng - startLng) * progress;

      this.handleLocationPing({ therapistId, lat: currentLat, lng: currentLng });

      if (step >= steps) {
        clearInterval(interval);
        console.log(`[Simulation] Therapist ${therapist.name} arrived near patient location!`);
      }
    }, 1500);
  }
}

module.exports = new SocketManager();
