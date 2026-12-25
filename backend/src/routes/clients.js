import express from 'express';
import { pool } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const SORT_COLUMNS = {
  company: 'company',
  monthly_value: 'monthly_value',
  created_at: 'created_at',
  status: 'status',
};

router.use(authenticate);

router.get('/stats', async (_req, res, next) => {
  try {
    const [summaryRes, revenueRes] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)::int AS total_clients,
          COUNT(*) FILTER (WHERE status = 'Active')::int AS active_clients,
          COUNT(*) FILTER (WHERE status = 'Onboarding')::int AS onboarding_clients,
          COALESCE(SUM(monthly_value) FILTER (WHERE status = 'Active'), 0)::int AS mrr
        FROM clients
      `),
      pool.query('SELECT month_label, revenue FROM monthly_revenue ORDER BY sort_order ASC'),
    ]);

    return res.json({
      summary: summaryRes.rows[0],
      revenueSeries: revenueRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const search = (req.query.search || '').toString().trim();
    const status = (req.query.status || 'All').toString();
    const sortBy = SORT_COLUMNS[req.query.sortBy] || 'created_at';
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(company ILIKE $${params.length} OR contact_name ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }
    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*)::int AS total FROM clients ${whereClause}`;
    const countRes = await pool.query(countQuery, params);
    const total = countRes.rows[0].total;

    const dataParams = [...params, limit, offset];
    const dataQuery = `
      SELECT id, company, contact_name, email, plan, status, monthly_value, created_at
      FROM clients
      ${whereClause}
      ORDER BY ${sortBy} ${order}
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
    `;
    const dataRes = await pool.query(dataQuery, dataParams);

    return res.json({
      clients: dataRes.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/export', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, company, contact_name, email, plan, status, monthly_value FROM clients ORDER BY id ASC'
    );

    const header = 'ID,Company,Contact Name,Email,Plan,Status,Monthly Value (USD)';
    const lines = rows.map((r) =>
      [r.id, r.company, r.contact_name, r.email, r.plan, r.status, r.monthly_value]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="clients-report.csv"');
    return res.send([header, ...lines].join('\n'));
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { company, contact_name, email, plan = 'Growth', status = 'Active', monthly_value = 0 } = req.body;
    if (!company?.trim() || !contact_name?.trim() || !email?.includes('@')) {
      return res.status(400).json({ error: 'Company, contact name, and valid email are required' });
    }

    const { rows } = await pool.query(
      `INSERT INTO clients (company, contact_name, email, plan, status, monthly_value)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [company.trim(), contact_name.trim(), email.trim().toLowerCase(), plan, status, Number(monthly_value) || 0]
    );

    return res.status(201).json({ client: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { company, contact_name, email, plan, status, monthly_value } = req.body;
    const { rows } = await pool.query(
      `UPDATE clients
       SET company = $1, contact_name = $2, email = $3, plan = $4, status = $5, monthly_value = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [company?.trim(), contact_name?.trim(), email?.trim().toLowerCase(), plan, status, Number(monthly_value) || 0, req.params.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: 'Client not found' });
    }
    return res.json({ client: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM clients WHERE id = $1', [req.params.id]);
    if (!rowCount) {
      return res.status(404).json({ error: 'Client not found' });
    }
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
