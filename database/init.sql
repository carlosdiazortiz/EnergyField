-- 1. Utilisateurs et rôles (Sécurité)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('ADMIN', 'CHARGE_AFFAIRES', 'TECHNICIEN')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Clients & Sites d'intervention
CREATE TABLE clients (
    id SERIAL PRIMARY KEY,
    company_name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    contact_email VARCHAR(150)
);

-- 3. Catalogue matériel (Gestion des achats/ventes)
CREATE TABLE materials (
    id SERIAL PRIMARY KEY,
    reference VARCHAR(50) UNIQUE NOT NULL,
    label VARCHAR(200) NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT DEFAULT 0
);

-- 4. Devis
CREATE TABLE quotes (
    id SERIAL PRIMARY KEY,
    quote_number VARCHAR(30) UNIQUE NOT NULL,
    client_id INT REFERENCES clients(id) ON DELETE RESTRICT,
    author_id INT REFERENCES users(id),
    status VARCHAR(20) CHECK (status IN ('BROUILLON', 'ENVOYE', 'ACCEPTE', 'REFUSE')) DEFAULT 'BROUILLON',
    total_ht DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Lignes de devis (Table de liaison)
CREATE TABLE quote_items (
    id SERIAL PRIMARY KEY,
    quote_id INT REFERENCES quotes(id) ON DELETE CASCADE,
    material_id INT REFERENCES materials(id),
    quantity INT NOT NULL CHECK (quantity > 0),
    applied_unit_price DECIMAL(10, 2) NOT NULL
);

-- 6. Interventions terrain (Mobile & Sécurité)
CREATE TABLE interventions (
    id SERIAL PRIMARY KEY,
    quote_id INT REFERENCES quotes(id),
    technician_id INT REFERENCES users(id),
    scheduled_date TIMESTAMP NOT NULL,
    safety_checklist_done BOOLEAN DEFAULT FALSE, -- Point clé sécurité chantier
    client_signature_url TEXT,
    status VARCHAR(20) CHECK (status IN ('PLANIFIEE', 'EN_COURS', 'TERMINEE')) DEFAULT 'PLANIFIEE'
);

-- Données de test (le mot de passe haché correspond à "Password123!")
INSERT INTO users (email, password_hash, full_name, role) VALUES
('affaires@fauche-demo.fr', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'Sophie Martin (Chargée d''affaires)', 'CHARGE_AFFAIRES'),
('tech@fauche-demo.fr', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'Lucas Bernard (Technicien)', 'TECHNICIEN');

INSERT INTO clients (company_name, address, contact_email) VALUES
('Usine Agroalimentaire Occitanie', 'Zone Industrielle Nord, 82000 Montauban', 'maintenance@agro-occitanie.fr'),
('Centre Logistique Tarn-et-Garonne', '45 Avenue de l''Europe, 82000 Montauban', 'direction@logistique82.fr');

INSERT INTO materials (reference, label, unit_price, stock_quantity) VALUES
('DISJ-32A', 'Disjoncteur différentiel 32A Tetra', 145.50, 25),
('CAB-5G16', 'Câble électrique R2V 5G16mm² (au mètre)', 12.80, 500),
('ARM-TGBT', 'Armoire électrique industrielle TGBT', 1890.00, 4);
