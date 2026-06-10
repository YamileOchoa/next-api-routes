"use client";

import { useState, useEffect, useCallback, useRef } from "react";

/* ─── Types ─────────────────────────────────────────────── */
interface Author {
  id: string;
  name: string;
}

interface Book {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  publishedYear: number | null;
  genre: string | null;
  pages: number | null;
  authorId: string;
  author: { id: string; name: string; email: string };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface SearchResult {
  data: Book[];
  pagination: Pagination;
}

interface BookForm {
  title: string;
  description: string;
  isbn: string;
  publishedYear: string;
  genre: string;
  pages: string;
  authorId: string;
}

const EMPTY_BOOK_FORM: BookForm = {
  title: "",
  description: "",
  isbn: "",
  publishedYear: "",
  genre: "",
  pages: "",
  authorId: "",
};

const GENRES = [
  "Novela",
  "Cuento",
  "Poesía",
  "Ensayo",
  "Periodismo",
  "Ciencia Ficción",
  "Fantasía",
  "Terror",
  "Romance",
  "Historia",
  "Autobiografía",
  "Filosofía",
  "Drama",
  "Aventura",
  "Otro",
];

const SORT_OPTIONS = [
  { value: "createdAt", label: "Fecha de creación" },
  { value: "title", label: "Título" },
  { value: "publishedYear", label: "Año de publicación" },
];

/* ─── Component ─────────────────────────────────────────── */
export default function BooksPage() {
  // Search / filter state
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const limit = 10;

  // Data state
  const [result, setResult] = useState<SearchResult | null>(null);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bookForm, setBookForm] = useState<BookForm>(EMPTY_BOOK_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Debounce ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  /* ── Debounce search ── */
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  /* ── Fetch authors (for dropdowns) ── */
  useEffect(() => {
    fetch("/api/authors")
      .then((r) => r.json())
      .then((data) => setAuthors(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  /* ── Handle authorId from URL (from dashboard link) ── */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const aid = params.get("authorId");
    if (aid) setAuthorId(aid);
  }, []);

  /* ── Fetch books ── */
  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        order,
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (genre) params.set("genre", genre);
      // authorId filter: use authorName approach via search endpoint
      if (authorId) {
        const found = authors.find((a) => a.id === authorId);
        if (found) params.set("authorName", found.name);
      }
      const res = await fetch(`/api/books/search?${params}`);
      if (!res.ok) throw new Error();
      const data: SearchResult = await res.json();
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, genre, authorId, sortBy, order, page, authors]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  /* ── Filter change resets page ── */
  const handleGenreChange = (v: string) => { setGenre(v); setPage(1); };
  const handleAuthorChange = (v: string) => { setAuthorId(v); setPage(1); };
  const handleSortChange = (v: string) => { setSortBy(v); setPage(1); };
  const handleOrderChange = (v: string) => { setOrder(v as "asc" | "desc"); setPage(1); };

  /* ── Book form helpers ── */
  const openCreate = () => {
    setBookForm(EMPTY_BOOK_FORM);
    setFormError(null);
    setShowCreateModal(true);
  };

  const openEdit = (book: Book) => {
    setBookForm({
      title: book.title,
      description: book.description ?? "",
      isbn: book.isbn ?? "",
      publishedYear: book.publishedYear?.toString() ?? "",
      genre: book.genre ?? "",
      pages: book.pages?.toString() ?? "",
      authorId: book.authorId,
    });
    setFormError(null);
    setEditingBook(book);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingBook(null);
    setBookForm(EMPTY_BOOK_FORM);
    setFormError(null);
  };

  const handleFieldChange = (field: keyof BookForm, value: string) => {
    setBookForm((prev) => ({ ...prev, [field]: value }));
  };

  /* ── Create book ── */
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormLoading(true);
    try {
      const res = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...bookForm,
          publishedYear: bookForm.publishedYear ? parseInt(bookForm.publishedYear) : null,
          pages: bookForm.pages ? parseInt(bookForm.pages) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al crear libro");
      closeModals();
      fetchBooks();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setFormLoading(false);
    }
  };

  /* ── Update book ── */
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    setFormError(null);
    setFormLoading(true);
    try {
      const res = await fetch(`/api/books/${editingBook.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...bookForm,
          publishedYear: bookForm.publishedYear ? parseInt(bookForm.publishedYear) : null,
          pages: bookForm.pages ? parseInt(bookForm.pages) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al actualizar libro");
      closeModals();
      fetchBooks();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setFormLoading(false);
    }
  };

  /* ── Delete book ── */
  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`¿Eliminar "${title}"?`)) return;
    try {
      const res = await fetch(`/api/books/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      fetchBooks();
    } catch {
      alert("Error al eliminar el libro.");
    }
  };

  const pagination = result?.pagination;

  return (
    <main className="page-container">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h1 className="page-title">Catálogo de Libros</h1>
            <p className="page-subtitle">
              {pagination
                ? `${pagination.total} libro${pagination.total !== 1 ? "s" : ""} encontrado${pagination.total !== 1 ? "s" : ""}`
                : "Buscando..."}
            </p>
          </div>
          <button id="btn-create-book" className="btn btn-primary" onClick={openCreate}>
            + Nuevo Libro
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <div className="filters-row">
          {/* Search */}
          <div className="search-bar" style={{ flex: 2, minWidth: "200px" }}>
            <span className="search-icon">🔍</span>
            <input
              id="search-input"
              className="form-input search-input"
              placeholder="Buscar por título..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Genre */}
          <div className="form-group" style={{ flex: 1, minWidth: "150px" }}>
            <label className="form-label">Género</label>
            <select
              id="filter-genre"
              className="form-select"
              value={genre}
              onChange={(e) => handleGenreChange(e.target.value)}
            >
              <option value="">Todos los géneros</option>
              {GENRES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          {/* Author */}
          <div className="form-group" style={{ flex: 1, minWidth: "150px" }}>
            <label className="form-label">Autor</label>
            <select
              id="filter-author"
              className="form-select"
              value={authorId}
              onChange={(e) => handleAuthorChange(e.target.value)}
            >
              <option value="">Todos los autores</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="form-group" style={{ minWidth: "170px" }}>
            <label className="form-label">Ordenar por</label>
            <select
              id="filter-sort"
              className="form-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Order */}
          <div className="form-group" style={{ minWidth: "120px" }}>
            <label className="form-label">Dirección</label>
            <select
              id="filter-order"
              className="form-select"
              value={order}
              onChange={(e) => handleOrderChange(e.target.value)}
            >
              <option value="desc">Descendente</option>
              <option value="asc">Ascendente</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="list-container">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="list-item" style={{ height: "80px" }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div className="skeleton" style={{ height: "14px", width: "50%" }} />
                <div className="skeleton" style={{ height: "12px", width: "70%" }} />
              </div>
            </div>
          ))}
        </div>
      ) : !result || result.data.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📚</div>
          <p className="empty-title">Sin resultados</p>
          <p className="empty-text">
            Intenta con otros filtros o{" "}
            <button className="btn btn-ghost btn-sm" onClick={openCreate} style={{ display: "inline-flex" }}>
              crea un nuevo libro
            </button>
          </p>
        </div>
      ) : (
        <>
          <div className="list-container">
            {result.data.map((book) => (
              <div key={book.id} className="list-item">
                <div className="list-item-info">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.25rem" }}>
                    <p className="list-item-title" style={{ margin: 0 }}>{book.title}</p>
                    {book.genre && (
                      <span className="badge badge-purple">{book.genre}</span>
                    )}
                  </div>
                  <p className="list-item-meta">
                    <a
                      href={`/authors/${book.author.id}`}
                      style={{ color: "#a78bfa", textDecoration: "none" }}
                    >
                      {book.author.name}
                    </a>
                    {book.publishedYear && ` · ${book.publishedYear}`}
                    {book.pages && ` · ${book.pages} págs.`}
                    {book.isbn && ` · ISBN: ${book.isbn}`}
                  </p>
                </div>
                <div className="list-item-actions">
                  <button
                    id={`btn-edit-book-${book.id}`}
                    className="btn btn-ghost btn-sm"
                    onClick={() => openEdit(book)}
                    title="Editar"
                  >
                    ✏️
                  </button>
                  <button
                    id={`btn-delete-book-${book.id}`}
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(book.id, book.title)}
                    title="Eliminar"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div>
              <div className="pagination">
                <button
                  id="btn-prev-page"
                  className="btn btn-ghost"
                  disabled={!pagination.hasPrev}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Anterior
                </button>
                <span style={{ color: "var(--text-secondary)", fontSize: "0.875rem", padding: "0 0.5rem" }}>
                  Página {pagination.page} de {pagination.totalPages}
                </span>
                <button
                  id="btn-next-page"
                  className="btn btn-ghost"
                  disabled={!pagination.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Siguiente →
                </button>
              </div>
              <p className="pagination-info">
                Mostrando {(pagination.page - 1) * pagination.limit + 1}–
                {Math.min(pagination.page * pagination.limit, pagination.total)} de{" "}
                {pagination.total} resultado{pagination.total !== 1 ? "s" : ""}
              </p>
            </div>
          )}
        </>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <BookModal
          title="Nuevo Libro"
          form={bookForm}
          formError={formError}
          loading={formLoading}
          authors={authors}
          onSubmit={handleCreate}
          onChange={handleFieldChange}
          onClose={closeModals}
          submitLabel="Crear Libro"
        />
      )}

      {/* Edit Modal */}
      {editingBook && (
        <BookModal
          title={`Editar: ${editingBook.title}`}
          form={bookForm}
          formError={formError}
          loading={formLoading}
          authors={authors}
          onSubmit={handleUpdate}
          onChange={handleFieldChange}
          onClose={closeModals}
          submitLabel="Guardar Cambios"
        />
      )}
    </main>
  );
}

