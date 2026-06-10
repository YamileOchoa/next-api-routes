<div align="center">

# 📚 Biblioteca Digital

**Sistema de gestión de autores y libros con búsqueda avanzada, filtros en tiempo real, paginación y estadísticas.**

![Next.js](https://img.shields.io/badge/Next.js-16.2.9-black?style=for-the-badge&logo=next.js)
![Prisma](https://img.shields.io/badge/Prisma-7.8.0-2D3748?style=for-the-badge&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=for-the-badge&logo=supabase)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss)

</div>

---

## ✨ Características

- **Dashboard** — Gestión completa de autores (crear, editar, eliminar) con estadísticas generales
- **Catálogo de libros** — Búsqueda en tiempo real con debounce, filtros múltiples y paginación
- **Detalle de autor** — Estadísticas calculadas, lista de libros y edición inline
- **API RESTful** — Endpoints para autores y libros con búsqueda avanzada y paginación
- **Diseño dark premium** — Glassmorphism, paleta violeta/índigo, animaciones suaves
- **Responsive** — Adaptado a móvil, tablet y escritorio

---

## 🗂️ Estructura del proyecto

```
next-api-routes/
├── app/
│   ├── api/
│   │   ├── authors/
│   │   │   ├── route.ts               # GET /api/authors · POST /api/authors
│   │   │   └── [id]/
│   │   │       ├── route.ts           # GET · PUT · DELETE /api/authors/:id
│   │   │       ├── books/
│   │   │       │   └── route.ts       # GET /api/authors/:id/books
│   │   │       └── stats/
│   │   │           └── route.ts       # GET /api/authors/:id/stats ✨
│   │   └── books/
│   │       ├── route.ts               # GET /api/books · POST /api/books
│   │       ├── search/
│   │       │   └── route.ts           # GET /api/books/search ✨
│   │       └── [id]/
│   │           └── route.ts           # GET · PUT · DELETE /api/books/:id
│   ├── authors/
│   │   └── [id]/
│   │       └── page.tsx               # Página detalle de autor ✨
│   ├── books/
│   │   └── page.tsx                   # Catálogo con búsqueda y filtros ✨
│   ├── globals.css                    # Design system ✨
│   ├── layout.tsx                     # Layout global + Navbar
│   └── page.tsx                       # Dashboard principal ✨
├── lib/
│   └── prisma.ts                      # Singleton de PrismaClient
├── prisma/
│   └── schema.prisma                  # Modelos Author y Book
├── .env                               # Variables de entorno (no incluido en git)
└── package.json
```

> ✨ = archivo nuevo o modificado en esta iteración

---

## 🚀 Instalación y puesta en marcha

### 1. Clonar el repositorio

```bash
git clone https://github.com/YamileOchoa/next-api-routes.git
cd next-api-routes
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto basándote en el siguiente ejemplo:

```env
# URL de conexión a PostgreSQL (Supabase u otro proveedor)
DATABASE_URL="postgresql://usuario:contraseña@host:5432/nombre_db?sslmode=require"
```

> **Nota:** Si usas Supabase, obtén la connection string desde **Project Settings → Database → Connection string (URI)**.

### 4. Aplicar migraciones de Prisma

```bash
npx prisma db push
```

O si prefieres generar y aplicar una migración formal:

```bash
npx prisma migrate dev --name init
```

### 5. Generar el cliente de Prisma

```bash
npx prisma generate
```

### 6. Arrancar el servidor de desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## 🗄️ Modelos de base de datos

```prisma
model Author {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  bio         String?
  nationality String?
  birthYear   Int?
  books       Book[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Book {
  id            String   @id @default(cuid())
  title         String
  description   String?
  isbn          String?  @unique
  publishedYear Int?
  genre         String?
  pages         Int?
  authorId      String
  author        Author   @relation(fields: [authorId], references: [id], onDelete: Cascade)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([authorId])
  @@index([genre])
  @@index([title])
}
```

---

## 🔌 API Reference

### Autores

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/authors` | Listar todos los autores |
| `POST` | `/api/authors` | Crear un nuevo autor |
| `GET` | `/api/authors/:id` | Obtener autor por ID |
| `PUT` | `/api/authors/:id` | Actualizar autor |
| `DELETE` | `/api/authors/:id` | Eliminar autor (y sus libros) |
| `GET` | `/api/authors/:id/books` | Libros de un autor |
| `GET` | `/api/authors/:id/stats` | **Estadísticas del autor** |

### Libros

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/books` | Listar todos los libros |
| `POST` | `/api/books` | Crear un nuevo libro |
| `GET` | `/api/books/:id` | Obtener libro por ID |
| `PUT` | `/api/books/:id` | Actualizar libro |
| `DELETE` | `/api/books/:id` | Eliminar libro |
| `GET` | `/api/books/search` | **Búsqueda con filtros y paginación** |

---

### `GET /api/books/search` — Parámetros

| Parámetro | Tipo | Default | Descripción |
|-----------|------|---------|-------------|
| `search` | `string` | — | Búsqueda parcial en el título (case-insensitive) |
| `genre` | `string` | — | Filtro por género exacto |
| `authorName` | `string` | — | Búsqueda parcial en el nombre del autor (case-insensitive) |
| `page` | `number` | `1` | Número de página |
| `limit` | `number` | `10` | Resultados por página (máximo: 50) |
| `sortBy` | `title` \| `publishedYear` \| `createdAt` | `createdAt` | Campo de ordenamiento |
| `order` | `asc` \| `desc` | `desc` | Dirección del ordenamiento |

**Ejemplo de uso:**

```
GET /api/books/search?search=amor&genre=Novela&page=1&limit=10&sortBy=publishedYear&order=desc
```

**Respuesta:**

```json
{
  "data": [
    {
      "id": "clx...",
      "title": "El amor en los tiempos del cólera",
      "genre": "Novela",
      "publishedYear": 1985,
      "pages": 348,
      "author": { "id": "...", "name": "Gabriel García Márquez", "email": "gabo@gmail.com" }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### `GET /api/authors/:id/stats` — Respuesta

```json
{
  "authorId": "clx...",
  "authorName": "Gabriel García Márquez",
  "totalBooks": 15,
  "firstBook": { "title": "La hojarasca", "year": 1955 },
  "latestBook": { "title": "Memoria de mis putas tristes", "year": 2004 },
  "averagePages": 285,
  "genres": ["Novela", "Cuento", "Periodismo"],
  "longestBook": { "title": "Cien años de soledad", "pages": 417 },
  "shortestBook": { "title": "Relato de un náufrago", "pages": 110 }
}
```

---

## 🖥️ Páginas

| Ruta | Descripción |
|------|-------------|
| `/` | Dashboard con estadísticas generales y gestión de autores |
| `/books` | Catálogo con búsqueda en tiempo real, filtros y paginación |
| `/authors/:id` | Detalle del autor, estadísticas y gestión de sus libros |

---

## 🛠️ Stack tecnológico

| Tecnología | Versión | Uso |
|------------|---------|-----|
| [Next.js](https://nextjs.org/) | 16.2.9 | Framework React con App Router |
| [React](https://react.dev/) | 19.2.4 | Librería de UI |
| [Prisma](https://www.prisma.io/) | 7.8.0 | ORM para PostgreSQL |
| [@prisma/adapter-pg](https://www.prisma.io/docs/orm/overview/databases/postgresql) | 7.8.0 | Adapter de driver nativo pg |
| [TypeScript](https://www.typescriptlang.org/) | 5 | Tipado estático |
| [Tailwind CSS](https://tailwindcss.com/) | 4 | Utilidades de estilo |
| [PostgreSQL](https://www.postgresql.org/) via [Supabase](https://supabase.com/) | — | Base de datos |

---

## 📦 Scripts disponibles

```bash
npm run dev      # Inicia el servidor de desarrollo (Turbopack)
npm run build    # Genera el build de producción
npm run start    # Inicia el servidor de producción
npm run lint     # Ejecuta ESLint
```

---

## 🌍 Variables de entorno

| Variable | Requerida | Descripción |
|----------|-----------|-------------|
| `DATABASE_URL` | ✅ | URL de conexión a PostgreSQL |

---
