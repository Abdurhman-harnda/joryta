<div align="center">

# Joryta | جوريتا

**Stationery, favors and custom printing, built for customers in Tabuk**

![.NET](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-App_Router-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white)
![Status](https://img.shields.io/badge/status-in_development-b509af)

</div>

## The Idea
Ordering school supplies, party favors or a quick print should be as easy as tapping pictures. Joryta is an Arabic-first (RTL) store that uses everyday Saudi wording.

## Screenshots
![Home page](docs/home.png)

| Categories and favor builder | Printing services |
|---|---|
| ![Categories](docs/categories.png) | ![Printing](docs/printing.png) |
| **Products** | **Cart** |
| ![Products](docs/products.png) | ![Cart](docs/cart.png) |

## What Joryta Offers
| Service | Description |
|---|---|
| 📚 School brochures (مطويات) | Ready-made, by subject and grade |
| 🎁 Favors (توزيعات) | For schools, families and occasions |
| 🖨️ 24-hour printing | A4 (light or cardstock) and 10x15 photos |
| 🚚 Same-day delivery | Inside Tabuk |

## Architecture
```mermaid
flowchart LR
    U([Customer]) --> W[Next.js frontend<br/>Arabic RTL]
    W -->|REST| A[API]
    A --> S[Application]
    S --> D[Domain]
    I[Infrastructure] --> S
    I --> DB[(MySQL)]
    I --> F[/File storage/]
```

## Tech Stack
- **Backend:** .NET 10 Web API, N-layer (Api / Application / Domain / Infrastructure)
- **Data:** MySQL with Entity Framework Core
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Axios, React Query

## Project Structure
```
joryta/
├── backend/     # .NET solution (Joryta.slnx)
└── frontend/    # Next.js app
```

## Getting Started
**Requirements:** .NET 10 SDK, Node.js, MySQL

**Backend**
1. Set your connection string and JWT secret in local settings (never commit them).
2. Apply the database migrations.
3. Run the API project:
```bash
cd backend
dotnet run --project src/Joryta.Api
```

**Frontend**
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000`. The API is expected at `http://localhost:5192`.

## Roadmap
- [x] Backend API
- [x] Arabic RTL storefront: home, products and cart
- [ ] Favor builder "جهّز توزيعتك": pick packaging, gifts, card and quantity

---

<div dir="rtl">

## نبذة
جوريتا متجر للقرطاسية والتوزيعات وخدمات الطباعة في تبوك، بواجهة عربية سهلة تعتمد على الصور.

</div>

## Author
**Abdurhman** · IT · [GitHub](https://github.com/Abdurhman-harnda)
