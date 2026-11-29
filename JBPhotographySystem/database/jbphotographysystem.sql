-- =====================================================================
-- JB Photography System - MySQL schema
-- Generated from the team ERD and the JPA entities in /backend.
-- Not a dump: it contains no data. DataSeeder creates the default admin,
-- sample time slots and sample packages on first start.
-- Change the database name below if your application.properties uses another.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS jbphotographysystem
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE jbphotographysystem;

-- ---------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
    admin_id       INT           NOT NULL AUTO_INCREMENT,
    full_name      VARCHAR(100)  NOT NULL,
    username       VARCHAR(50)   NOT NULL,
    password_hash  VARCHAR(255)  NOT NULL,
    email          VARCHAR(100)  NOT NULL,
    created_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (admin_id),
    UNIQUE KEY uk_admins_username (username)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Services: shared parent row for bookings, print orders and quotations
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
    service_id      INT           NOT NULL AUTO_INCREMENT,
    service_type    ENUM('BOOKING','PRINT_ORDER','QUOTATION') NOT NULL,
    client_name     VARCHAR(100)  NOT NULL,
    contact_number  VARCHAR(20)   NOT NULL,
    remarks         VARCHAR(255)  NULL,
    handled_by      INT           NULL,
    created_at      DATETIME(6)   NOT NULL,
    PRIMARY KEY (service_id),
    CONSTRAINT fk_services_handled_by
        FOREIGN KEY (handled_by) REFERENCES admins (admin_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Photography bookings
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS time_slots (
    slot_id     INT   NOT NULL AUTO_INCREMENT,
    slot_date   DATE  NOT NULL,
    start_time  TIME  NOT NULL,
    end_time    TIME  NOT NULL,
    status      ENUM('OPEN','HELD','BOOKED','BLOCKED') NOT NULL DEFAULT 'OPEN',
    PRIMARY KEY (slot_id),
    UNIQUE KEY uk_time_slots_date_start (slot_date, start_time)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
    booking_id      INT           NOT NULL AUTO_INCREMENT,
    service_id      INT           NOT NULL,
    reference_code  VARCHAR(20)   NOT NULL,
    booking_type    ENUM('SCHOOL_EVENT','STUDIO_SESSION') NOT NULL,
    venue_details   VARCHAR(255)  NULL,
    status          ENUM('PENDING','CONFIRMED','DECLINED') NOT NULL DEFAULT 'PENDING',
    slot_id         INT           NOT NULL,
    PRIMARY KEY (booking_id),
    UNIQUE KEY uk_bookings_service (service_id),
    UNIQUE KEY uk_bookings_reference (reference_code),
    CONSTRAINT fk_bookings_service FOREIGN KEY (service_id) REFERENCES services (service_id),
    CONSTRAINT fk_bookings_slot    FOREIGN KEY (slot_id)    REFERENCES time_slots (slot_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Print orders
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS print_materials (
    material_id      INT            NOT NULL AUTO_INCREMENT,
    print_type       ENUM('TARPAULIN','MUG') NOT NULL,
    material_name    VARCHAR(255)   NOT NULL,
    specification    TEXT           NULL,
    unit_of_measure  VARCHAR(30)    NOT NULL,
    unit_price       DECIMAL(10,2)  NOT NULL,
    min_charge       DECIMAL(10,2)  NULL,   -- tarpaulin only
    min_width_ft     DECIMAL(6,2)   NULL,   -- tarpaulin only
    max_width_ft     DECIMAL(6,2)   NULL,
    min_height_ft    DECIMAL(6,2)   NULL,
    max_height_ft    DECIMAL(6,2)   NULL,
    stock_quantity   INT            NULL,   -- mug only
    is_active        BOOLEAN        NOT NULL DEFAULT TRUE,
    PRIMARY KEY (material_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS print_orders (
    print_order_id       INT            NOT NULL AUTO_INCREMENT,
    service_id           INT            NOT NULL,
    reference_code       VARCHAR(20)    NOT NULL,
    material_id          INT            NOT NULL,
    width_ft             DECIMAL(6,2)   NULL,   -- null for mugs
    height_ft            DECIMAL(6,2)   NULL,
    quantity             INT            NOT NULL,
    unit_price           DECIMAL(10,2)  NOT NULL,
    total_price          DECIMAL(10,2)  NOT NULL,
    special_instructions TEXT           NULL,
    status               ENUM('RECEIVED','IN_PRODUCTION','READY_FOR_PICKUP','COMPLETED')
                                        NOT NULL DEFAULT 'RECEIVED',
    PRIMARY KEY (print_order_id),
    UNIQUE KEY uk_print_orders_service (service_id),
    UNIQUE KEY uk_print_orders_reference (reference_code),
    CONSTRAINT fk_print_orders_service  FOREIGN KEY (service_id)  REFERENCES services (service_id),
    CONSTRAINT fk_print_orders_material FOREIGN KEY (material_id) REFERENCES print_materials (material_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS artwork_files (
    file_id         INT           NOT NULL AUTO_INCREMENT,
    print_order_id  INT           NOT NULL,
    file_name       VARCHAR(255)  NOT NULL,   -- name the client uploaded it under
    file_path       VARCHAR(255)  NOT NULL,   -- stored name inside the upload folder
    file_type       VARCHAR(50)   NOT NULL,   -- MIME type, e.g. image/png
    file_size_kb    INT           NOT NULL,
    uploaded_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (file_id),
    CONSTRAINT fk_artwork_files_order FOREIGN KEY (print_order_id) REFERENCES print_orders (print_order_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Quotations
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS photography_packages (
    package_id              INT            NOT NULL AUTO_INCREMENT,
    package_name            VARCHAR(255)   NOT NULL,
    package_tier            ENUM('GRADUATION_PORTRAITS','ID_SHOOTS','CAMPUS_EVENTS') NOT NULL,
    description             TEXT           NULL,
    inclusions              TEXT           NULL,
    print_sheet_count       INT            NULL,
    size_specification      VARCHAR(255)   NULL,
    base_price_per_student  DECIMAL(10,2)  NOT NULL,
    bulk_min_headcount      INT            NULL,
    bulk_discount_percent   DECIMAL(5,2)   NULL,
    is_active               BOOLEAN        NOT NULL DEFAULT TRUE,
    PRIMARY KEY (package_id),
    UNIQUE KEY uk_photography_packages_name (package_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS package_add_ons (
    add_on_id    INT            NOT NULL AUTO_INCREMENT,
    package_id   INT            NOT NULL,
    add_on_name  VARCHAR(255)   NOT NULL,
    description  VARCHAR(255)   NULL,
    price        DECIMAL(10,2)  NOT NULL,
    is_active    BOOLEAN        NOT NULL DEFAULT TRUE,
    PRIMARY KEY (add_on_id),
    CONSTRAINT fk_package_add_ons_package FOREIGN KEY (package_id) REFERENCES photography_packages (package_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quotation_requests (
    quotation_id     INT            NOT NULL AUTO_INCREMENT,
    service_id       INT            NOT NULL,
    reference_code   VARCHAR(20)    NOT NULL,
    organization     VARCHAR(255)   NULL,
    email            VARCHAR(255)   NULL,
    client_notes     TEXT           NULL,
    package_id       INT            NOT NULL,
    headcount        INT            NOT NULL,
    subtotal         DECIMAL(10,2)  NOT NULL,
    discount_amount  DECIMAL(10,2)  NOT NULL,
    estimated_total  DECIMAL(10,2)  NOT NULL,
    final_price      DECIMAL(10,2)  NULL,
    status           ENUM('PENDING','QUOTED','CLOSED') NOT NULL DEFAULT 'PENDING',
    PRIMARY KEY (quotation_id),
    UNIQUE KEY uk_quotation_requests_service (service_id),
    UNIQUE KEY uk_quotation_requests_reference (reference_code),
    CONSTRAINT fk_quotation_requests_service FOREIGN KEY (service_id) REFERENCES services (service_id),
    CONSTRAINT fk_quotation_requests_package FOREIGN KEY (package_id) REFERENCES photography_packages (package_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quotation_add_ons (
    quotation_id        INT            NOT NULL,
    add_on_id           INT            NOT NULL,
    price_at_quotation  DECIMAL(10,2)  NOT NULL,
    PRIMARY KEY (quotation_id, add_on_id),
    CONSTRAINT fk_quotation_add_ons_quotation FOREIGN KEY (quotation_id) REFERENCES quotation_requests (quotation_id),
    CONSTRAINT fk_quotation_add_ons_add_on    FOREIGN KEY (add_on_id)    REFERENCES package_add_ons (add_on_id)
) ENGINE=InnoDB;
