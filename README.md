<div align="center">

# Joryta | جوريتا

**Visual-first stationery, custom event favors (`توزيعات`), educational brochures (`مطويات`), and rapid printing in Tabuk**

![.NET](https://img.shields.io/badge/.NET-10-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![EF Core](https://img.shields.io/badge/EF_Core-MySQL-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Status](https://img.shields.io/badge/Status-In%20Development-b509af?style=for-the-badge)

<br />

[Overview](#overview) • [Screenshots](#screenshots) • [Features](#what-joryta-offers) • [Architecture](#architecture) • [Getting Started](#getting-started) • [Roadmap](#roadmap) • [نبذة](#نبذة)

</div>

---

## Overview

Ordering school materials, custom favors, or print jobs should feel effortless and visual. **Joryta** is an Arabic-first (`RTL`) commerce and print platform tailored to local workflows in **Tabuk**, pairing clear photography with natural Saudi phrasing so customers can browse, customize, and order without friction.

---

## Screenshots

<div align="center">

| Storefront Home |
| :---: |
| ![Home page](docs/home.png) |

| Categories & Favor Builder | Printing Services |
| :---: | :---: |
| ![Categories and favor builder](docs/categories.png) | ![Printing services](docs/printing.png) |

| Product Catalog | Shopping Cart |
| :---: | :---: |
| ![Products](docs/products.png) | ![Cart](docs/cart.png) |

</div>

---

## What Joryta Offers

| Offering | Details |
| :--- | :--- |
| **Educational Brochures (`مطويات`)** | Ready-to-order layouts organized by school subject and grade level |
| **Custom Favors (`توزيعات`)** | Curated bundles for schools, families, celebrations, and occasions |
| **24-Hour Printing** | `A4` standard paper or cardstock, plus `10x15` photo prints |
| **Same-Day Delivery** | Local fulfillment across Tabuk |

---

## Architecture

Joryta follows a layered backend architecture paired with a Next.js App Router client communicating over REST APIs:

```mermaid
flowchart LR
    U([Customer - RTL UI]) -->|HTTPS / REST| A[Joryta.Api]
    A --> S[Application]
    S --> D[Domain]
    I[Infrastructure] -.->|Implements| S
    I --> DB[(MySQL)]
    I --> FS[/Local / Object File Storage/]
```

### Layer Responsibilities

- **`Api` (`src/Joryta.Api`)** — HTTP endpoints, request/response contracts, authentication, and middleware.
- **`Application`** — Use cases, DTOs, validation, and service orchestration.
- **`Domain`** — Core entities, business rules, and domain invariants (independent of external frameworks).
- **`Infrastructure`** — Entity Framework Core repositories, MySQL persistence, and file storage adapters.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | .NET 10 Web API, Layered Architecture (`Api`, `Application`, `Domain`, `Infrastructure`) |
| **Database & ORM** | MySQL, Entity Framework Core |
| **Frontend** | Next.js (App Router), TypeScript, Tailwind CSS, Axios, React Query |

---

## Project Structure

```text
joryta/
├── backend/
│   ├── Joryta.slnx
│   └── src/
│       └── Joryta.Api/
├── frontend/
│   └── .env.example
└── docs/
```

---

## Getting Started

### Prerequisites

- **.NET 10 SDK**
- **Node.js** (LTS recommended) and **npm**
- **MySQL** server running locally or in a container

### 1. Backend Setup

1. Configure local secrets and connection strings without committing sensitive values (use `dotnet user-secrets` or local environment overrides):
   - MySQL connection string
   - JWT signing key / settings
2. Apply Entity Framework Core migrations from the backend directory:
   ```bash
   cd backend
   dotnet ef database update --project src/Joryta.Api
   ```
3. Start the API server:
   ```bash
   dotnet run --project src/Joryta.Api
   ```
   > The API listens on `http://localhost:5192` by default.

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

> Open `http://localhost:3000` in your browser and verify that API requests target `http://localhost:5192`.

---

## Roadmap

- [x] Core .NET 10 Web API and layered structure
- [x] Arabic `RTL` storefront: home, catalog browsing, and cart
- [ ] Interactive favor builder (`جهّز توزيعتك`): packaging, items, gift cards, and quantity pricing
- [ ] Print order upload & specification workflow (`A4`, cardstock, `10x15` photos)
- [ ] Order tracking and Tabuk local delivery workflow

---

<div dir="rtl">

## نبذة

**جوريتا** منصة إلكترونية متكاملة لطلب القرطاسية، والتوزيعات (`توزيعات`)، والمطويات التعليمية (`مطويات`)، وخدمات الطباعة السريعة في **تبوك**، بتجربة استخدام عربية (`RTL`) تعتمد على الصور الواضحة والعبارات المألوفة لتسهيل الطلب خطوة بخطوة.

</div>

---

<div align="center">

### Author

**Abdurahman Alharnadah** — Information Technology · [GitHub](https://github.com/Abdurhman-harnda)

</div>