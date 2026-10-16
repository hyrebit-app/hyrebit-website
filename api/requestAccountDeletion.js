module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {}
  }

  const { email, phone, name } = body || {};
  if (!email || !phone) {
    return res.status(400).json({ error: 'Email and phone number are required' });
  }

  const requestId = 'REQ-HYRE-' + Math.floor(100000 + Math.random() * 900000);
  return res.status(200).json({
    success: true,
    requestId: requestId,
    message: 'Your account deletion request has been registered.'
  });
};
