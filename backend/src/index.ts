import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('supabase')
    ? { rejectUnauthorized: false }
    : false,
});

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_for_dev';

// Typage TypeScript pour l'utilisateur authentifié
interface AuthRequest extends Request {
  user?: { id: number; role: string; email: string };
}

// Middleware de vérification du token JWT
export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Accès refusé : jeton manquant' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Jeton invalide ou expiré' });
    req.user = user as { id: number; role: string; email: string };
    next();
  });
};

// Route de connexion (Login)
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, role: user.role, email: user.email }
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur lors de la connexion' });
  }
});

// Route protégée : récupérer le catalogue matériel
app.get('/api/materials', authenticateToken, async (_req: AuthRequest, res: Response) => {
  const result = await pool.query('SELECT * FROM materials ORDER BY label ASC');
  res.json(result.rows);
});

// 1. Récupérer la liste des clients
app.get('/api/clients', authenticateToken, async (_req: AuthRequest, res: Response) => {
  const result = await pool.query('SELECT * FROM clients ORDER BY company_name ASC');
  res.json(result.rows);
});

// 2. Récupérer tous les devis avec le nom du client
app.get('/api/quotes', authenticateToken, async (_req: AuthRequest, res: Response) => {
  const result = await pool.query(`
    SELECT q.id, q.quote_number, q.status, q.total_ht, q.created_at, c.company_name
    FROM quotes q
    JOIN clients c ON q.client_id = c.id
    ORDER BY q.created_at DESC
  `);
  res.json(result.rows);
});

// 3. Créer un devis + ses lignes + planifier l'intervention (Transaction SQL)
app.post('/api/quotes', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { client_id, items } = req.body; // items: [{ material_id, quantity, unit_price }]
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Calcul du total HT
    const total_ht = items.reduce(
      (sum: number, item: any) => sum + item.quantity * item.unit_price,
      0
    );
    const quote_number = `DEV-${Date.now().toString().slice(-6)}`;

    // Insertion du devis
    const quoteRes = await client.query(
      `INSERT INTO quotes (quote_number, client_id, author_id, status, total_ht)
       VALUES ($1, $2, $3, 'ACCEPTE', $4) RETURNING id`,
      [quote_number, client_id, req.user?.id, total_ht]
    );
    const quoteId = quoteRes.rows[0].id;

    // Insertion des lignes de matériel
    for (const item of items) {
      await client.query(
        `INSERT INTO quote_items (quote_id, material_id, quantity, applied_unit_price)
         VALUES ($1, $2, $3, $4)`,
        [quoteId, item.material_id, item.quantity, item.unit_price]
      );
    }

    // Création automatique de l'intervention pour le technicien terrain (id=2 par défaut)
    await client.query(
      `INSERT INTO interventions (quote_id, technician_id, scheduled_date, status)
       VALUES ($1, (SELECT id FROM users WHERE role = 'TECHNICIEN' LIMIT 1), NOW() + INTERVAL '1 day', 'PLANIFIEE')`,
      [quoteId]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Devis créé et intervention planifiée', quote_number });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Erreur lors de la création du devis' });
  } finally {
    client.release();
  }
});

// 1. Récupérer les interventions planifiées avec les infos client et devis
app.get('/api/interventions', authenticateToken, async (_req: AuthRequest, res: Response) => {
  const result = await pool.query(`
    SELECT i.id, i.scheduled_date, i.safety_checklist_done, i.client_signature_url, i.status,
           q.quote_number, q.total_ht, c.company_name, c.address
    FROM interventions i
    JOIN quotes q ON i.quote_id = q.id
    JOIN clients c ON q.client_id = c.id
    ORDER BY i.id DESC
  `);
  res.json(result.rows);
});

// 2. Valider la checklist sécurité avant intervention
app.patch('/api/interventions/:id/safety', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  await pool.query(
    `UPDATE interventions SET safety_checklist_done = TRUE, status = 'EN_COURS' WHERE id = $1`,
    [id]
  );
  res.json({ message: 'Checklist sécurité validée, intervention démarrée' });
});

// 3. Clôturer l'intervention avec la signature client (image Base64)
app.patch('/api/interventions/:id/complete', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { signature } = req.body;

  if (!signature) return res.status(400).json({ error: 'Signature client obligatoire' });

  await pool.query(
    `UPDATE interventions SET client_signature_url = $1, status = 'TERMINEE' WHERE id = $2`,
    [signature, id]
  );
  res.json({ message: 'Intervention clôturée et signée avec succès' });
});


// Fonction pour garantir que les comptes de démo ont un hash bcrypt valide
async function seedDemoUsers() {
  try {
    const validHash = await bcrypt.hash('Password123!', 10);
    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES 
         ('affaires@fauche-demo.fr', $1, 'Sophie Martin (Chargée d''affaires)', 'CHARGE_AFFAIRES'),
         ('tech@fauche-demo.fr', $1, 'Lucas Bernard (Technicien)', 'TECHNICIEN')
       ON CONFLICT (email) DO UPDATE SET password_hash = $1`,
      [validHash]
    );
    console.log('Comptes de démonstration synchronisés avec succès.');
  } catch (err) {
    console.error('Erreur lors de la synchronisation des comptes :', err);
  }
}

// Remplacez l'ancien app.listen par ceci :
app.listen(3000, async () => {
  await seedDemoUsers();
  console.log('API EnergyField sécurisée sur le port 3000');
});

