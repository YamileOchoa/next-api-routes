"use client";

import { useState, useEffect, useCallback, use } from "react";

/* ─── Types ─────────────────────────────────────────────── */
interface BookItem {
  id: string;
  title: string;
  genre: string | null;
  publishedYear: number | null;
  pages: number | null;
  isbn: string | null;
  description: string | null;
  authorId: string;
}

interface Author {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  nationality: string | null;
  birthYear: number | null;
  books: BookItem[];
  _count: { books: number };
}

interface Stats {
  authorId: string;
  authorName: string;
  totalBooks: number;
  firstBook: { title: string; year: number } | null;
  latestBook: { title: string; year: number } | null;
  averagePages: number | null;
  genres: string[];
  longestBook: { title: string; pages: number } | null;
  shortestBook: { title: string; pages: number } | null;
}

interface AuthorForm {
  name: string;
  email: string;
  bio: string;
  nationality: string;
  birthYear: string;
}

interface BookForm {
  title: string;
  description: string;
  isbn: string;
  publishedYear: string;
  genre: string;
  pages: string;
}

const GENRES = [
  "Novela","Cuento","Poesía","Ensayo","Periodismo","Ciencia Ficción",
  "Fantasía","Terror","Romance","Historia","Autobiografía","Filosofía",
  "Drama","Aventura","Otro",
];

