import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const usersCount = await prisma.user.count();
    return Response.json({
      status: "ok",
      database: "connected",
      usersCount,
    });
  } catch (error) {
    console.error("Healthcheck error:", error);
    return Response.json(
      {
        status: "error",
        database: "disconnected",
      },
      { status: 500 }
    );
  }
}
