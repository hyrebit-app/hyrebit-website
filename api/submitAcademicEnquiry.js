/**
 * Vercel Serverless Function for HyreBit Academic Project Program Enquiries.
 *
 * - GET:  Returns non-secret runtime configuration (e.g., official WhatsApp number
 *         if configured via HYREBIT_WHATSAPP_NUMBER env var or Firestore app_settings/config).
 * - POST: Validates input, blocks honeypot spam, and forwards server-to-server
 *         to the configured HyreBit backend API (ACADEMIC_ENQUIRY_API_URL or
 *         Firestore app_settings/config.backend_api_url). Never returns a fake 200.
 */

const ALLOWED_PACKAGES = new Set([
  'Basic – ₹3,500',
  'Professional – ₹5,000',
  'Premium – ₹6,500',
]);
const ALLOWED_COURSES = new Set(['BCA', 'BSc CS', 'MCA', 'Other']);
const ALLOWED_DOMAINS = new Set([
  'Web Development',
  'Android App Development',
  'Flutter App Development',
  'AI / Machine Learning',
  'Data Analytics',
  'Other',
]);

async function fetchPublicConfigFromFirestore() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(
      'https://firestore.googleapis.com/v1/projects/hyrebit-app/databases/(default)/documents/app_settings/config',
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!resp.ok) return {};
    const doc = await resp.json();
    const fields = doc.fields || {};
    return {
      backendApiUrl: (fields.backend_api_url && fields.backend_api_url.stringValue) || '',
      whatsappNumber:
        (fields.academic_whatsapp_number && fields.academic_whatsapp_number.stringValue) ||
        (fields.support_whatsapp && fields.support_whatsapp.stringValue) ||
        '',
    };
  } catch (_) {
    return {};
  }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  if (req.method === 'GET') {
    const firestoreCfg = await fetchPublicConfigFromFirestore();
    const rawWa = (
      process.env.HYREBIT_WHATSAPP_NUMBER ||
      firestoreCfg.whatsappNumber ||
      '918590597705'
    ).replace(/\D/g, '');
    return res.status(200).json({
      whatsappNumber: rawWa,
      whatsappConfigured: rawWa.length >= 10,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (_) {
      return res.status(400).json({ error: 'Invalid JSON request payload.' });
    }
  }

  const {
    fullName,
    phone,
    email,
    collegeName,
    course,
    academicYear,
    preferredPackage,
    preferredDomain,
    message,
    website,
  } = body || {};

  // Honeypot spam protection
  if (website && String(website).trim().length > 0) {
    return res.status(400).json({ error: 'Spam protection triggered.' });
  }

  const cleanName = String(fullName || '').trim();
  const cleanPhone = String(phone || '').trim();
  const phoneDigits = cleanPhone.replace(/\D/g, '');
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCollege = String(collegeName || '').trim();
  const cleanCourse = String(course || '').trim();
  const cleanYear = String(academicYear || '').trim();
  const cleanPackage = String(preferredPackage || '').trim();
  const cleanDomain = String(preferredDomain || '').trim();
  const cleanMessage = String(message || '').trim().slice(0, 2000);

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (cleanCollege.length < 2) {
    return res.status(400).json({ error: 'Please enter your college name.' });
  }
  if (!ALLOWED_COURSES.has(cleanCourse)) {
    return res.status(400).json({ error: 'Please select a valid course.' });
  }
  if (cleanYear.length < 2) {
    return res.status(400).json({ error: 'Please enter your academic year.' });
  }
  if (!ALLOWED_PACKAGES.has(cleanPackage)) {
    return res.status(400).json({ error: 'Please select a valid project package.' });
  }
  if (!ALLOWED_DOMAINS.has(cleanDomain)) {
    return res.status(400).json({ error: 'Please select a valid project domain.' });
  }

  const firestoreCfg = await fetchPublicConfigFromFirestore();
  const explicitEndpoint = (process.env.ACADEMIC_ENQUIRY_API_URL || '').trim();
  const baseBackendUrl = (firestoreCfg.backendApiUrl || '').trim().replace(/\/+$/, '');
  const targetUrl = explicitEndpoint || (baseBackendUrl ? `${baseBackendUrl}/api/submitAcademicEnquiry` : '');

  if (!targetUrl) {
    return res.status(503).json({
      error: 'Enquiry backend endpoint is not configured yet. Please configure ACADEMIC_ENQUIRY_API_URL or backend_api_url in app_settings/config, or contact support@hyrebit.com.',
    });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const upstream = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        collegeName: cleanCollege,
        course: cleanCourse,
        academicYear: cleanYear,
        preferredPackage: cleanPackage,
        preferredDomain: cleanDomain,
        message: cleanMessage,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok || !data.success) {
      return res.status(upstream.status >= 400 ? upstream.status : 502).json({
        error: data.error || 'Failed to record your enquiry on the server. Please try again.',
      });
    }

    return res.status(200).json(data);
  } catch (err) {
    console.error('Upstream academic enquiry dispatch failed:', err);
    return res.status(502).json({
      error: 'Unable to reach the HyreBit enquiry server right now. Please try again or email support@hyrebit.com.',
    });
  }
};
