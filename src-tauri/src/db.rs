use crate::models::{ProfileRecord, ProfileRegistry};
use chrono::{Datelike, Local, NaiveDate};
use rusqlite::{params, Connection};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use uuid::Uuid;

pub struct AppState {
    pub data_dir: PathBuf,
    pub registry: Mutex<ProfileRegistry>,
    pub conn: Mutex<Connection>,
}

impl AppState {
    pub fn init(base_dir: PathBuf) -> Result<Self, String> {
        let data_dir = base_dir.join("FinWise");
        let profiles_dir = data_dir.join("profiles");
        fs::create_dir_all(&profiles_dir)
            .map_err(|e| format!("Falha ao criar pasta de dados: {e}"))?;

        let registry_path = data_dir.join("profiles.json");
        let mut registry = if registry_path.exists() {
            let raw = fs::read_to_string(&registry_path)
                .map_err(|e| format!("Erro lendo profiles.json: {e}"))?;
            serde_json::from_str::<ProfileRegistry>(&raw).unwrap_or_else(|_| default_registry())
        } else {
            default_registry()
        };

        if registry.profiles.is_empty() {
            registry = default_registry();
        }
        if !registry
            .profiles
            .iter()
            .any(|p| p.id == registry.active_profile_id)
        {
            registry.active_profile_id = registry.profiles[0].id.clone();
        }

        save_registry(&data_dir, &registry)?;

        let active = registry
            .profiles
            .iter()
            .find(|p| p.id == registry.active_profile_id)
            .cloned()
            .ok_or_else(|| "Nenhum perfil ativo encontrado".to_string())?;

        let db_path = profiles_dir.join(&active.db_filename);
        let conn = open_and_init_profile_db(&db_path, 0)?;

        Ok(Self {
            data_dir,
            registry: Mutex::new(registry),
            conn: Mutex::new(conn),
        })
    }

    pub fn profiles_dir(&self) -> PathBuf {
        self.data_dir.join("profiles")
    }
}

fn default_registry() -> ProfileRegistry {
    let id = Uuid::new_v4().to_string();
    let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    ProfileRegistry {
        active_profile_id: id.clone(),
        theme: "blackout".to_string(),
        onboarding_completed: false,
        profiles: vec![ProfileRecord {
            id,
            name: "Meu Perfil".to_string(),
            initials: "MP".to_string(),
            color: "#6C63B8".to_string(),
            avatar_pattern: "starburst".to_string(),
            password_salt: None,
            password_hash: None,
            db_filename: "meu_perfil.db".to_string(),
            created_at: now,
        }],
    }
}

pub fn save_registry(data_dir: &Path, registry: &ProfileRegistry) -> Result<(), String> {
    let path = data_dir.join("profiles.json");
    let json = serde_json::to_string_pretty(registry)
        .map_err(|e| format!("Erro serializando perfis: {e}"))?;
    fs::write(path, json).map_err(|e| format!("Erro gravando perfis: {e}"))
}

// Pure-Rust SHA-256 (FIPS 180-4) for salted profile password hashing (zero extra crate needed)
pub fn hash_password(password: &str, salt: &str) -> String {
    let input = format!("{salt}:{password}:finwise_v1");
    let digest = sha256(input.as_bytes());
    let mut hex = String::with_capacity(64);
    for b in digest {
        hex.push_str(&format!("{b:02x}"));
    }
    hex
}

pub fn verify_password(password: &str, salt: Option<&str>, expected_hash: Option<&str>) -> bool {
    match (salt, expected_hash) {
        (Some(s), Some(h)) if !h.is_empty() => hash_password(password, s) == h,
        _ => true,
    }
}

