const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const mongoose = require("mongoose");

// Test settings must be set before the app is loaded
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/pawrescue_test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret";
process.env.JWT_EXPIRE = process.env.JWT_EXPIRE || "1h";
process.env.ADMIN_SECRET = "test_admin_secret";
process.env.PAYHERE_MERCHANT_ID = "1234567";
process.env.PAYHERE_MERCHANT_SECRET = "test_merchant_secret";
process.env.PAYHERE_IS_SANDBOX = "true";

const app = require("../server");

const MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID;
const MERCHANT_SECRET = process.env.PAYHERE_MERCHANT_SECRET;
const ADMIN_SECRET = process.env.ADMIN_SECRET;
const suffix = Date.now();

let server;
let baseUrl;

const md5 = (value) =>
  crypto.createHash("md5").update(value).digest("hex").toUpperCase();

const sign = (orderId, amount, currency, statusCode) =>
  md5(
    `${MERCHANT_ID}${orderId}${amount}${currency}${statusCode}${md5(
      MERCHANT_SECRET
    )}`
  );

async function request(method, path, { token, body } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, text };
}

const state = {};

before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  process.env.PUBLIC_URL = baseUrl;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test("health endpoint reports API and database status", async () => {
  const res = await request("GET", "/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.data.status, "ok");
  assert.equal(res.data.database, "connected");
});

test("registers donor, owner and admin accounts", async () => {
  const donor = await request("POST", "/api/auth/register", {
    body: {
      name: "Donor One",
      username: `donor${suffix}`,
      email: `donor${suffix}@test.com`,
      phoneNumber: "0771234567",
      password: "secret123",
    },
  });
  assert.equal(donor.status, 201);
  assert.ok(donor.data.token);
  state.donorToken = donor.data.token;

  const owner = await request("POST", "/api/auth/register", {
    body: {
      name: "Owner One",
      username: `owner${suffix}`,
      email: `owner${suffix}@test.com`,
      phoneNumber: "0771234568",
      password: "secret123",
    },
  });
  assert.equal(owner.status, 201);
  state.ownerToken = owner.data.token;

  const admin = await request("POST", "/api/auth/register", {
    body: {
      name: "Admin One",
      username: `admin${suffix}`,
      email: `admin${suffix}@test.com`,
      phoneNumber: "0771234569",
      password: "secret123",
      role: "admin",
      secretKey: ADMIN_SECRET,
    },
  });
  assert.equal(admin.status, 201);
  assert.equal(admin.data.user.role, "admin");
  state.adminToken = admin.data.token;

  const badAdmin = await request("POST", "/api/auth/register", {
    body: {
      name: "Fake Admin",
      username: `fake${suffix}`,
      email: `fake${suffix}@test.com`,
      phoneNumber: "0771234570",
      password: "secret123",
      role: "admin",
      secretKey: "wrong-secret",
    },
  });
  assert.equal(badAdmin.status, 403);
});

test("creates a campaign and hides it until admin verifies it", async () => {
  const created = await request("POST", "/api/campaigns", {
    token: state.ownerToken,
    body: {
      title: "Help Max",
      description: "Surgery for Max",
      targetAmount: 1000,
      category: "Medical",
      orgPhoneNumber: "0771234567",
      verificationDocuments: ["data:text/plain;base64,aGk="],
      images: [],
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.data.status, "pending");
  state.campaignId = created.data.data._id;

  const guestView = await request("GET", `/api/campaigns/${state.campaignId}`);
  assert.equal(guestView.status, 404);

  const otherView = await request("GET", `/api/campaigns/${state.campaignId}`, {
    token: state.donorToken,
  });
  assert.equal(otherView.status, 404);

  const ownerView = await request("GET", `/api/campaigns/${state.campaignId}`, {
    token: state.ownerToken,
  });
  assert.equal(ownerView.status, 200);

  const verified = await request(
    "PUT",
    `/api/campaigns/${state.campaignId}/verify`,
    {
      token: state.adminToken,
      body: { status: "active", verificationNotes: "ok" },
    }
  );
  assert.equal(verified.status, 200);

  const publicView = await request("GET", `/api/campaigns/${state.campaignId}`);
  assert.equal(publicView.status, 200);
});

test("progress route is admin-only", async () => {
  const res = await request(
    "PUT",
    `/api/campaigns/${state.campaignId}/progress`,
    { token: state.donorToken, body: { amount: 100 } }
  );
  assert.equal(res.status, 403);
});

test("admin users endpoint is admin-only and hides passwords", async () => {
  const adminRes = await request("GET", "/api/auth/users", {
    token: state.adminToken,
  });
  assert.equal(adminRes.status, 200);
  assert.ok(adminRes.data.data.length >= 3);
  assert.ok(adminRes.data.data.every((user) => user.password === undefined));

  const donorRes = await request("GET", "/api/auth/users", {
    token: state.donorToken,
  });
  assert.equal(donorRes.status, 403);
});

test("payment params validates login, amount, campaign and PayHere config", async () => {
  const noAuth = await request("POST", "/api/payments/params", {
    body: { campaignId: state.campaignId, amount: 100 },
  });
  assert.equal(noAuth.status, 401);

  const negative = await request("POST", "/api/payments/params", {
    token: state.donorToken,
    body: { campaignId: state.campaignId, amount: -5 },
  });
  assert.equal(negative.status, 400);

  const badId = await request("POST", "/api/payments/params", {
    token: state.donorToken,
    body: { campaignId: "not-an-id", amount: 10 },
  });
  assert.equal(badId.status, 400);
});

test("payment params returns custom_1, checkout_url and a valid hash", async () => {
  const res = await request("POST", "/api/payments/params", {
    token: state.donorToken,
    body: { campaignId: state.campaignId, amount: 500 },
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.custom_1, state.campaignId);
  assert.ok(res.data.checkout_url.includes("/api/payments/checkout/"));
  assert.equal(res.data.sandbox, true);

  const expectedHash = md5(
    `${MERCHANT_ID}${res.data.order_id}${res.data.amount}${res.data.currency}${md5(
      MERCHANT_SECRET
    )}`
  );
  assert.equal(res.data.hash, expectedHash);
  state.order1 = res.data.order_id;

  const checkout = await fetch(res.data.checkout_url);
  const html = await checkout.text();
  assert.equal(checkout.status, 200);
  assert.ok(html.includes("https://sandbox.payhere.lk/pay/checkout"));
  assert.ok(html.includes(res.data.order_id));
});

test("notify credits the campaign once and rejects bad signatures", async () => {
  const amount = "500.00";
  const validSig = sign(state.order1, amount, "LKR", "2");
  const body = {
    merchant_id: MERCHANT_ID,
    order_id: state.order1,
    payhere_amount: amount,
    payhere_currency: "LKR",
    status_code: "2",
    md5sig: validSig,
    custom_1: state.campaignId,
    payment_id: "PAY1",
    status_message: "Success",
    method: "VISA",
  };

  const first = await request("POST", "/api/payments/notify", { body });
  assert.equal(first.status, 200);
  assert.equal(first.text, "OK");

  let campaign = await request("GET", `/api/campaigns/${state.campaignId}`, {
    token: state.donorToken,
  });
  assert.equal(campaign.data.data.collectedAmount, 500);

  // Duplicate callback must not double credit
  const second = await request("POST", "/api/payments/notify", { body });
  assert.equal(second.status, 200);
  campaign = await request("GET", `/api/campaigns/${state.campaignId}`, {
    token: state.donorToken,
  });
  assert.equal(campaign.data.data.collectedAmount, 500);

  const badSig = await request("POST", "/api/payments/notify", {
    body: { ...body, md5sig: "BADSIG" },
  });
  assert.equal(badSig.status, 400);

  const status = await request("GET", `/api/payments/status/${state.order1}`, {
    token: state.donorToken,
  });
  assert.equal(status.status, 200);
  assert.equal(status.data.status, "success");
  assert.equal(status.data.amount, 500);

  const otherStatus = await request(
    "GET",
    `/api/payments/status/${state.order1}`,
    { token: state.ownerToken }
  );
  assert.equal(otherStatus.status, 403);
});

test("browser return callback credits the campaign", async () => {
  const params = await request("POST", "/api/payments/params", {
    token: state.donorToken,
    body: { campaignId: state.campaignId, amount: 250 },
  });
  assert.equal(params.status, 200);
  const amount = Number(params.data.amount).toFixed(2);
  const sig = sign(params.data.order_id, amount, "LKR", "2");

  const res = await fetch(
    `${baseUrl}/api/payments/return?merchant_id=${MERCHANT_ID}&order_id=${encodeURIComponent(
      params.data.order_id
    )}&payhere_amount=${amount}&payhere_currency=LKR&status_code=2&md5sig=${sig}`
  );
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.ok(html.includes("Payment successful"));

  const campaign = await request("GET", `/api/campaigns/${state.campaignId}`, {
    token: state.donorToken,
  });
  assert.equal(campaign.data.data.collectedAmount, 750);
});

test("cancel callback marks payment cancelled and adds no money", async () => {
  const params = await request("POST", "/api/payments/params", {
    token: state.donorToken,
    body: { campaignId: state.campaignId, amount: 100 },
  });

  const res = await fetch(
    `${baseUrl}/api/payments/cancel?order_id=${encodeURIComponent(
      params.data.order_id
    )}`
  );
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.ok(html.includes("Payment cancelled"));

  const status = await request(
    "GET",
    `/api/payments/status/${params.data.order_id}`,
    { token: state.donorToken }
  );
  assert.equal(status.data.status, "cancelled");

  const campaign = await request("GET", `/api/campaigns/${state.campaignId}`, {
    token: state.donorToken,
  });
  assert.equal(campaign.data.data.collectedAmount, 750);
});

test("tampered amount is not credited", async () => {
  const params = await request("POST", "/api/payments/params", {
    token: state.donorToken,
    body: { campaignId: state.campaignId, amount: 100 },
  });
  const wrongAmount = "999.00";
  const sig = sign(params.data.order_id, wrongAmount, "LKR", "2");

  const res = await fetch(
    `${baseUrl}/api/payments/return?merchant_id=${MERCHANT_ID}&order_id=${encodeURIComponent(
      params.data.order_id
    )}&payhere_amount=${wrongAmount}&payhere_currency=LKR&status_code=2&md5sig=${sig}`
  );
  await res.text();

  const campaign = await request("GET", `/api/campaigns/${state.campaignId}`, {
    token: state.donorToken,
  });
  assert.equal(campaign.data.data.collectedAmount, 750);

  const status = await request(
    "GET",
    `/api/payments/status/${params.data.order_id}`,
    { token: state.donorToken }
  );
  assert.equal(status.data.status, "failed");
});

test("closed campaign rejects new donations", async () => {
  await request("PUT", `/api/campaigns/${state.campaignId}/verify`, {
    token: state.adminToken,
    body: { status: "closed" },
  });

  const res = await request("POST", "/api/payments/params", {
    token: state.donorToken,
    body: { campaignId: state.campaignId, amount: 100 },
  });
  assert.equal(res.status, 400);
});
