const crypto = require("crypto");
const mongoose = require("mongoose");
const Campaign = require("../models/Campaign");
const Payment = require("../models/Payment");
const PAYHERE_CONFIG = require("../config/payhere");

const CHECKOUT_SANDBOX_URL = "https://sandbox.payhere.lk/pay/checkout";
const CHECKOUT_LIVE_URL = "https://www.payhere.lk/pay/checkout";

const md5Upper = (value) =>
  crypto.createHash("md5").update(value).digest("hex").toUpperCase();

const isPayHereConfigured = () =>
  Boolean(PAYHERE_CONFIG.MERCHANT_ID && PAYHERE_CONFIG.MERCHANT_SECRET);

// Generate MD5 hash for PayHere checkout
const generateHash = (orderId, amount, currency) => {
  const formattedAmount = Number(amount).toFixed(2);
  const hashedSecret = md5Upper(PAYHERE_CONFIG.MERCHANT_SECRET || "");
  return md5Upper(
    `${PAYHERE_CONFIG.MERCHANT_ID || ""}${orderId}${formattedAmount}${currency}${hashedSecret}`
  );
};

// Verify md5sig sent by PayHere (notify and return callbacks use the same formula)
const verifyMd5sig = (payload) => {
  if (!isPayHereConfigured()) return false;

  const {
    merchant_id,
    order_id,
    payhere_amount,
    payhere_currency,
    status_code,
    md5sig,
  } = payload;

  if (
    merchant_id === undefined ||
    order_id === undefined ||
    payhere_amount === undefined ||
    payhere_currency === undefined ||
    status_code === undefined ||
    !md5sig
  ) {
    return false;
  }

  if (String(merchant_id) !== String(PAYHERE_CONFIG.MERCHANT_ID)) {
    return false;
  }

  const hashedSecret = md5Upper(PAYHERE_CONFIG.MERCHANT_SECRET);
  const localMd5sig = md5Upper(
    `${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${hashedSecret}`
  );

  const expected = Buffer.from(localMd5sig);
  const received = Buffer.from(String(md5sig).toUpperCase());
  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
};

const getBaseUrl = (req) => {
  const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;
  return base.replace(/\/$/, "");
};

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[char])
  );