fn sha256(data: &[u8]) -> [u8; 32] {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];
    let bit_len = (data.len() as u64) * 8;
    let mut padded = data.to_vec();
    padded.push(0x80);
    while (padded.len() % 64) != 56 {
        padded.push(0);
    }
    padded.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in padded.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                chunk[i * 4],
                chunk[i * 4 + 1],
                chunk[i * 4 + 2],
                chunk[i * 4 + 3],
            ]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16].wrapping_add(s0).wrapping_add(w[i - 7]).wrapping_add(s1);
        }
        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let t1 = hh.wrapping_add(s1).wrapping_add(ch).wrapping_add(K[i]).wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let t2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }
    let mut out = [0u8; 32];
    for (i, word) in h.iter().enumerate() {
        out[i * 4..i * 4 + 4].copy_from_slice(&word.to_be_bytes());
    }
    out
}

pub fn make_initials(name: &str) -> String {
    let words: Vec<&str> = name.split_whitespace().filter(|w| !w.is_empty()).collect();
    match words.len() {
        0 => "FW".to_string(),
        1 => words[0].chars().take(2).collect::<String>().to_uppercase(),
        _ => {
            let a = words[0].chars().next().unwrap_or('F');
            let b = words[1].chars().next().unwrap_or('W');
            format!("{a}{b}").to_uppercase()
        }
    }
}

pub fn slugify_filename(name: &str) -> String {
    let slug: String = name
        .to_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '_' })
        .collect();
    let trimmed = slug.trim_matches('_');
    let base = if trimmed.is_empty() { "perfil" } else { trimmed };
    let suffix = &Uuid::new_v4().to_string()[..6];
    format!("{base}_{suffix}.db")
}

