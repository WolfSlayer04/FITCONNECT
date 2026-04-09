# FitConnect – Plataformas de Entrenamiento Inteligente 🏋️

Este proyecto es una plataforma completa para la contratación y gestión de entrenadores personales, desarrollada como un sistema modular basado en una **Arquitectura SPA (Single Page Application)** con un backend en **PHP nativo (API REST)**.

## 👥 Equipo de Desarrollo (4 Módulos)

El sistema está dividido en 4 grandes bloques funcionales:

1.  **Módulo de Autenticación y Usuarios**: Gestión de login, registro, perfiles y administración global (Admin).
2.  **Módulo de Catálogo y Perfiles**: Buscador de entrenadores, filtros por especialidad y detalle público del entrenador.
3.  **Módulo de Reservas y Agenda**: Sistema de agendamiento, gestión de estados (confirmar/cancelar) y pagos.
4.  **Módulo de Estadísticas y Comunicación**: Dashboard analítico para todos los roles, notificaciones en tiempo real y chat interno.

## 🚀 Guía de Inicio Rápido

### 1. Requisitos
- **Docker Desktop**
- **PHP 8.1 o superior** instalado localmente.

### 2. Base de Datos (Docker)
Levanta los servicios de base de datos y administración:
```bash
docker-compose up -d
```
- **MySQL**: Puerto 3306
- **phpMyAdmin**: [http://localhost:8181](http://localhost:8181)

**Importación**: Entra a phpMyAdmin e importa el archivo `setup.sql`. Esto creará las tablas y poblará el sistema con más de 200 registros de prueba.

### 3. Servidor de Aplicación
Ejecuta el servidor de desarrollo de PHP en la raíz del proyecto:
```bash
php -S localhost:8000
```

### 4. Acceso
Abre tu navegador en: [http://localhost:8000](http://localhost:8000)

## 🔑 Credenciales de Prueba (Password: `password`)

| Rol | Usuario | Propósito |
| :--- | :--- | :--- |
| **Admin** | `admin@fitconnect.com` | Gestión de usuarios y reportes globales. |
| **Entrenador** | `carlos@fitconnect.com` | Gestión de clientes, disponibilidad y chat. |
| **Cliente** | `alejandro@fitconnect.com` | Reservas, reseñas y búsqueda de coaches. |

## 📂 Estructura del Código

- `/api`: Endpoints REST organizados por módulo.
- `/assets`: Recursos estáticos (CSS Vanilla, JS Vanilla).
- `/includes`: Lógica compartida (Database PDO, JWT puro PHP).
- `dashboard.html`: El cascarón de la aplicación (SPA).
- `login.html`: Interfaz de acceso.
- `setup.sql`: Un solo archivo para toda la base de datos.
- `docker-compose.yml`: Configuración del entorno de persistencia.

## 🛠️ Tecnologías Utilizadas
- **Frontend**: HTML5, CSS3 (Custom Properties), JavaScript (ES6+), FontAwesome.
- **Backend**: PHP 8.1 (Native REST API).
- **Seguridad**: JWT (JSON Web Tokens) para sesiones sin estado.
- **Base de Datos**: MySQL 8.
- **Infraestructura**: Docker & Docker Compose.