const sendPage = (res, title, message) => {
  res.type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #FFF8F0; color: #1A1C1E; margin: 0; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; }
    .card { background: #fff; border: 1px solid #F0E4D8; border-radius: 20px; padding: 32px; max-width: 420px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.05); }
    h1 { font-size: 22px; margin: 0 0 12px; }
    p { font-size: 16px; line-height: 1.5; color: #4A4D51; margin: 0; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
  </div>
</body>
</html>`);
};

// Mark a payment as settled and add the money exactly once.
const settlePayment = async (payload) => {
  const {
    order_id,
    payhere_amount,
    payhere_currency,
    status_code,
    payment_id,
    status_message,
    method,
  } = payload;

  const payment = await Payment.findOne({ orderId: order_id });
  if (!payment) {
    console.warn(`[PayHere] Unknown order_id: ${order_id}`);
    return null;
  }

  // Already credited: PayHere may send the notify callback more than once.
  if (payment.status === "success") {
    return payment;
  }

  const code = Number(status_code);

  if (code === 2) {
    const paidAmount = Number(payhere_amount);
    const amountMatches =
      Number.isFinite(paidAmount) &&
      paidAmount.toFixed(2) === Number(payment.amount).toFixed(2);
    const currencyMatches = String(payhere_currency) === String(payment.currency);

    if (!amountMatches || !currencyMatches) {
      console.warn(
        `[PayHere] Amount/currency mismatch for ${order_id}: expected ${payment.amount} ${payment.currency}, got ${payhere_amount} ${payhere_currency}`
      );
      await Payment.findOneAndUpdate(
        { _id: payment._id, status: "pending" },
        {
          $set: {
            status: "failed",
            statusMessage: "Amount or currency mismatch",
          },
        }
      );
      return await Payment.findById(payment._id);
    }

    // Atomic transition pending -> success so two callbacks cannot both credit.
    const updated = await Payment.findOneAndUpdate(
      { _id: payment._id, status: "pending" },
      {
        $set: {
          status: "success",
          payherePaymentId: payment_id,
          statusMessage: status_message,
          method,
        },
      },
      { new: true }
    );

    if (updated) {
      await Campaign.findByIdAndUpdate(payment.campaign, {
        $inc: { collectedAmount: payment.amount },
      });
      console.log(
        `Payment successful for campaign ${payment.campaign}. Amount: ${payment.amount} ${payment.currency}. Order: ${order_id}`
      );
      return updated;
    }

    // Another callback settled it in the meantime.
    return await Payment.findById(payment._id);
  }

  if (code === -1) {
    return await Payment.findOneAndUpdate(
      { _id: payment._id, status: "pending" },
      { $set: { status: "cancelled", statusMessage: status_message } },
      { new: true }
    );
  }

  if (code === -2 || code === -3) {
    return await Payment.findOneAndUpdate(
      { _id: payment._id, status: "pending" },
      { $set: { status: "failed", statusMessage: status_message } },
      { new: true }
    );
  }

  // code 0 = pending. Keep the payment pending.
  return payment;
};

let tokenCache = { token: null, expiresAt: 0 };

const isRetrievalConfigured = () =>
  Boolean(PAYHERE_CONFIG.APP_ID && PAYHERE_CONFIG.APP_SECRET);

// Get an OAuth access token for PayHere Merchant APIs (Retrieval API)
const getPayHereAccessToken = async () => {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  const basicAuth = Buffer.from(
    `${PAYHERE_CONFIG.APP_ID}:${PAYHERE_CONFIG.APP_SECRET}`
  ).toString("base64");

  const res = await fetch(
    `${PAYHERE_CONFIG.API_BASE_URL}/merchant/v1/oauth/token`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    }
  );

  const data = await res.json().catch(() => ({}));

  if (!res.ok || !data.access_token) {
    throw new Error(
      `PayHere OAuth failed (${res.status}): ${
        data.error_description || data.error || "no access token"
      }`
    );
  }

  const expiresIn = Number(data.expires_in) || 600;
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + Math.max(60, expiresIn - 60) * 1000,
  };

  return tokenCache.token;
};

// Ask PayHere Retrieval API for a successful payment with this order_id
const fetchPayHerePayment = async (orderId) => {
  const token = await getPayHereAccessToken();

  const res = await fetch(
    `${PAYHERE_CONFIG.API_BASE_URL}/merchant/v1/payment/search?order_id=${encodeURIComponent(
      orderId
    )}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  const data = await res.json().catch(() => ({}));

  if (!res.ok || !Array.isArray(data.data)) {
    return null;
  }

  return (
    data.data.find(
      (item) =>
        String(item.order_id) === String(orderId) &&
        String(item.status || "").toUpperCase() === "RECEIVED"
    ) || null
  );
};

// Confirm a pending payment directly with PayHere.
// This works on localhost where PayHere's notify callback cannot reach the server.
const verifyPaymentWithPayHere = async (orderId) => {
  if (!isRetrievalConfigured()) return null;

  const found = await fetchPayHerePayment(orderId);
  if (!found) return null;

  const rawAmount = found.amount ?? found.amount_detail?.gross;
  const amount = Number(rawAmount);

  return await settlePayment({
    order_id: orderId,
    payhere_amount: Number.isFinite(amount) ? amount.toFixed(2) : undefined,
    payhere_currency: found.currency || found.amount_detail?.currency,
    status_code: "2",
    payment_id:
      found.payment_id !== undefined && found.payment_id !== null
        ? String(found.payment_id)
        : undefined,
    status_message: found.status,
    method: found.payment_method?.method,
  });
};

// @desc    Get PayHere checkout data for a donation
// @route   POST /api/payments/params
// @access  Private (logged-in users)
exports.getPaymentParams = async (req, res) => {
  try {
    const { campaignId, amount, donorName, donorEmail } = req.body;

    if (!campaignId || !mongoose.Types.ObjectId.isValid(campaignId)) {
      return res.status(400).json({ message: "Please provide a valid campaign ID" });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Please provide a valid donation amount" });
    }

    if (!isPayHereConfigured()) {
      return res.status(503).json({
        message:
          "Payment gateway is not configured. Add PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET to backend/.env.",
      });
    }

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return res.status(404).json({ message: "Campaign not found" });
    }

    if (campaign.status !== "active") {
      return res.status(400).json({ message: "This campaign is not open for donations" });
    }

    const orderId = `DONATION_${Date.now()}_${crypto
      .randomBytes(4)
      .toString("hex")
      .toUpperCase()}`;
    const currency = campaign.currency || "LKR";
    const formattedAmount = numericAmount.toFixed(2);
    const name = donorName || req.user.name || "Anonymous";
    const email = donorEmail || req.user.email || "donor@example.com";
    const phone =
      campaign.orgPhoneNumber || req.user.phoneNumber || "0771234567";
    const hash = generateHash(orderId, formattedAmount, currency);

    await Payment.create({
      orderId,
      campaign: campaign._id,
      user: req.user.id,
      amount: numericAmount,
      currency,
      donorName: name,
      donorEmail: email,
      donorPhone: phone,
    });

    const baseUrl = getBaseUrl(req);

    res.status(200).json({
      merchant_id: PAYHERE_CONFIG.MERCHANT_ID,
      order_id: orderId,
      items: `Donation for ${campaign.title}`,
      amount: formattedAmount,
      currency: currency,
      hash: hash,
      custom_1: campaignId, // PayHere sends this back in the notify callback
      first_name: name,
      last_name: "Donor",
      email: email,
      phone: phone,
      address: "N/A",
      city: "Colombo",
      country: "Sri Lanka",
      sandbox: PAYHERE_CONFIG.IS_SANDBOX,
      checkout_url: `${baseUrl}/api/payments/checkout/${orderId}`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Hosted checkout page that forwards the donor to PayHere
// @route   GET /api/payments/checkout/:orderId
// @access  Public (order ID is random and unguessable)
exports.renderCheckout = async (req, res) => {
  try {
    const payment = await Payment.findOne({ orderId: req.params.orderId }).populate(
      "campaign"
    );

    if (!payment || !payment.campaign) {
      return sendPage(res, "Payment not found", "This payment link is invalid or expired.");
    }

    if (payment.status === "success") {
      return sendPage(res, "Payment complete", "This donation is already paid. You can close this window and return to the app.");
    }

    if (payment.status !== "pending") {
      return sendPage(res, "Payment closed", `This payment is ${payment.status}. You can close this window and start a new donation from the app.`);
    }

    if (!isPayHereConfigured()) {
      return sendPage(res, "Payment gateway not configured", "Please ask the site admin to add the PayHere keys to backend/.env.");
    }

    const campaign = payment.campaign;
    const baseUrl = getBaseUrl(req);
    const amount = Number(payment.amount).toFixed(2);
    const currency = payment.currency || campaign.currency || "LKR";
    const hash = generateHash(payment.orderId, amount, currency);

    const fields = {
      merchant_id: PAYHERE_CONFIG.MERCHANT_ID,
      return_url: `${baseUrl}/api/payments/return`,
      cancel_url: `${baseUrl}/api/payments/cancel`,
      notify_url: process.env.PAYHERE_NOTIFY_URL || `${baseUrl}/api/payments/notify`,
      order_id: payment.orderId,
      items: `Donation for ${campaign.title}`,
      currency,
      amount,
      hash,
      first_name: payment.donorName || "Anonymous",
      last_name: "Donor",
      email: payment.donorEmail || "donor@example.com",
      phone: payment.donorPhone || "0771234567",
      address: "N/A",
      city: "Colombo",
      country: "Sri Lanka",
      custom_1: campaign._id.toString(),
    };

    const inputs = Object.entries(fields)
      .map(
        ([key, value]) =>
          `<input type="hidden" name="${escapeHtml(key)}" value="${escapeHtml(value)}" />`
      )
      .join("\n      ");

    const action = PAYHERE_CONFIG.IS_SANDBOX
      ? CHECKOUT_SANDBOX_URL
      : CHECKOUT_LIVE_URL;

    res.type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Redirecting to PayHere...</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #FFF8F0; color: #1A1C1E; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; }
    p { font-size: 16px; }
  </style>
</head>
<body>
  <p>Redirecting to PayHere...</p>
  <form id="payhere-form" method="post" action="${escapeHtml(action)}">
      ${inputs}
      <button type="submit">Pay with PayHere</button>
  </form>
  <script>
    document.getElementById("payhere-form").submit();
  </script>
</body>
</html>`);
  } catch (error) {
    console.error("PayHere Checkout Render Error:", error);
    sendPage(res, "Payment error", "Something went wrong while starting the payment. Please try again.");
  }
};

// @desc    PayHere server-to-server notify callback
// @route   POST /api/payments/notify
// @access  Public, verified with md5sig (PayHere cannot send a JWT)
exports.handleNotify = async (req, res) => {
  try {
    const body = req.body || {};

    if (!verifyMd5sig(body)) {
      console.warn("[PayHere] Notify with invalid signature rejected");
      return res.status(400).send("Invalid signature");
    }

    await settlePayment(body);
    res.status(200).send("OK");
  } catch (error) {
    console.error("PayHere Notify Error:", error);
    res.status(500).send("Error");
  }
};

// @desc    Browser return URL after PayHere checkout
// @route   GET /api/payments/return
// @access  Public, verified with md5sig
exports.handleReturn = async (req, res) => {
  try {
    const params = req.query || {};
    const orderId = params.order_id ? String(params.order_id) : null;

    let payment = null;

    // Some callbacks include a signed payload; use it when present.
    if (verifyMd5sig(params)) {
      payment = await settlePayment(params);
    } else if (orderId && isRetrievalConfigured()) {
      // PayHere's browser return normally sends only ?order_id=...
      // Ask PayHere directly whether the payment was received.
      try {
        payment = await verifyPaymentWithPayHere(orderId);
      } catch (error) {
        console.warn("[PayHere] Retrieval check failed:", error.message);
      }
      if (!payment) {
        payment = await Payment.findOne({ orderId });
      }
    } else if (orderId) {
      payment = await Payment.findOne({ orderId });
    }

    if (payment && payment.status === "success") {
      return sendPage(
        res,
        "Payment successful",
        "Thank you for your donation! You can close this window and return to the app."
      );
    }

    if (payment && (payment.status === "failed" || payment.status === "cancelled")) {
      return sendPage(
        res,
        "Payment not completed",
        "Your payment was not completed. You can close this window and try again from the app."
      );
    }

    return sendPage(
      res,
      "Payment submitted",
      "Your payment is being confirmed. You can close this window, return to the app, and check your donation."
    );
  } catch (error) {
    console.error("PayHere Return Error:", error);
    sendPage(
      res,
      "Payment error",
      "Something went wrong while confirming the payment. Please open the app to check your donation."
    );
  }
};

// @desc    Browser cancel URL after PayHere checkout
// @route   GET /api/payments/cancel
// @access  Public
exports.handleCancel = async (req, res) => {
  try {
    const orderId = req.query.order_id;

    if (orderId) {
      await Payment.findOneAndUpdate(
        { orderId: String(orderId), status: "pending" },
        {
          $set: {
            status: "cancelled",
            statusMessage: "Donor cancelled the payment",
          },
        }
      );
    }

    sendPage(
      res,
      "Payment cancelled",
      "Your payment was cancelled. You can close this window and return to the app."
    );
  } catch (error) {
    console.error("PayHere Cancel Error:", error);
    sendPage(res, "Payment cancelled", "You can close this window and return to the app.");
  }
};

// @desc    Get the status of a payment started by the logged-in user
// @route   GET /api/payments/status/:orderId
// @access  Private
exports.getPaymentStatus = async (req, res) => {
  try {
    let payment = await Payment.findOne({ orderId: req.params.orderId }).populate(
      "campaign",
      "title collectedAmount targetAmount currency"
    );

    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment not found" });
    }

    if (
      payment.user.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ success: false, message: "Not authorized to view this payment" });
    }

    // If still pending and PayHere API keys exist, confirm it with PayHere now.
    if (payment.status === "pending" && isRetrievalConfigured()) {
      try {
        const synced = await verifyPaymentWithPayHere(payment.orderId);
        if (synced) {
          payment = await Payment.findById(payment._id).populate(
            "campaign",
            "title collectedAmount targetAmount currency"
          );
        }
      } catch (error) {
        console.warn("[PayHere] Status sync failed:", error.message);
      }
    }

    res.status(200).json({
      success: true,
      orderId: payment.orderId,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      campaign: payment.campaign,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