pub fn open_and_init_profile_db(
    db_path: &Path,
    initial_balance_cents: i64,
) -> Result<Connection, String> {
    let conn = Connection::open(db_path).map_err(|e| format!("Erro abrindo banco: {e}"))?;
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS accounts (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            account_type TEXT NOT NULL DEFAULT 'checking',
            initial_balance_cents INTEGER NOT NULL DEFAULT 0,
            color TEXT NOT NULL DEFAULT '#10B981',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS cards (
            id TEXT PRIMARY KEY,
            nickname TEXT NOT NULL,
            last4 TEXT,
            limit_cents INTEGER NOT NULL DEFAULT 0,
            closing_day INTEGER NOT NULL DEFAULT 5,
            due_day INTEGER NOT NULL DEFAULT 15,
            color TEXT NOT NULL DEFAULT '#6366F1',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS categories (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            kind TEXT NOT NULL DEFAULT 'expense',
            color TEXT NOT NULL DEFAULT '#6366F1',
            budget_limit_cents INTEGER NOT NULL DEFAULT 0,
            is_essential INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS transactions (
            id TEXT PRIMARY KEY,
            tx_type TEXT NOT NULL,
            amount_cents INTEGER NOT NULL,
            description TEXT NOT NULL,
            date TEXT NOT NULL,
            category_id TEXT,
            account_id TEXT,
            target_account_id TEXT,
            card_id TEXT,
            status TEXT NOT NULL DEFAULT 'paid',
            installment_group_id TEXT,
            installment_number INTEGER,
            installment_total INTEGER,
            is_recurring INTEGER NOT NULL DEFAULT 0,
            notes TEXT,
            service_icon TEXT,
            payment_method TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
            FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
            FOREIGN KEY (target_account_id) REFERENCES accounts(id) ON DELETE SET NULL,
            FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE SET NULL
        );

        CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date);
        CREATE INDEX IF NOT EXISTS idx_tx_type ON transactions(tx_type);
        CREATE INDEX IF NOT EXISTS idx_tx_card ON transactions(card_id);

        CREATE TABLE IF NOT EXISTS goals (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            target_cents INTEGER NOT NULL,
            current_cents INTEGER NOT NULL DEFAULT 0,
            deadline TEXT,
            color TEXT NOT NULL DEFAULT '#10B981',
            purpose TEXT NOT NULL DEFAULT 'Objetivo',
            institution TEXT,
            notes TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS goal_movements (
            id TEXT PRIMARY KEY,
            goal_id TEXT NOT NULL,
            kind TEXT NOT NULL,
            amount_cents INTEGER NOT NULL,
            date TEXT NOT NULL,
            note TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_goal_mov_goal ON goal_movements(goal_id);
        CREATE INDEX IF NOT EXISTS idx_goal_mov_date ON goal_movements(date);

        CREATE TABLE IF NOT EXISTS salaries (
            id TEXT PRIMARY KEY,
            source_name TEXT NOT NULL,
            role_label TEXT,
            amount_cents INTEGER NOT NULL,
            pay_day INTEGER NOT NULL DEFAULT 5,
            account_id TEXT,
            is_active INTEGER NOT NULL DEFAULT 1,
            started_at TEXT NOT NULL,
            ended_at TEXT,
            notes TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS profile_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        ",
    )
    .map_err(|e| format!("Erro criando tabelas: {e}"))?;

    // Safe migrations for existing DBs
    let _ = conn.execute("ALTER TABLE transactions ADD COLUMN service_icon TEXT", []);
    let _ = conn.execute("ALTER TABLE transactions ADD COLUMN payment_method TEXT", []);
    let _ = conn.execute("ALTER TABLE goals ADD COLUMN purpose TEXT NOT NULL DEFAULT 'Objetivo'", []);
    let _ = conn.execute("ALTER TABLE goals ADD COLUMN institution TEXT", []);
    let _ = conn.execute("ALTER TABLE goals ADD COLUMN notes TEXT", []);

    seed_default_structure(&conn, initial_balance_cents)?;
    Ok(conn)
}

fn seed_default_structure(conn: &Connection, initial_balance_cents: i64) -> Result<(), String> {
    // User-built budgets: default budget_limit_cents = 0 so the user chooses their own limits per area!
    let default_cats = [
        ("cat-moradia", "Moradia & Contas", "expense", "#6366F1", 0, 1),
        ("cat-alimentacao", "Alimentação & Mercado", "expense", "#10B981", 0, 1),
        ("cat-transporte", "Transporte & Mobilidade", "expense", "#F59E0B", 0, 1),
        ("cat-lazer", "Lazer & Restaurantes", "expense", "#8B5CF6", 0, 0),
        ("cat-assinaturas", "Assinaturas & Serviços", "expense", "#06B6D4", 0, 0),
        ("cat-saude", "Saúde & Farmácia", "expense", "#F43F5E", 0, 1),
        ("cat-compras", "Compras & Eletrônicos", "expense", "#EC4899", 0, 0),
        ("cat-educacao", "Educação & Cursos", "expense", "#3B82F6", 0, 1),
        ("cat-outros", "Outros", "expense", "#94A3B8", 0, 0),
        ("cat-salario", "Salário", "income", "#10B981", 0, 0),
        ("cat-freelance", "Freelance / Renda Extra", "income", "#34D399", 0, 0),
        ("cat-rendimentos", "Dividendos & Rendimentos", "income", "#06B6D4", 0, 0),
        ("cat-outros-ganhos", "Outros", "income", "#94A3B8", 0, 0),
    ];

    for (id, name, kind, color, budget, essential) in default_cats {
        conn.execute(
            "INSERT OR IGNORE INTO categories (id, name, kind, color, budget_limit_cents, is_essential)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![id, name, kind, color, budget, essential],
        )
        .map_err(|e| format!("Erro inserindo categoria padrão: {e}"))?;
    }

    let acc_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM accounts", [], |r| r.get(0))
        .unwrap_or(0);

    if acc_count == 0 {
        let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
        conn.execute(
            "INSERT INTO accounts (id, name, account_type, initial_balance_cents, color, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                "acc-principal",
                "Conta Principal",
                "checking",
                initial_balance_cents,
                "#10B981",
                now
            ],
        )
        .map_err(|e| format!("Erro criando conta inicial: {e}"))?;
    }

    Ok(())
}

pub fn seed_realistic_demo_data(conn: &Connection) -> Result<(), String> {
    let now_dt = Local::now();
    let cur_y = now_dt.year();
    let cur_m = now_dt.month();
    let now_str = now_dt.format("%Y-%m-%d %H:%M:%S").to_string();

    conn.execute_batch(
        "DELETE FROM transactions; DELETE FROM cards; DELETE FROM goal_movements; DELETE FROM goals; DELETE FROM salaries; DELETE FROM accounts;",
    )
    .map_err(|e| format!("Erro limpando dados para exemplo: {e}"))?;

    // Set sample category budgets when loading demo data
    let demo_budgets = [
        ("cat-moradia", 200_000),
        ("cat-alimentacao", 150_000),
        ("cat-transporte", 80_000),
        ("cat-lazer", 80_000),
        ("cat-assinaturas", 45_000),
        ("cat-compras", 90_000),
    ];
    for (cid, lim) in demo_budgets {
        let _ = conn.execute(
            "UPDATE categories SET budget_limit_cents = ?1 WHERE id = ?2",
            params![lim, cid],
        );
    }

    let accounts = [
        ("acc-principal", "Conta Principal", "checking", 240_000, "#10B981"),
        ("acc-reserva", "Reserva de Emergência", "savings", 510_000, "#6366F1"),
        ("acc-carteira", "Carteira (Espécie)", "cash", 40_000, "#F59E0B"),
    ];
    for (id, name, kind, init_bal, color) in accounts {
        conn.execute(
            "INSERT INTO accounts (id, name, account_type, initial_balance_cents, color, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![id, name, kind, init_bal, color, now_str],
        )
        .map_err(|e| format!("Erro criando conta demo: {e}"))?;
    }

    let cards = [
        ("card-nubank", "Nubank Principal", "4821", 1_000_000, 5, 18, "#7C3AED"),
        ("card-inter", "Inter Viagens", "9012", 800_000, 24, 5, "#1E293B"),
    ];
    for (id, nick, last4, lim, close_d, due_d, col) in cards {
        conn.execute(
            "INSERT INTO cards (id, nickname, last4, limit_cents, closing_day, due_day, color, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![id, nick, last4, lim, close_d, due_d, col, now_str],
        )
        .map_err(|e| format!("Erro criando cartão demo: {e}"))?;
    }

    // Seed fixed salary example
    let salary_start = format!("{cur_y:04}-{cur_m:02}-01");
    conn.execute(
        "INSERT INTO salaries (id, source_name, role_label, amount_cents, pay_day, account_id, is_active, started_at, ended_at, notes, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, NULL, ?8, ?9)",
        params![
            "sal-principal",
            "Tech Brasil Ltda",
            "Salário CLT",
            740_000,
            5,
            "acc-principal",
            salary_start,
            "Pagamento mensal fixo líquido",
            now_str
        ],
    )
    .map_err(|e| format!("Erro criando salário demo: {e}"))?;

    let goals = [
        ("goal-reserva", "Reserva de Emergência (6 meses)", 2_500_000, 1_850_000, Some("2027-06-30"), "#10B981", "Reserva", Some("Caixinha Nubank 100% CDI"), Some("Segurança financeira para imprevistos")),
        ("goal-viagem", "Viagem Internacional 2027", 1_500_000, 620_000, Some("2027-11-15"), "#6366F1", "Viagem", Some("CDB Liquidez Diária Inter"), Some("Passagens e hospedagem de férias")),
        ("goal-setup", "Upgrade Workstation & Compras", 800_000, 480_000, Some("2027-04-01"), "#8B5CF6", "Compras", Some("Tesouro Selic"), Some("Monitor, cadeira e acessórios")),
    ];
    for (id, name, target, curr, deadline, col, purpose, inst, note) in goals {
        conn.execute(
            "INSERT INTO goals (id, name, target_cents, current_cents, deadline, color, purpose, institution, notes, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![id, name, target, curr, deadline, col, purpose, inst, note, now_str],
        )
        .map_err(|e| format!("Erro criando caixinha demo: {e}"))?;
    }

    let mov_date = format!("{cur_y:04}-{cur_m:02}-10");
    let demo_movs = [
        ("goal-reserva", "deposit", 150_000, "Aporte mensal da reserva"),
        ("goal-viagem", "deposit", 80_000, "Reserva para passagens"),
        ("goal-setup", "deposit", 60_000, "Economia para upgrade"),
    ];
    for (gid, kind, amt, note) in demo_movs {
        conn.execute(
            "INSERT INTO goal_movements (id, goal_id, kind, amount_cents, date, note, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![Uuid::new_v4().to_string(), gid, kind, amt, mov_date, note, now_str],
        )
        .map_err(|e| format!("Erro criando movimento demo da caixinha: {e}"))?;
    }

    for offset in (0..6).rev() {
        let (y, m) = shift_year_month(cur_y, cur_m, -(offset as i32));
        let is_current = offset == 0;

        let salary = 740_000;
        let freelance = match offset {
            0 => 150_000,
            1 => 110_000,
            2 => 180_000,
            3 => 90_000,
            4 => 140_000,
            _ => 80_000,
        };
        let market = 82_000 + ((5 - offset) as i64 * 2_000);
        let leisure = 54_000 + ((offset % 3) as i64 * 12_000);
        let transport = 42_000 + ((offset % 2) as i64 * 6_650);

        let entries: Vec<(&str, i64, &str, u32, &str, Option<&str>, Option<&str>, &str, bool, Option<&str>, Option<&str>, Option<&str>)> = vec![
            ("income", salary, "Salário Mensal", 5, "cat-salario", Some("acc-principal"), None, "paid", true, Some("Pagamento mensal CLT"), None, Some("transfer")),
            ("income", freelance, "Freelance — Projeto Web", 12, "cat-freelance", Some("acc-principal"), None, "paid", false, Some("Entrega sprint de design"), None, Some("pix")),
            ("expense", 165_000, "Aluguel + Condomínio", 10, "cat-moradia", Some("acc-principal"), None, "paid", true, Some("Apartamento"), None, Some("pix")),
            ("expense", 11_990, "Internet Fibra 500MB", 20, "cat-assinaturas", Some("acc-principal"), None, if is_current { "pending" } else { "paid" }, true, None, None, Some("boleto")),
            ("expense", market, "Supermercado & Feira", 14, "cat-alimentacao", None, Some("card-nubank"), "paid", false, Some("Compras da semana"), None, Some("credit")),
            ("expense", transport, "Uber — Corridas do mês", 13, "cat-transporte", None, Some("card-nubank"), "paid", false, None, Some("uber"), Some("credit")),
            ("expense", 11_000, "Claude Pro — Assinatura IA", 6, "cat-assinaturas", None, Some("card-inter"), "paid", true, Some("Plano mensal de produtividade"), Some("claude"), Some("credit")),
            ("expense", 5_590, "Netflix Padrão", 7, "cat-assinaturas", None, Some("card-inter"), "paid", true, None, Some("netflix"), Some("credit")),
            ("expense", 2_490, "Discord Nitro", 8, "cat-assinaturas", None, Some("card-inter"), "paid", true, None, Some("discord"), Some("credit")),
            ("expense", 1_990, "Amazon Prime", 9, "cat-assinaturas", None, Some("card-nubank"), "paid", true, Some("Frete grátis + Prime Video"), Some("amazon"), Some("credit")),
            ("expense", leisure, "iFood & Restaurantes", 11, "cat-lazer", None, Some("card-inter"), if is_current { "pending" } else { "paid" }, false, Some("Jantar de sexta"), Some("ifood"), Some("pix")),
        ];

        for (tx_type, amt, desc, day, cat_id, acc_id, card_id, status, rec, notes, svc, pay_m) in entries {
            let safe_day = day.min(days_in_month(y, m));
            let date_str = format!("{y:04}-{m:02}-{safe_day:02}");
            conn.execute(
                "INSERT INTO transactions (id, tx_type, amount_cents, description, date, category_id, account_id, card_id, status, is_recurring, notes, service_icon, payment_method, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)",
                params![
                    Uuid::new_v4().to_string(),
                    tx_type,
                    amt,
                    desc,
                    date_str,
                    cat_id,
                    acc_id,
                    card_id,
                    status,
                    if rec { 1 } else { 0 },
                    notes,
                    svc,
                    pay_m,
                    now_str
                ],
            )
            .map_err(|e| format!("Erro inserindo transação demo: {e}"))?;
        }
    }

    // 6x installment on Mercado Livre
    let group_id = Uuid::new_v4().to_string();
    for i in 1..=6 {
        let (y, m) = shift_year_month(cur_y, cur_m, i - 2);
        let date_str = format!("{y:04}-{m:02}-08");
        let status = if i == 1 { "paid" } else { "pending" };
        conn.execute(
            "INSERT INTO transactions (id, tx_type, amount_cents, description, date, category_id, card_id, status, installment_group_id, installment_number, installment_total, is_recurring, notes, service_icon, payment_method, created_at)
             VALUES (?1, 'expense', 41650, 'Mercado Livre — Monitor 27\" 4K', ?2, 'cat-compras', 'card-nubank', ?3, ?4, ?5, 6, 0, 'Compra parcelada sem juros', 'mercadolivre', 'credit', ?6)",
            params![Uuid::new_v4().to_string(), date_str, status, group_id, i, now_str],
        )
        .map_err(|e| format!("Erro inserindo parcela demo: {e}"))?;
    }

    let transfer_date = format!("{cur_y:04}-{cur_m:02}-10");
    conn.execute(
        "INSERT INTO transactions (id, tx_type, amount_cents, description, date, account_id, target_account_id, status, is_recurring, notes, payment_method, created_at)
         VALUES (?1, 'transfer', 150000, 'Aporte Reserva de Emergência', ?2, 'acc-principal', 'acc-reserva', 'paid', 0, 'Meta mensal de reserva', 'transfer', ?3)",
        params![Uuid::new_v4().to_string(), transfer_date, now_str],
    )
    .map_err(|e| format!("Erro inserindo transferência demo: {e}"))?;

    Ok(())
}

pub fn shift_year_month(year: i32, month: u32, delta_months: i32) -> (i32, u32) {
    let total = year * 12 + (month as i32 - 1) + delta_months;
    let new_y = total.div_euclid(12);
    let new_m = (total.rem_euclid(12) + 1) as u32;
    (new_y, new_m)
}

pub fn days_in_month(year: i32, month: u32) -> u32 {
    let (ny, nm) = shift_year_month(year, month, 1);
    let first_next = NaiveDate::from_ymd_opt(ny, nm, 1).unwrap();
    first_next.pred_opt().unwrap().day()
}

pub fn month_short_pt(month: u32) -> &'static str {
    match month {
        1 => "Jan",
        2 => "Fev",
        3 => "Mar",
        4 => "Abr",
        5 => "Mai",
        6 => "Jun",
        7 => "Jul",
        8 => "Ago",
        9 => "Set",
        10 => "Out",
        11 => "Nov",
        12 => "Dez",
        _ => "---",
    }
}

pub fn compute_db_total_balance(conn: &Connection) -> (i64, i64) {
    let acc_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM accounts", [], |r| r.get(0))
        .unwrap_or(0);
    let init_sum: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(initial_balance_cents), 0) FROM accounts",
            [],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let inc_sum: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'income' AND status = 'paid'",
            [],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let exp_sum: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'expense' AND status = 'paid'",
            [],
            |r| r.get(0),
        )
        .unwrap_or(0);
    (acc_count, init_sum + inc_sum - exp_sum)
}
