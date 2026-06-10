import { type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function GET(
  _request: NextRequest,
  { params }: { params: Params }
) {
  const { id } = await params;

  try {
    // Fetch author + all books in one query
    const author = await prisma.author.findUnique({
      where: { id },
      include: {
        books: {
          orderBy: { publishedYear: "asc" },
        },
      },
    });

    if (!author) {
      return Response.json({ error: "Autor no encontrado" }, { status: 404 });
    }

    const books = author.books;

    if (books.length === 0) {
      return Response.json({
        authorId: author.id,
        authorName: author.name,
        totalBooks: 0,
        firstBook: null,
        latestBook: null,
        averagePages: null,
        genres: [],
        longestBook: null,
        shortestBook: null,
      });
    }

    // Books with known year for first/last
    const booksWithYear = books.filter((b) => b.publishedYear !== null);
    const firstBook =
      booksWithYear.length > 0
        ? {
            title: booksWithYear[0].title,
            year: booksWithYear[0].publishedYear!,
          }
        : null;
    const lastBookData = booksWithYear[booksWithYear.length - 1];
    const latestBook =
      booksWithYear.length > 0
        ? { title: lastBookData.title, year: lastBookData.publishedYear! }
        : null;

    // Average pages
    const booksWithPages = books.filter((b) => b.pages !== null && b.pages > 0);
    const averagePages =
      booksWithPages.length > 0
        ? Math.round(
            booksWithPages.reduce((sum, b) => sum + b.pages!, 0) /
              booksWithPages.length
          )
        : null;

    // Unique genres
    const genres = [
      ...new Set(books.map((b) => b.genre).filter(Boolean) as string[]),
    ];

    // Longest and shortest book (by pages)
    let longestBook = null;
    let shortestBook = null;
    if (booksWithPages.length > 0) {
      const sorted = [...booksWithPages].sort((a, b) => b.pages! - a.pages!);
      longestBook = { title: sorted[0].title, pages: sorted[0].pages! };
      shortestBook = {
        title: sorted[sorted.length - 1].title,
        pages: sorted[sorted.length - 1].pages!,
      };
    }

    return Response.json({
      authorId: author.id,
      authorName: author.name,
      totalBooks: books.length,
      firstBook,
      latestBook,
      averagePages,
      genres,
      longestBook,
      shortestBook,
    });
  } catch (error) {
    console.error("[authors/stats] Error:", error);
    return Response.json(
      { error: "Error al obtener estadísticas del autor" },
      { status: 500 }
    );
  }
}
