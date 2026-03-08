CREATE DATABASE IF NOT EXISTS mini_crm;
USE mini_crm;

CREATE TABLE IF NOT EXISTS leads (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  source VARCHAR(160) NOT NULL,
  status ENUM('new', 'contacted', 'converted') NOT NULL DEFAULT 'new',
  last_note TEXT NULL,
  next_follow_up DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
