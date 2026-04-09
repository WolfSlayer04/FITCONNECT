-- =======================================================
-- FitConnect - Base de Datos Master (Schema + Seed Data)
-- Versión: 2.0 (UTF8MB4)
-- =======================================================

SET NAMES 'utf8mb4';
SET CHARACTER SET utf8mb4;
SET collation_connection = 'utf8mb4_unicode_ci';

CREATE DATABASE IF NOT EXISTS fitconnect CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fitconnect;

-- 1. ESTRUCTURA DE TABLAS

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('client', 'trainer', 'admin') DEFAULT 'client',
    avatar VARCHAR(255) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    bio TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS specialties (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(50) NOT NULL,
    color VARCHAR(20) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trainers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNIQUE NOT NULL,
    specialty_id INT,
    bio TEXT,
    experience_years INT DEFAULT 0,
    price_per_hour DECIMAL(10,2) NOT NULL,
    rating DECIMAL(3,2) DEFAULT 0.00,
    total_reviews INT DEFAULT 0,
    location VARCHAR(200),
    languages VARCHAR(200) DEFAULT 'Español',
    certifications TEXT,
    is_available TINYINT(1) DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (specialty_id) REFERENCES specialties(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trainer_availability (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trainer_id INT NOT NULL,
    day_of_week TINYINT NOT NULL COMMENT '0=Sunday, 1=Monday, ...',
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    FOREIGN KEY (trainer_id) REFERENCES trainers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    trainer_id INT NOT NULL,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    session_type ENUM('presencial', 'online') DEFAULT 'presencial',
    notes TEXT,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled') DEFAULT 'pending',
    price DECIMAL(10,2) NOT NULL,
    payment_status ENUM('pending', 'paid', 'refunded') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES users(id),
    FOREIGN KEY (trainer_id) REFERENCES trainers(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL UNIQUE,
    client_id INT NOT NULL,
    trainer_id INT NOT NULL,
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id),
    FOREIGN KEY (client_id) REFERENCES users(id),
    FOREIGN KEY (trainer_id) REFERENCES trainers(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- 2. DATOS SEMILLA

-- Especialidades
INSERT INTO specialties (name, icon, color) VALUES
('Crossfit & HIIT', 'fas fa-fire', '#ff6b35'),
('Yoga & Mindfulness', 'fas fa-leaf', '#4caf50'),
('Powerlifting', 'fas fa-dumbbell', '#9c27b0'),
('Cardio & Running', 'fas fa-running', '#2196f3'),
('Nutrición', 'fas fa-apple-alt', '#ff9800'),
('Natación', 'fas fa-swimmer', '#00bcd4'),
('Artes Marciales', 'fas fa-fist-raised', '#f44336'),
('Pilates', 'fas fa-spa', '#e91e63');

-- Usuarios (Password: password)
INSERT INTO users (id, name, email, password, role, phone, bio) VALUES
(1, 'Admin FitConnect', 'admin@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '+52 555-0100', 'Administrador principal del sistema.'),
(2, 'Carlos Mendez', 'carlos@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0101', 'Entrenador certificado con 8 años de experiencia en Crossfit y HIIT.'),
(3, 'Ana Silvestre', 'ana@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0102', 'Instructora de Yoga certificada en la India. Especialista en mindfulness.'),
(4, 'Roberto Ruiz', 'roberto@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0103', 'Campeon nacional de powerlifting. Transformo cuerpos y mentes.'),
(5, 'Laura Torres', 'laura@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0104', 'Nutriologa deportiva y entrenadora funcional.'),
(6, 'Alejandro Alonso', 'alejandro@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '+52 555-0200', 'Apasionado del fitness y la vida saludable.'),
(7, 'Maria Lopez', 'maria@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '+52 555-0201', 'Buscando mejorar mi condicion fisica.'),
(8, 'Miguel Santos', 'miguel@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0105', 'Especialista en cardio y running con participaciones en maratones internacionales.'),
(9, 'Fernanda Rojas', 'fernanda@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0106', 'Instructora de Pilates certificada con enfoque en rehabilitacion postural.'),
(10, 'Diego Vargas', 'diego@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0107', 'Nadador profesional y entrenador acuatico.'),
(11, 'Valentina Cruz', 'valentina@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0108', 'Cinturon negro en Judo y Muay Thai.'),
(12, 'Andres Morales', 'andres@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0109', 'Coach CrossFit Level 3. Programacion personalizada para atletas elitistas.'),
(13, 'Camila Herrera', 'camila@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0110', 'Instructora de Yoga con formacion en Rishikesh, India.'),
(14, 'Javier Mendoza', 'javier@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0111', 'Powerlifter con record estatal en categoria -83kg.'),
(15, 'Sofia Reyes', 'sofia@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0112', 'Nutriologa deportiva y coach de vida saludable.'),
(16, 'Ricardo Flores', 'ricardo@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0113', 'Especialista en cardio funcional y quema de grasa.'),
(17, 'Patricia Leon', 'patricia@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0114', 'Maestra de Pilates con certificacion STOTT.'),
(18, 'Ernesto Guzman', 'ernesto@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0115', 'CrossFit Games athlete. Entrenamiento de elite.'),
(19, 'Natalia Vega', 'natalia@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0116', 'Profesora de Yoga Kundalini y meditacion.'),
(20, 'Arturo Castillo', 'arturo@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0117', 'Experto en Boxeo y Kickboxing.'),
(21, 'Isabella Romero', 'isabella@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0118', 'Campeona regional de natacion sincronizada.'),
(22, 'Hector Nunez', 'hector@fitconnect.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '+52 555-0119', 'Strongman nacional y coach de fuerza maxima.'),
(23, 'Sofia Jimenez', 'sofia.j@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '+52 555-1001', 'Buscando mejorar condicion fisica.'),
(24, 'Carlos Ramos', 'carlos.r@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '+52 555-1002', 'Futbolista amateur.'),
(25, 'Gabriela Torres', 'gabi.t@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '+52 555-1003', 'Enfoque en recuperacion posparto.'),
(26, 'Luis Hernandez', 'luis.h@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '+52 555-1004', 'Entrenamiento express para ejecutivos.');

-- Perfiles de Entrenadores
INSERT INTO trainers (user_id, specialty_id, bio, experience_years, price_per_hour, location, certifications) VALUES
(2, 1, 'Certificado NASM. Especialista en HIIT.', 8, 35.00, 'CDMX, Mexico', 'NASM-CPT'),
(3, 2, 'RYT-500. Yoga tradicional.', 10, 40.00, 'Guadalajara, Mexico', 'RYT-500'),
(4, 3, 'Campeon Nacional de Powerlifting.', 12, 30.00, 'Monterrey, Mexico', 'ISSA-CPT'),
(5, 5, 'Nutriologa clinica y deportiva.', 6, 45.00, 'CDMX, Mexico', 'Lic. Nutricion'),
(8, 4, 'Maratonista experto.', 9, 28.00, 'CDMX, Mexico', 'USATF Coach'),
(9, 8, 'Pilates STOTT certificado.', 7, 35.00, 'Guadalajara, Mexico', 'STOTT Pilates'),
(10, 6, 'Natacion para todos los niveles.', 11, 32.00, 'Monterrey, Mexico', 'ASCA Coach'),
(11, 7, 'Judo y MMA experto.', 14, 30.00, 'CDMX, Mexico', 'JUDO 3 Dan'),
(12, 1, 'CrossFit Level 3 Coach.', 8, 33.00, 'Queretaro, Mexico', 'CrossFit L3'),
(13, 2, 'Yoga y meditacion profunda.', 10, 38.00, 'Oaxaca, Mexico', 'RYT-500'),
(14, 3, 'Powerlifting y fuerza maxima.', 9, 27.00, 'Monterrey, Mexico', 'IPF Coach'),
(15, 5, 'Rendimiento y nutricion.', 7, 42.00, 'CDMX, Mexico', 'ISSN Pro'),
(16, 4, 'Cardio HIIT explosivo.', 6, 25.00, 'Puebla, Mexico', 'NASM-CPT'),
(17, 8, 'Rehabilitacion por pilates.', 12, 33.00, 'CDMX, Mexico', 'Balanced Body'),
(18, 1, 'Atleta CrossFit Games.', 7, 29.00, 'Guadalajara, Mexico', 'Functional BB'),
(19, 2, 'Yoga Kundalini avanzado.', 13, 36.00, 'CDMX, Mexico', 'RYT-500'),
(20, 7, 'Boxeo profesional retired.', 15, 31.00, 'Monterrey, Mexico', 'Pro Boxing Coach'),
(21, 6, 'Natacion sincronizada.', 8, 34.00, 'CDMX, Mexico', 'ASCA L2'),
(22, 3, 'Strongman nacional.', 16, 26.00, 'Guadalajara, Mexico', 'Strongman Coach');

-- Disponibilidad Basica (L-V 8-18)
INSERT INTO trainer_availability (trainer_id, day_of_week, start_time, end_time)
SELECT id, d, '08:00:00', '18:00:00' FROM trainers CROSS JOIN (SELECT 1 as d UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) AS days;

-- Reservas (Muestra Historica)
INSERT INTO bookings (id, client_id, trainer_id, booking_date, start_time, end_time, status, price, payment_status, notes) VALUES
(1, 6, 1, '2026-03-20', '10:00:00', '11:00:00', 'completed', 35.00, 'paid', 'Sesion de evaluacion inicial'),
(2, 6, 2, '2026-03-22', '09:00:00', '10:00:00', 'completed', 40.00, 'paid', 'Yoga basico'),
(3, 7, 1, '2026-04-10', '17:00:00', '18:00:00', 'confirmed', 35.00, 'paid', 'HIIT intenso'),
(4, 6, 1, '2026-04-15', '10:00:00', '11:00:00', 'pending', 35.00, 'pending', 'Seguimiento mensual');

-- Reseñas
INSERT INTO reviews (booking_id, client_id, trainer_id, rating, comment) VALUES
(1, 6, 1, 5, 'Carlos es increible! Excelente coach.'),
(2, 6, 2, 4, 'Muy buena sesion, relajante.');

-- Notificaciones
INSERT INTO notifications (user_id, type, title, message) VALUES
(6, 'booking', 'Bienvenido', 'Gracias por unirte a FitConnect!'),
(2, 'booking', 'Nueva Reserva', 'Tienes una reserva pendiente para el 15 de abril.');

-- Mensajes
INSERT INTO messages (sender_id, receiver_id, message) VALUES
(6, 2, 'Hola Ana, lista para la clase de mañana?'),
(2, 6, 'Hola Alejandro, si! Recuerda tener tu mat listo.');

-- Actualizar Ratings
UPDATE trainers t SET
    rating = (SELECT IFNULL(ROUND(AVG(r.rating), 2), 0) FROM reviews r WHERE r.trainer_id = t.id),
    total_reviews = (SELECT COUNT(*) FROM reviews r WHERE r.trainer_id = t.id);
