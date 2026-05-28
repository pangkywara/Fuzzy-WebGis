USE map_db;

CREATE TABLE IF NOT EXISTS locations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    no INT COMMENT 'Sequential number of the place',
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    status VARCHAR(50) COMMENT 'open_hour',
    radius INT DEFAULT 0 COMMENT 'Radius in meters for religious places'
);

CREATE TABLE IF NOT EXISTS roads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    status ENUM('National Road', 'Provincial Road', 'Regency Road') NOT NULL,
    length DECIMAL(10, 2) NOT NULL COMMENT 'Length in meters',
    coordinates JSON NOT NULL COMMENT 'Array of LatLng points'
);

CREATE TABLE IF NOT EXISTS lands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    status ENUM('SHM', 'HGB', 'HGU', 'HP') NOT NULL,
    area DECIMAL(15, 2) NOT NULL COMMENT 'Area in square meters',
    coordinates JSON NOT NULL COMMENT 'Array of LatLng points for the polygon'
);

CREATE TABLE IF NOT EXISTS poor_households (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    head_name        VARCHAR(255) NOT NULL,
    family_count     INT NOT NULL DEFAULT 1,
    poverty_level    ENUM('Extreme', 'Miskin', 'Rentan') NOT NULL DEFAULT 'Miskin',
    latitude         DECIMAL(10, 8) NOT NULL,
    longitude        DECIMAL(11, 8) NOT NULL,
    notes            TEXT,
    penghasilan      INT NOT NULL DEFAULT 1500000,
    kondisi_rumah    TINYINT NOT NULL DEFAULT 5,
    kepemilikan_aset TINYINT NOT NULL DEFAULT 5
);

-- Migration helper for existing installations (MySQL 8.0 compatible).
-- Run manually on a live DB if poor_households already exists without these columns:
--   docker exec <db-container> mysql -uroot -p<password> map_db -e "
--   ALTER TABLE poor_households
--     ADD COLUMN penghasilan      INT NOT NULL DEFAULT 1500000,
--     ADD COLUMN kondisi_rumah    TINYINT NOT NULL DEFAULT 5,
--     ADD COLUMN kepemilikan_aset TINYINT NOT NULL DEFAULT 5;"

