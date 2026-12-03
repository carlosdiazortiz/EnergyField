# ⚡ EnergyField — Application Web & Mobile de Gestion d'Interventions et Devis

![CI Pipeline](https://shields.io)
![TypeScript](https://shields.io)
![React](https://shields.io)
![Node.js](https://shields.io)
![PostgreSQL](https://shields.io)
![Docker](https://shields.io)

**EnergyField** est une application métier full-stack conçue pour digitaliser le flux opérationnel d'une entreprise de services à l'énergie : de l'établissement du devis en bureau jusqu'à la sécurisation et la clôture de l'intervention par le technicien sur chantier.

---

## 🎯 Objectifs Fonctionnels

L'application repose sur une gestion stricte des rôles (**RBAC**) offrant deux interfaces dédiées :

1. **Espace Bureau (`CHARGE_AFFAIRES`) :**
   * Sélection des clients et consultation du catalogue de matériel électrique.
   * Création de devis avec calcul automatique des montants **HT / TTC**.
   * **Transaction SQL atomique :** la validation d'un devis enregistre les lignes d'articles et génère automatiquement une intervention planifiée pour le technicien terrain.

2. **Espace Mobile (`TECHNICIEN`) :**
   * Interface ergonomique *Mobile-First* listant les chantiers assignés.
   * **Checklist Sécurité Obligatoire :** blocage du démarrage de l'intervention tant que les prérequis sécurité (port des EPI, consignation électrique/VAT, balisage de zone) ne sont pas validés.
   * **Signature Client Tactile :** capture de la signature sur écran tactile (HTML5 Canvas) pour clôturer le bon d'intervention en temps réel.

---

## 🏗️ Architecture Technique

```text
energyfield/
├── .github/workflows/ci.yml   # Pipeline CI/CD (Compilation TS & Tests automatisés)
├── database/init.sql          # Schéma relationnel PostgreSQL & données initiales
├── backend/                   # API REST Node.js / Express / TypeScript + Vitest
├── frontend/                  # Application Web/Mobile React / Vite / TypeScript
└── docker-compose.yml         # Orchestration multi-conteneurs (DB, API, Web)
```

### Stack & Choix d'Ingénierie
* **Langage :** TypeScript (Front-end & Back-end) pour la robustesse et la maintenabilité du code.
* **Front-end :** React 18 avec Vite, architecture par composants modulaires.
* **Back-end :** Node.js & Express, requêtes SQL paramétrées (protection contre les injections SQL) et transactions (`BEGIN` / `COMMIT` / `ROLLBACK`).
* **Sécurité :** Authentification stateless par **JWT (JSON Web Token)** et hachage des mots de passe via **bcrypt**.
* **Base de données :** PostgreSQL 16 avec contraintes d'intégrité référentielle (`FOREIGN KEY`, `CHECK`).
* **Qualité & CI/CD :** Tests unitaires de la logique métier avec **Vitest**, exécutés automatiquement à chaque `push` via **GitHub Actions**.

---

## 🗄️ Modèle de Données (MCD / SQL)

La base de données s'articule autour de 6 tables relationnelles :
* `users` : Gestion des utilisateurs et de leurs habilitations (`ADMIN`, `CHARGE_AFFAIRES`, `TECHNICIEN`).
* `clients` : Référentiel des sites clients.
* `materials` : Catalogue des équipements électriques et tarification.
* `quotes` & `quote_items` : En-têtes et lignes détaillées des devis.
* `interventions` : Suivi terrain, état de la validation sécurité (`safety_checklist_done`) et preuve de signature client.

---

## 🚀 Installation & Démarrage Rapide (Docker)

### Prérequis
* **Docker** et **Docker Compose** installés sur votre poste.

### 1. Cloner le dépôt et lancer la stack
```bash
git clone https://github.com/carlosdiazortiz/EnergyField.git
cd energyfield
docker compose up -d --build
```

### 2. Accéder aux services
* **Application Web / Mobile :** [http://localhost:5173](http://localhost:5173)
* **API REST (Healthcheck) :** [http://localhost:3000/api/health](http://localhost:3000/api/health)
* **Base de données PostgreSQL :** `localhost:5432` (Base : `energyfield`)

### 3. Comptes de démonstration
L'écran de connexion intègre des boutons d'accès rapide en un clic pour tester les deux profils :
* **Chargée d'affaires :** `affaires@fauche-demo.fr` / `Password123!`
* **Technicien terrain :** `tech@fauche-demo.fr` / `Password123!`

---

## 🧪 Exécution des Tests Automatisés

Pour exécuter la suite de tests unitaires (calculs financiers HT/TTC et règles de blocage sécurité) à l'intérieur du conteneur API :

```bash
docker compose exec api npm test
```

---

## 📋 Méthodologie Agile

Le développement de ce projet a été piloté en méthode **Agile** avec un découpage en *User Stories* (gestion des rôles, chiffrage devis, contrôle sécurité chantier, signature mobile) suivies sur tableau Kanban (Trello).