/* ─── BookModal ─────────────────────────────────────────── */
function BookModal({
  title,
  form,
  formError,
  loading,
  authors,
  onSubmit,
  onChange,
  onClose,
  submitLabel,
}: {
  title: string;
  form: BookForm;
  formError: string | null;
  loading: boolean;
  authors: Author[];
  onSubmit: (e: React.FormEvent) => void;
  onChange: (field: keyof BookForm, value: string) => void;
  onClose: () => void;
  submitLabel: string;
}) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        {formError && <div className="alert alert-error">{formError}</div>}

        <form onSubmit={onSubmit}>
          <div className="form-grid" style={{ marginBottom: "0.75rem" }}>
            <div className="form-group" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Título *</label>
              <input
                id="book-title"
                className="form-input"
                value={form.title}
                onChange={(e) => onChange("title", e.target.value)}
                placeholder="Título del libro"
                required
                minLength={3}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Autor *</label>
              <select
                id="book-author"
                className="form-select"
                value={form.authorId}
                onChange={(e) => onChange("authorId", e.target.value)}
                required
              >
                <option value="">Seleccionar autor...</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Género</label>
              <select
                id="book-genre"
                className="form-select"
                value={form.genre}
                onChange={(e) => onChange("genre", e.target.value)}
              >
                <option value="">Sin género</option>
                {GENRES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Año de publicación</label>
              <input
                id="book-year"
                type="number"
                className="form-input"
                value={form.publishedYear}
                onChange={(e) => onChange("publishedYear", e.target.value)}
                placeholder="ej. 1967"
                min={1000}
                max={new Date().getFullYear() + 5}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Páginas</label>
              <input
                id="book-pages"
                type="number"
                className="form-input"
                value={form.pages}
                onChange={(e) => onChange("pages", e.target.value)}
                placeholder="Número de páginas"
                min={1}
              />
            </div>
            <div className="form-group">
              <label className="form-label">ISBN</label>
              <input
                id="book-isbn"
                className="form-input"
                value={form.isbn}
                onChange={(e) => onChange("isbn", e.target.value)}
                placeholder="ISBN-13"
              />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: "0.75rem" }}>
            <label className="form-label">Descripción</label>
            <textarea
              id="book-description"
              className="form-textarea"
              value={form.description}
              onChange={(e) => onChange("description", e.target.value)}
              placeholder="Sinopsis o descripción del libro..."
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button
              id="btn-submit-book"
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? "Guardando..." : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
