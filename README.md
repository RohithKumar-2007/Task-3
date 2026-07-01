# TaskFlow API

TaskFlow API is a production-grade, client-side data layer replacement backend service built using Node.js and Express. It replaces client-side `localStorage` with server-side API endpoints, complete with input validation, rate limiting, and standard security controls.

---

## 🏗️ Architecture

The backend follows a classic MVC (Model-View-Controller) structure using ESM modules:

* **Entry Point (`server.js`)**: Starts the HTTP server, configures global middle-wares (helmet, cors, morgan, body parsers, rate limiters, security headers), wires endpoint routers, and integrates error handlers.
* **Routes (`src/routes/taskRoutes.js`)**: Configures REST API paths and maps them to controllers, injecting request validators.
* **Controllers (`src/controllers/taskController.js`)**: Implements CRUD logic for the in-memory data store.
* **Middlewares (`src/middleware/`)**:
  * `security.js`: Sets custom headers (`X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `X-Permitted-Cross-Domain-Policies`).
  * `errorHandler.js`: Catches errors, logs details, and structures a neat JSON output (hiding internal stack traces in production).
* **Validation (`src/utils/validators.js`)**: Utilizes Zod for incoming schema schema sanitization and field constraints.
* **Documentation (`src/utils/swagger.js`)**: Configures Swagger OpenAPI schemas, served dynamically.

---

## 🔌 API Endpoints

All endpoints follow RESTful conventions. Base URL: `http://localhost:5000/api/tasks`

| Method | Endpoint | Description | Success Code | Error Code |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/tasks` | Get all tasks | `200 OK` | `500` |
| **GET** | `/api/tasks/:id` | Get single task by ID | `200 OK` | `404` |
| **POST** | `/api/tasks` | Create a new task | `201 Created` | `400` |
| **PUT** | `/api/tasks/:id` | Update existing task | `200 OK` | `404` |
| **DELETE** | `/api/tasks/:id` | Delete task permanently | `204 No Content` | `404` |

* **Health Check**: `GET /health` returns `200 OK` with uptime metadata.
* **Interactive Docs**: `GET /api-docs` displays the Swagger Swagger Spec UI.

---

## 🔒 Security Audit Checklist

* [x] **Helmet.js**: Sets 14 security headers automatically (e.g. clickjacking protection, Content-Security-Policy).
* [x] **CORS Configuration**: Restricts cross-origin requests.
* [x] **IP Rate Limiting**: Capped at 100 requests per 15 minutes per IP to prevent DoS/brute-force abuse.
* [x] **Zod Validation**: Validates inputs (e.g. text must be `3-255 characters`), rejecting invalid bodies prior to database storage.
* [x] **Graceful Error Handling**: Captures server errors and formats clean outputs without exposing code stacks in production.

---

## 🧪 Testing with Postman

An automated test suite is provided inside [tests/taskflow.postman_collection.json](file:///D:/Task-3/tests/taskflow.postman_collection.json).
Import this collection into Postman to run all 8 automated endpoint tests instantly!

---

## 💻 Getting Started Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server (auto-restarts via nodemon):
   ```bash
   npm run dev
   ```
3. Run in production mode:
   ```bash
   npm start
   ```
