const express = require('express');
const router = express.Router();

module.exports = (db) => {
  // GET therapist wallet balances & transaction log
  router.get('/:therapistId', (req, res) => {
    const t = db.therapists.find(item => item.id === req.params.therapistId);
    if (!t) {
      return res.status(404).json({ success: false, message: 'Terapis tidak ditemukan' });
    }

    // Filter settled orders for this therapist
    const therapistOrders = db.orders.filter(o => o.therapistId === t.id && o.status === 'COMPLETED');
    const history = therapistOrders.map(o => ({
      orderId: o.id,
      services: o.items.map(i => i.serviceName).join(', '),
      date: o.createdAt,
      type: o.paymentMethod === 'CASH' ? 'CASH_COMMISSION_DEDUCTION' : 'CASHLESS_EARNING_CREDIT',
      amount: o.paymentMethod === 'CASH'
        ? -((o.settlement?.platformCommission) || 30000)
        : ((o.settlement?.partnerCut) || 120000),
      status: 'SUCCESS'
    }));

    res.json({
      success: true,
      data: {
        therapistId: t.id,
        therapistName: t.name,
        wallets: t.wallets,
        history
      }
    });
  });

  // POST Instant Payout / Withdrawal Request
  router.post('/:therapistId/withdraw', (req, res) => {
    const { amount, bankName = 'BCA', accountNumber = '8271928371', accountHolder = 'AHMAD FAUZAN' } = req.body;
    const t = db.therapists.find(item => item.id === req.params.therapistId);
    if (!t) {
      return res.status(404).json({ success: false, message: 'Terapis tidak ditemukan' });
    }

    const withdrawAmount = parseInt(amount, 10);
    if (isNaN(withdrawAmount) || withdrawAmount < 50000) {
      return res.status(400).json({ success: false, message: 'Minimal penarikan dana adalah Rp 50.000' });
    }

    if (t.wallets.earningWallet < withdrawAmount) {
      return res.status(400).json({ success: false, message: 'Saldo Dompet Penghasilan tidak mencukupi' });
    }

    // Deduct earning wallet
    t.wallets.earningWallet -= withdrawAmount;

    const payoutTx = {
      payoutId: 'WD-' + Date.now(),
      amount: withdrawAmount,
      bank: bankName,
      accountNumber,
      accountHolder,
      fee: 0,
      status: 'TRANSFERRED',
      transferredAt: new Date().toISOString()
    };

    res.json({
      success: true,
      message: `Pencairan dana sebesar Rp ${withdrawAmount.toLocaleString('id-ID')} ke rekening ${bankName} berhasil diproses seketika (Instant Payout).`,
      data: payoutTx,
      remainingBalance: t.wallets.earningWallet
    });
  });

  // POST Top-up Cash Wallet (Mitra top-up to cover cash order commissions)
  router.post('/:therapistId/topup-cash', (req, res) => {
    const { amount } = req.body;
    const t = db.therapists.find(item => item.id === req.params.therapistId);
    if (!t) {
      return res.status(404).json({ success: false, message: 'Terapis tidak ditemukan' });
    }

    const topupAmount = parseInt(amount, 10);
    if (isNaN(topupAmount) || topupAmount < 20000) {
      return res.status(400).json({ success: false, message: 'Minimal top-up adalah Rp 20.000' });
    }

    t.wallets.cashWallet += topupAmount;

    res.json({
      success: true,
      message: `Top-up Dompet Tunai sebesar Rp ${topupAmount.toLocaleString('id-ID')} berhasil.`,
      newBalance: t.wallets.cashWallet
    });
  });

  return router;
};
