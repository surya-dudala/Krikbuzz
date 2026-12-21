-- Krikbuzz Live initial schema (MySQL 8 / InnoDB / utf8mb4)

CREATE TABLE IF NOT EXISTS users (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(100) NOT NULL,
  role          ENUM('fan', 'admin') NOT NULL DEFAULT 'fan',
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS matches (
  id             VARCHAR(64) NOT NULL,
  title          VARCHAR(150) NOT NULL,
  team_a         VARCHAR(100) NOT NULL,
  team_b         VARCHAR(100) NOT NULL,
  status         ENUM('live', 'paused', 'completed') NOT NULL DEFAULT 'live',
  script_index   INT NOT NULL DEFAULT 0,
  cycle          INT NOT NULL DEFAULT 1,
  innings        TINYINT UNSIGNED NOT NULL DEFAULT 1,
  delivery_index INT NOT NULL DEFAULT 0,
  current_seq    BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT chk_matches_innings CHECK (innings IN (1, 2)),
  CONSTRAINT chk_matches_script  CHECK (script_index BETWEEN 0 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS balls (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  match_id          VARCHAR(64) NOT NULL,
  seq               BIGINT UNSIGNED NOT NULL,
  cycle             INT NOT NULL,
  innings           TINYINT UNSIGNED NOT NULL,
  over_num          TINYINT UNSIGNED NOT NULL,
  ball_in_over      TINYINT UNSIGNED NOT NULL,
  delivery_index    INT NOT NULL,
  is_legal          BOOLEAN NOT NULL,
  batsman           VARCHAR(100) NOT NULL,
  non_striker       VARCHAR(100) NOT NULL,
  bowler            VARCHAR(100) NOT NULL,
  batting_team      VARCHAR(100) NOT NULL,
  bowling_team      VARCHAR(100) NOT NULL,
  runs_bat          TINYINT UNSIGNED NOT NULL DEFAULT 0,
  runs_extra        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  extra_type        ENUM('wide', 'noball', 'bye', 'legbye') NULL,
  total_runs        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_wicket         BOOLEAN NOT NULL DEFAULT FALSE,
  wicket_type       VARCHAR(40) NULL,
  dismissed_batsman VARCHAR(100) NULL,
  commentary        VARCHAR(200) NOT NULL,
  commentary_source ENUM('ai', 'template') NOT NULL DEFAULT 'template',
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_balls_match_seq (match_id, seq),
  KEY idx_balls_match_cycle_innings_over (match_id, cycle, innings, over_num),
  KEY idx_balls_created_at (created_at),
  CONSTRAINT fk_balls_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
  CONSTRAINT chk_balls_innings CHECK (innings IN (1, 2)),
  CONSTRAINT chk_balls_over CHECK (over_num BETWEEN 1 AND 20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS commentary_cache (
  script_index   INT NOT NULL,
  innings        TINYINT UNSIGNED NOT NULL,
  delivery_index INT NOT NULL,
  text           VARCHAR(160) NOT NULL,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (script_index, innings, delivery_index),
  CONSTRAINT chk_cc_innings CHECK (innings IN (1, 2)),
  CONSTRAINT chk_cc_script  CHECK (script_index BETWEEN 0 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS predictions (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  match_id    VARCHAR(64) NOT NULL,
  cycle       INT NOT NULL,
  innings     TINYINT UNSIGNED NOT NULL,
  over_num    TINYINT UNSIGNED NOT NULL,
  bucket      ENUM('0-5', '6-10', '11+') NOT NULL,
  actual_runs SMALLINT NULL,
  points      TINYINT UNSIGNED NULL,
  status      ENUM('pending', 'scored', 'void') NOT NULL DEFAULT 'pending',
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  scored_at   DATETIME(3) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_predictions_once (user_id, match_id, cycle, innings, over_num),
  KEY idx_predictions_pending (match_id, cycle, innings, over_num, status),
  KEY idx_predictions_leaderboard (match_id, user_id, points),
  CONSTRAINT fk_predictions_user  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_predictions_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
  CONSTRAINT chk_pred_innings CHECK (innings IN (1, 2)),
  CONSTRAINT chk_pred_over CHECK (over_num BETWEEN 1 AND 20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS chat_messages (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  match_id   VARCHAR(64) NOT NULL,
  user_id    BIGINT UNSIGNED NOT NULL,
  user_name  VARCHAR(100) NOT NULL,
  text       VARCHAR(300) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_chat_match_created (match_id, created_at),
  CONSTRAINT fk_chat_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_user  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
