import { NextResponse } from "next/server";
import { z } from "zod";
import { readDbAsync } from "@/lib/db/store";
import { isMongoDbConfigured } from "@/lib/db/mongo-sync";
import { connectMongo } from "@/lib/db/mongoose";
import { UserModel } from "@/models";

const checkEmailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

/**
 * Checks whether an email belongs to an existing verified account in MongoDB/store.
 * Returns only minimal UI routing state (`login` | `register`) without exposing account details.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = checkEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a valid email address" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    let isExistingVerified = false;

    if (isMongoDbConfigured()) {
      const conn = await connectMongo();
      if (conn) {
        const doc = await UserModel.findOne({
          email,
          status: { $ne: "deleted" },
        })
          .select({ emailVerified: 1 })
          .lean<{ emailVerified?: boolean } | null>();
        if (doc?.emailVerified) {
          isExistingVerified = true;
        }
      }
    }

    if (!isExistingVerified) {
      const db = await readDbAsync(true);
      const user = db.users.find(
        (u) => u.email.toLowerCase() === email && u.status !== "deleted"
      );
      if (user?.emailVerified) {
        isExistingVerified = true;
      }
    }

    return NextResponse.json({
      mode: isExistingVerified ? "login" : "register",
    });
  } catch {
    return NextResponse.json({ error: "Unable to verify email status" }, { status: 500 });
  }
}
