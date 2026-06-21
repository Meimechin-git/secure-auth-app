import { cookies, headers } from "next/headers";
import * as bcrypt from "bcryptjs";
import { prisma } from "./prisma";

// セッションのデフォルト有効期限 (3時間)
export const DEFAULT_SESSION_MAX_AGE = 60 * 60 * 3;
// Remember Me 有効時のセッション有効期限 (30日間)
export const REMEMBER_ME_SESSION_MAX_AGE = 60 * 60 * 24 * 30;

/**
 * パスワードを bcrypt でハッシュ化する
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

/**
 * 入力されたパスワードとハッシュ値を比較する
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * セッションを新規作成して Cookie にセットする
 */
export async function createSession(
  userId: string,
  rememberMe: boolean = false
): Promise<string> {
  const sessionMaxAgeSeconds = rememberMe ? REMEMBER_ME_SESSION_MAX_AGE : DEFAULT_SESSION_MAX_AGE;
  
  const headersList = await headers();
  const userAgent = headersList.get("user-agent") || "Unknown Device";
  const ipAddress =
    headersList.get("x-forwarded-for")?.split(",")[0] ||
    headersList.get("x-real-ip") ||
    "127.0.0.1";

  const session = await prisma.session.create({
    data: {
      id: crypto.randomUUID(),
      userId,
      userAgent,
      ipAddress,
      expiresAt: new Date(Date.now() + sessionMaxAgeSeconds * 1000),
    },
  });

  const cookieStore = await cookies();
  cookieStore.set("session_id", session.id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: sessionMaxAgeSeconds,
    secure: process.env.NODE_ENV === "production",
  });

  return session.id;
}

/**
 * Cookie の session_id を検証し、有効な場合はユーザーIDを返す。期限も自動的に延長する。
 */
export async function verifySession(): Promise<string | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session_id")?.value;

  if (!sessionId) return null;

  try {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        user: {
          select: {
            status: true,
          }
        }
      }
    });

    const now = new Date();
    
    // セッションが存在しない、有効期限切れ、またはユーザーが停止(SUSPENDED)状態の場合は無効
    if (!session || session.expiresAt <= now || session.user.status === "SUSPENDED") {
      if (sessionId) {
        await prisma.session.deleteMany({ where: { id: sessionId } }).catch(() => {});
      }
      return null;
    }

    return session.userId;
  } catch (error) {
    console.error("verifySession error:", error);
    return null;
  }
}

/**
 * 現在のセッションを破棄し、ログアウトする
 */
export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session_id")?.value;

  if (sessionId) {
    await prisma.session.deleteMany({ where: { id: sessionId } });
  }

  cookieStore.set("session_id", "", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });
}