/* ─── Component ─────────────────────────────────────────── */
export default function AuthorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [author, setAuthor] = useState<Author | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Edit author
  const [showEdit, setShowEdit] = useState(false);
  const [authorForm, setAuthorForm] = useState<AuthorForm>({ name: "", email: "", bio: "", nationality: "", birthYear: "" });
  const [authorFormError, setAuthorFormError] = useState<string | null>(null);
  const [authorFormLoading, setAuthorFormLoading] = useState(false);

  // Add book modal
  const [showAddBook, setShowAddBook] = useState(false);
  const [bookForm, setBookForm] = useState<BookForm>({ title: "", description: "", isbn: "", publishedYear: "", genre: "", pages: "" });
  const [bookFormError, setBookFormError] = useState<string | null>(null);
  const [bookFormLoading, setBookFormLoading] = useState(false);

  // Edit book modal
  const [editingBook, setEditingBook] = useState<BookItem | null>(null);
  const [editBookForm, setEditBookForm] = useState<BookForm>({ title: "", description: "", isbn: "", publishedYear: "", genre: "", pages: "" });
  const [editBookError, setEditBookError] = useState<string | null>(null);
  const [editBookLoading, setEditBookLoading] = useState(false);

  /* ── Fetch ── */
  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [authorRes, statsRes] = await Promise.all([
        fetch(`/api/authors/${id}`),
        fetch(`/api/authors/${id}/stats`),
      ]);
      if (authorRes.status === 404) { setNotFound(true); return; }
      if (!authorRes.ok) throw new Error();
      const authorData: Author = await authorRes.json();
      setAuthor(authorData);
      setAuthorForm({
        name: authorData.name,
        email: authorData.email,
        bio: authorData.bio ?? "",
        nationality: authorData.nationality ?? "",
        birthYear: authorData.birthYear?.toString() ?? "",
      });
      if (statsRes.ok) {
        setStats(await statsRes.json());
      }
    } catch {
      setError("Error al cargar los datos del autor.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* ── Update author ── */
  const handleUpdateAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthorFormError(null);
    setAuthorFormLoading(true);
    try {
      const res = await fetch(`/api/authors/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...authorForm,
          birthYear: authorForm.birthYear ? parseInt(authorForm.birthYear) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al actualizar");
      setShowEdit(false);
      fetchAll();
    } catch (err: unknown) {
      setAuthorFormError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setAuthorFormLoading(false);
    }
  };

  /* ── Add book ── */
  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookFormError(null);
    setBookFormLoading(true);
    try {
      const res = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...bookForm,
          authorId: id,
          publishedYear: bookForm.publishedYear ? parseInt(bookForm.publishedYear) : null,
          pages: bookForm.pages ? parseInt(bookForm.pages) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al agregar libro");
      setShowAddBook(false);
      setBookForm({ title: "", description: "", isbn: "", publishedYear: "", genre: "", pages: "" });
      fetchAll();
    } catch (err: unknown) {
      setBookFormError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setBookFormLoading(false);
    }
  };

  /* ── Edit book ── */
  const openEditBook = (book: BookItem) => {
    setEditingBook(book);
    setEditBookForm({
      title: book.title,
      description: book.description ?? "",
      isbn: book.isbn ?? "",
      publishedYear: book.publishedYear?.toString() ?? "",
      genre: book.genre ?? "",
      pages: book.pages?.toString() ?? "",
    });
    setEditBookError(null);
  };

  const handleEditBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    setEditBookError(null);
    setEditBookLoading(true);
    try {
      const res = await fetch(`/api/books/${editingBook.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editBookForm,
          authorId: id,
          publishedYear: editBookForm.publishedYear ? parseInt(editBookForm.publishedYear) : null,
          pages: editBookForm.pages ? parseInt(editBookForm.pages) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al actualizar libro");
      setEditingBook(null);
      fetchAll();
    } catch (err: unknown) {
      setEditBookError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setEditBookLoading(false);
    }
  };

  /* ── Delete book ── */
  const handleDeleteBook = async (bookId: string, title: string) => {
    if (!confirm(`¿Eliminar "${title}"?`)) return;
    try {
      const res = await fetch(`/api/books/${bookId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      fetchAll();
    } catch {
      alert("Error al eliminar el libro.");
    }
  };

  /* ── Render states ── */
  if (loading) {
    return (
      <main className="page-container">
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="skeleton" style={{ height: "32px", width: "40%", borderRadius: "8px" }} />
          <div className="skeleton" style={{ height: "16px", width: "60%", borderRadius: "8px" }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px,1fr))", gap: "1rem", marginTop: "1rem" }}>
            {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: "80px", borderRadius: "12px" }} />)}
          </div>
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="page-container">
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <p className="empty-title">Autor no encontrado</p>
          <p className="empty-text">El autor que buscas no existe o fue eliminado.</p>
          <a href="/" className="btn btn-primary" style={{ marginTop: "1rem" }}>← Volver al Dashboard</a>
        </div>
      </main>
    );
  }

  if (error || !author) {
    return (
      <main className="page-container">
        <div className="alert alert-error">{error ?? "Error desconocido"}</div>
        <button className="btn btn-ghost" onClick={fetchAll}>Reintentar</button>
      </main>
    );
  }

  return (
    <main className="page-container">
      {/* Breadcrumb */}
      <div style={{ marginBottom: "1.5rem" }}>
        <a href="/" style={{ color: "var(--text-secondary)", textDecoration: "none", fontSize: "0.875rem" }}>
          ← Dashboard
        </a>
      </div>

      {/* Author Header */}
      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
              <h1 className="page-title" style={{ margin: 0 }}>{author.name}</h1>
              {author.nationality && <span className="badge badge-blue">{author.nationality}</span>}
            </div>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", margin: "0 0 0.5rem" }}>
              {author.email}
              {author.birthYear && ` · Nacido en ${author.birthYear}`}
            </p>
            {author.bio && (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", margin: 0, lineHeight: 1.6 }}>
                {author.bio}
              </p>
            )}
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexShrink: 0 }}>
            <button
              id="btn-edit-author"
              className="btn btn-ghost"
              onClick={() => { setAuthorFormError(null); setShowEdit(true); }}
            >
              ✏️ Editar
            </button>
            <button
              id="btn-add-book"
              className="btn btn-primary"
              onClick={() => { setBookFormError(null); setShowAddBook(true); }}
            >
              + Agregar Libro
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="section">
          <h2 className="section-title" style={{ marginBottom: "1rem" }}>📊 Estadísticas</h2>
          <div className="stats-grid" style={{ marginBottom: "1rem" }}>
            <div className="stat-card">
              <div className="stat-value">{stats.totalBooks}</div>
              <div className="stat-label">Total Libros</div>
            </div>
            {stats.averagePages !== null && (
              <div className="stat-card">
                <div className="stat-value">{stats.averagePages}</div>
                <div className="stat-label">Páginas Prom.</div>
              </div>
            )}
            {stats.firstBook && (
              <div className="stat-card">
                <div className="stat-value">{stats.firstBook.year}</div>
                <div className="stat-label">Primer Libro</div>
              </div>
            )}
            {stats.latestBook && (
              <div className="stat-card">
                <div className="stat-value">{stats.latestBook.year}</div>
                <div className="stat-label">Último Libro</div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
            {stats.genres.length > 0 && (
              <div className="card">
                <p className="card-title">🎭 Géneros</p>
                <div className="genre-tags">
                  {stats.genres.map((g) => (
                    <span key={g} className="badge badge-purple">{g}</span>
                  ))}
                </div>
              </div>
            )}
            {stats.longestBook && (
              <div className="card">
                <p className="card-title">📖 Libro más largo</p>
                <p style={{ color: "var(--text-primary)", fontWeight: 600, margin: "0 0 0.2rem", fontSize: "0.9rem" }}>
                  {stats.longestBook.title}
                </p>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", margin: 0 }}>
                  {stats.longestBook.pages} páginas
                </p>
              </div>
            )}
            {stats.shortestBook && stats.shortestBook.title !== stats.longestBook?.title && (
              <div className="card">
                <p className="card-title">📄 Libro más corto</p>
                <p style={{ color: "var(--text-primary)", fontWeight: 600, margin: "0 0 0.2rem", fontSize: "0.9rem" }}>
                  {stats.shortestBook.title}
                </p>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", margin: 0 }}>
                  {stats.shortestBook.pages} páginas
                </p>
              </div>
            )}
            {stats.firstBook && (
              <div className="card">
                <p className="card-title">🕐 Primer libro publicado</p>
                <p style={{ color: "var(--text-primary)", fontWeight: 600, margin: "0 0 0.2rem", fontSize: "0.9rem" }}>
                  {stats.firstBook.title}
                </p>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", margin: 0 }}>{stats.firstBook.year}</p>
              </div>
            )}
            {stats.latestBook && (
              <div className="card">
                <p className="card-title">🆕 Último libro publicado</p>
                <p style={{ color: "var(--text-primary)", fontWeight: 600, margin: "0 0 0.2rem", fontSize: "0.9rem" }}>
                  {stats.latestBook.title}
                </p>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", margin: 0 }}>{stats.latestBook.year}</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="divider" />

      {/* Books List */}
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">
            <span>📚</span> Libros ({author._count.books})
          </h2>
        </div>

        {author.books.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <p className="empty-title">Sin libros registrados</p>
            <p className="empty-text">Agrega el primer libro con el botón de arriba.</p>
          </div>
        ) : (
          <div className="list-container">
            {author.books.map((book) => (
              <div key={book.id} className="list-item">
                <div className="list-item-info">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.2rem" }}>
                    <p className="list-item-title" style={{ margin: 0 }}>{book.title}</p>
                    {book.genre && <span className="badge badge-purple">{book.genre}</span>}
                  </div>
                  <p className="list-item-meta">
                    {book.publishedYear && `${book.publishedYear}`}
                    {book.pages && ` · ${book.pages} págs.`}
                    {book.isbn && ` · ISBN: ${book.isbn}`}
                  </p>
                </div>
                <div className="list-item-actions">
                  <button
                    id={`btn-edit-book-${book.id}`}
                    className="btn btn-ghost btn-sm"
                    onClick={() => openEditBook(book)}
                    title="Editar libro"
                  >
                    ✏️
                  </button>
                  <button
                    id={`btn-delete-book-${book.id}`}
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteBook(book.id, book.title)}
                    title="Eliminar libro"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Author Modal */}
      {showEdit && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowEdit(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Editar Autor</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            {authorFormError && <div className="alert alert-error">{authorFormError}</div>}
            <form onSubmit={handleUpdateAuthor}>
              <div className="form-grid" style={{ marginBottom: "0.75rem" }}>
                <div className="form-group">
                  <label className="form-label">Nombre *</label>
                  <input id="edit-author-name" className="form-input" value={authorForm.name}
                    onChange={(e) => setAuthorForm((p) => ({ ...p, name: e.target.value }))}
                    required placeholder="Nombre completo" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input id="edit-author-email" type="email" className="form-input" value={authorForm.email}
                    onChange={(e) => setAuthorForm((p) => ({ ...p, email: e.target.value }))}
                    required placeholder="correo@ejemplo.com" />
                </div>
                <div className="form-group">
                  <label className="form-label">Nacionalidad</label>
                  <input id="edit-author-nationality" className="form-input" value={authorForm.nationality}
                    onChange={(e) => setAuthorForm((p) => ({ ...p, nationality: e.target.value }))}
                    placeholder="País" />
                </div>
                <div className="form-group">
                  <label className="form-label">Año de nacimiento</label>
                  <input id="edit-author-birthyear" type="number" className="form-input" value={authorForm.birthYear}
                    onChange={(e) => setAuthorForm((p) => ({ ...p, birthYear: e.target.value }))}
                    placeholder="ej. 1927" min={1000} max={new Date().getFullYear()} />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: "0.75rem" }}>
                <label className="form-label">Biografía</label>
                <textarea id="edit-author-bio" className="form-textarea" value={authorForm.bio}
                  onChange={(e) => setAuthorForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Breve descripción..." />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowEdit(false)}>Cancelar</button>
                <button id="btn-submit-edit-author" type="submit" className="btn btn-primary" disabled={authorFormLoading}>
                  {authorFormLoading ? "Guardando..." : "Guardar Cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Book Modal */}
      {showAddBook && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowAddBook(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Agregar Libro a {author.name}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAddBook(false)}>✕</button>
            </div>
            {bookFormError && <div className="alert alert-error">{bookFormError}</div>}
            <form onSubmit={handleAddBook}>
              <div className="form-grid" style={{ marginBottom: "0.75rem" }}>
                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label className="form-label">Título *</label>
                  <input id="add-book-title" className="form-input" value={bookForm.title}
                    onChange={(e) => setBookForm((p) => ({ ...p, title: e.target.value }))}
                    required minLength={3} placeholder="Título del libro" />
                </div>
                <div className="form-group">
                  <label className="form-label">Género</label>
                  <select id="add-book-genre" className="form-select" value={bookForm.genre}
                    onChange={(e) => setBookForm((p) => ({ ...p, genre: e.target.value }))}>
                    <option value="">Sin género</option>
                    {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Año publicación</label>
                  <input id="add-book-year" type="number" className="form-input" value={bookForm.publishedYear}
                    onChange={(e) => setBookForm((p) => ({ ...p, publishedYear: e.target.value }))}
                    placeholder="ej. 1967" min={1000} max={new Date().getFullYear() + 5} />
                </div>
                <div className="form-group">
                  <label className="form-label">Páginas</label>
                  <input id="add-book-pages" type="number" className="form-input" value={bookForm.pages}
                    onChange={(e) => setBookForm((p) => ({ ...p, pages: e.target.value }))}
                    placeholder="Nº páginas" min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">ISBN</label>
                  <input id="add-book-isbn" className="form-input" value={bookForm.isbn}
                    onChange={(e) => setBookForm((p) => ({ ...p, isbn: e.target.value }))}
                    placeholder="ISBN-13" />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: "0.75rem" }}>
                <label className="form-label">Descripción</label>
                <textarea id="add-book-description" className="form-textarea" value={bookForm.description}
                  onChange={(e) => setBookForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Sinopsis..." />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddBook(false)}>Cancelar</button>
                <button id="btn-submit-add-book" type="submit" className="btn btn-primary" disabled={bookFormLoading}>
                  {bookFormLoading ? "Guardando..." : "Agregar Libro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Book Modal */}
      {editingBook && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditingBook(null)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Editar: {editingBook.title}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingBook(null)}>✕</button>
            </div>
            {editBookError && <div className="alert alert-error">{editBookError}</div>}
            <form onSubmit={handleEditBook}>
              <div className="form-grid" style={{ marginBottom: "0.75rem" }}>
                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label className="form-label">Título *</label>
                  <input id="edit-book-title" className="form-input" value={editBookForm.title}
                    onChange={(e) => setEditBookForm((p) => ({ ...p, title: e.target.value }))}
                    required minLength={3} placeholder="Título del libro" />
                </div>
                <div className="form-group">
                  <label className="form-label">Género</label>
                  <select id="edit-book-genre" className="form-select" value={editBookForm.genre}
                    onChange={(e) => setEditBookForm((p) => ({ ...p, genre: e.target.value }))}>
                    <option value="">Sin género</option>
                    {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Año publicación</label>
                  <input id="edit-book-year" type="number" className="form-input" value={editBookForm.publishedYear}
                    onChange={(e) => setEditBookForm((p) => ({ ...p, publishedYear: e.target.value }))}
                    placeholder="ej. 1967" min={1000} max={new Date().getFullYear() + 5} />
                </div>
                <div className="form-group">
                  <label className="form-label">Páginas</label>
                  <input id="edit-book-pages" type="number" className="form-input" value={editBookForm.pages}
                    onChange={(e) => setEditBookForm((p) => ({ ...p, pages: e.target.value }))}
                    placeholder="Nº páginas" min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">ISBN</label>
                  <input id="edit-book-isbn" className="form-input" value={editBookForm.isbn}
                    onChange={(e) => setEditBookForm((p) => ({ ...p, isbn: e.target.value }))}
                    placeholder="ISBN-13" />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: "0.75rem" }}>
                <label className="form-label">Descripción</label>
                <textarea id="edit-book-description" className="form-textarea" value={editBookForm.description}
                  onChange={(e) => setEditBookForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Sinopsis..." />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setEditingBook(null)}>Cancelar</button>
                <button id="btn-submit-edit-book" type="submit" className="btn btn-primary" disabled={editBookLoading}>
                  {editBookLoading ? "Guardando..." : "Guardar Cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
