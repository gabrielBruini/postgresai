-- Tabelas de teste para o PostgresAI

CREATE TABLE IF NOT EXISTS users (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL,
  status     VARCHAR(20)  NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(200) NOT NULL,
  price       NUMERIC(10, 2) NOT NULL,
  category    VARCHAR(50),
  stock       INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  total       NUMERIC(10, 2) NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity   INTEGER NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL
);

-- Dados de exemplo
INSERT INTO users (name, email, status) SELECT
  'User ' || g, 'user' || g || '@example.com',
  CASE WHEN g % 5 = 0 THEN 'inactive' ELSE 'active' END
FROM generate_series(1, 100) g
ON CONFLICT DO NOTHING;

INSERT INTO products (name, price, category, stock) SELECT
  'Product ' || g,
  (random() * 500 + 10)::NUMERIC(10,2),
  CASE (g % 4) WHEN 0 THEN 'electronics' WHEN 1 THEN 'clothing' WHEN 2 THEN 'food' ELSE 'books' END,
  (random() * 200)::INTEGER
FROM generate_series(1, 50) g
ON CONFLICT DO NOTHING;

INSERT INTO orders (user_id, total, status) SELECT
  (random() * 99 + 1)::INTEGER,
  (random() * 1000 + 20)::NUMERIC(10,2),
  CASE (g % 3) WHEN 0 THEN 'pending' WHEN 1 THEN 'shipped' ELSE 'delivered' END
FROM generate_series(1, 500) g
ON CONFLICT DO NOTHING;

INSERT INTO order_items (order_id, product_id, quantity, unit_price) SELECT
  (random() * 499 + 1)::INTEGER,
  (random() * 49 + 1)::INTEGER,
  (random() * 5 + 1)::INTEGER,
  (random() * 500 + 10)::NUMERIC(10,2)
FROM generate_series(1, 1000) g
ON CONFLICT DO NOTHING;
