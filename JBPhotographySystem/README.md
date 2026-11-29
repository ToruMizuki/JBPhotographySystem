# JB Photography System

Booking, quotation and print-order system for JB Photography.

```
JBPhotographySystem/
├── backend/    Spring Boot 4 (Java 19, Maven, MySQL)
├── database/   jbphotographysystem.sql (MySQL schema)
└── frontend/   React 19 + Vite + Tailwind
```

## Run it

1. **Database:** run `database/jbphotographysystem.sql` in MySQL.
2. **Backend:** set the DB password in `backend/src/main/resources/application.properties`, then
   `cd backend && ./mvnw spring-boot:run` (API on http://localhost:8080).
   On first start `DataSeeder` creates the admin account, sample time slots and sample packages.
3. **Frontend:** `cd frontend && npm install && npm run dev` (http://localhost:5173).
