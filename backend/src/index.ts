import express from 'express';
import cors from 'cors';
import { Pool } from 'pg';

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

app.get('/api/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: 'OK',
      message: 'API EnergyField connectée à PostgreSQL',
      db_time: result.rows[0].now,
    });
  } catch (error) {
    res.status(500).json({ status: 'ERROR', details: String(error) });
  }
});

app.listen(3000, () => {
  console.log('Serveur Backend démarré sur le port 3000');
});
