"use client";

import { useState, useEffect, useCallback } from "react";

/* ─── Types ─────────────────────────────────────────────── */
interface Book {
  id: string;
  title: string;
  genre: string | null;
  publishedYear: number | null;
  pages: number | null;
}

interface Author {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  nationality: string | null;
  birthYear: number | null;
  books: Book[];
  _count: { books: number };
  createdAt: string;
}

interface AuthorForm {
  name: string;
  email: string;
  bio: string;
  nationality: string;
  birthYear: string;
}

const EMPTY_FORM: AuthorForm = {
  name: "",
  email: "",
  bio: "",
  nationality: "",
  birthYear: "",
};

/* ─── Component ─────────────────────────────────────────── */
export default function DashboardPage() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState<Author | null>(null);

  // Form state
  const [form, setForm] = useState<AuthorForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  /* ── Fetch authors ── */
  const fetchAuthors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/authors");
      if (!res.ok) throw new Error("Error al cargar autores");
      const data = await res.json();
      setAuthors(data);
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthors();
  }, [fetchAuthors]);

  /* ── Stats ── */
  const totalBooks = authors.reduce((s, a) => s + a._count.books, 0);
  const allGenres = new Set(
    authors.flatMap((a) => a.books.map((b) => b.genre).filter(Boolean))
  );

  /* ── Form helpers ── */
  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setShowCreateModal(true);
  };

  const openEdit = (author: Author) => {
    setForm({
      name: author.name,
      email: author.email,
      bio: author.bio ?? "",
      nationality: author.nationality ?? "",
      birthYear: author.birthYear?.toString() ?? "",
    });
    setFormError(null);
    setEditingAuthor(author);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingAuthor(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  };

  const handleFieldChange = (field: keyof AuthorForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  /* ── Create author ── */
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormLoading(true);
    try {
      const res = await fetch("/api/authors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          birthYear: form.birthYear ? parseInt(form.birthYear) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al crear autor");
      closeModals();
      fetchAuthors();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setFormLoading(false);
    }
  };

  /* ── Update author ── */
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAuthor) return;
    setFormError(null);
    setFormLoading(true);
    try {
      const res = await fetch(`/api/authors/${editingAuthor.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          birthYear: form.birthYear ? parseInt(form.birthYear) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al actualizar");
      closeModals();
      fetchAuthors();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setFormLoading(false);
    }
  };

  /* ── Delete author ── */
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar al autor "${name}"? Esto también eliminará todos sus libros.`))
      return;
    try {
      const res = await fetch(`/api/authors/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      fetchAuthors();
    } catch {
      alert("Error al eliminar el autor.");
    }
  };

  /* ── Render ── */
  return (
    <main className="page-container">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Gestión de autores y estadísticas generales</p>
          </div>
          <button id="btn-create-author" className="btn btn-primary" onClick={openCreate}>
            + Nuevo Autor
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{authors.length}</div>
          <div className="stat-label">Autores</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalBooks}</div>
          <div className="stat-label">Libros</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{allGenres.size}</div>
          <div className="stat-label">Géneros</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {authors.length > 0
              ? (totalBooks / authors.length).toFixed(1)
              : "0"}
          </div>
          <div className="stat-label">Libros / Autor</div>
        </div>
      </div>

      {/* Error */}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Authors list */}
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">
            <span>👤</span> Autores ({authors.length})
          </h2>
          <a href="/books" className="btn btn-ghost btn-sm">
            Ver todos los libros →
          </a>
        </div>

        {loading ? (
          <div className="list-container">
            {[1, 2, 3].map((i) => (
              <div key={i} className="list-item" style={{ height: "76px" }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  <div className="skeleton" style={{ height: "14px", width: "40%" }} />
                  <div className="skeleton" style={{ height: "12px", width: "60%" }} />
                </div>
              </div>
            ))}
          </div>
        ) : authors.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✍️</div>
            <p className="empty-title">Sin autores todavía</p>
            <p className="empty-text">Crea el primer autor con el botón de arriba.</p>
          </div>
        ) : (
          <div className="list-container">
            {authors.map((author) => (
              <div key={author.id} className="list-item">
                <div className="list-item-info">
                  <p className="list-item-title">{author.name}</p>
                  <p className="list-item-meta">
                    {author.email}
                    {author.nationality && ` · ${author.nationality}`}
                    {author.birthYear && ` · n. ${author.birthYear}`}
                    {" · "}
                    <span style={{ color: "#a78bfa" }}>
                      {author._count.books}{" "}
                      {author._count.books === 1 ? "libro" : "libros"}
                    </span>
                  </p>
                </div>
                <div className="list-item-actions">
                  <a
                    href={`/authors/${author.id}`}
                    className="btn btn-ghost btn-sm"
                    title="Ver detalle"
                  >
                    Ver
                  </a>
                  <a
                    href={`/books?authorId=${author.id}`}
                    className="btn btn-ghost btn-sm"
                    title="Ver libros"
                  >
                    📖 Libros
                  </a>
                  <button
                    id={`btn-edit-author-${author.id}`}
                    className="btn btn-ghost btn-sm"
                    onClick={() => openEdit(author)}
                    title="Editar"
                  >
                    ✏️
                  </button>
                  <button
                    id={`btn-delete-author-${author.id}`}
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(author.id, author.name)}
                    title="Eliminar"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <AuthorModal
          title="Crear Autor"
          form={form}
          formError={formError}
          loading={formLoading}
          onSubmit={handleCreate}
          onChange={handleFieldChange}
          onClose={closeModals}
          submitLabel="Crear Autor"
        />
      )}

      {/* Edit Modal */}
      {editingAuthor && (
        <AuthorModal
          title={`Editar: ${editingAuthor.name}`}
          form={form}
          formError={formError}
          loading={formLoading}
          onSubmit={handleUpdate}
          onChange={handleFieldChange}
          onClose={closeModals}
          submitLabel="Guardar Cambios"
        />
      )}
    </main>
  );
}

/* ─── AuthorModal ───────────────────────────────────────── */
function AuthorModal({
  title,
  form,
  formError,
  loading,
  onSubmit,
  onChange,
  onClose,
  submitLabel,
}: {
  title: string;
  form: AuthorForm;
  formError: string | null;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onChange: (field: keyof AuthorForm, value: string) => void;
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
            <div className="form-group">
              <label className="form-label">Nombre *</label>
              <input
                id="author-name"
                className="form-input"
                value={form.name}
                onChange={(e) => onChange("name", e.target.value)}
                placeholder="Nombre completo"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                id="author-email"
                type="email"
                className="form-input"
                value={form.email}
                onChange={(e) => onChange("email", e.target.value)}
                placeholder="correo@ejemplo.com"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Nacionalidad</label>
              <input
                id="author-nationality"
                className="form-input"
                value={form.nationality}
                onChange={(e) => onChange("nationality", e.target.value)}
                placeholder="País"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Año de nacimiento</label>
              <input
                id="author-birthyear"
                type="number"
                className="form-input"
                value={form.birthYear}
                onChange={(e) => onChange("birthYear", e.target.value)}
                placeholder="ej. 1927"
                min={1000}
                max={new Date().getFullYear()}
              />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: "0.75rem" }}>
            <label className="form-label">Biografía</label>
            <textarea
              id="author-bio"
              className="form-textarea"
              value={form.bio}
              onChange={(e) => onChange("bio", e.target.value)}
              placeholder="Breve descripción del autor..."
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button
              id="btn-submit-author"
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
