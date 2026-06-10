import { type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const VALID_SORT_FIELDS = ["title", "publishedYear", "createdAt"] as const;
const VALID_ORDERS = ["asc", "desc"] as const;

type SortField = (typeof VALID_SORT_FIELDS)[number];
type SortOrder = (typeof VALID_ORDERS)[number];

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    // --- Query params ---
    const search = searchParams.get("search")?.trim() || undefined;
    const genre = searchParams.get("genre")?.trim() || undefined;
    const authorName = searchParams.get("authorName")?.trim() || undefined;

    const rawPage = parseInt(searchParams.get("page") ?? "1", 10);
    const rawLimit = parseInt(searchParams.get("limit") ?? "10", 10);

    const page = isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
    const limit = isNaN(rawLimit) || rawLimit < 1 ? 10 : Math.min(rawLimit, 50);

    const rawSortBy = searchParams.get("sortBy") ?? "createdAt";
    const sortBy: SortField = (VALID_SORT_FIELDS as readonly string[]).includes(rawSortBy)
      ? (rawSortBy as SortField)
      : "createdAt";

    const rawOrder = searchParams.get("order") ?? "desc";
    const order: SortOrder = (VALID_ORDERS as readonly string[]).includes(rawOrder)
      ? (rawOrder as SortOrder)
      : "desc";

    // --- Prisma where clause ---
    const where = {
      ...(search && {
        title: { contains: search, mode: "insensitive" as const },
      }),
      ...(genre && { genre }),
      ...(authorName && {
        author: { name: { contains: authorName, mode: "insensitive" as const } },
      }),
    };

    // --- Parallel count + data query ---
    const [total, data] = await Promise.all([
      prisma.book.count({ where }),
      prisma.book.findMany({
        where,
        include: {
          author: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { [sortBy]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return Response.json({
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error("[books/search] Error:", error);
    return Response.json(
      { error: "Error al buscar libros" },
      { status: 500 }
    );
  }
}
