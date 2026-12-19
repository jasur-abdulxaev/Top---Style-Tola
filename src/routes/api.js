import express from 'express';
import { rateLimit } from '../middleware/rateLimit.js';
import { createLead, validateLead } from '../services/leads.js';

export const api = express.Router();

api.post('/leads', express.json({ limit: '16kb' }), rateLimit({ windowMs: 10 * 60_000, max: 10 }), async (req, res) => {
  // honeypot: боты заполняют скрытое поле
  if (req.body?.website) return res.json({ ok: true });
  const { data, error } = validateLead(req.body);
  if (error) return res.status(400).json({ ok: false, error });
  try {
    const lead = await createLead(data);
    return res.status(201).json({ ok: true, id: lead.id });
  } catch (e) {
    console.error('[leads] create failed:', e);
    return res.status(500).json({ ok: false, error: 'server_error' });
  }
});
