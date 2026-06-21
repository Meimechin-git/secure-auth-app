"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/libs/prisma";
import { verifySession } from "@/libs/auth";

export type SessionActionResult = {
  success: boolean;
  message: string;
};

/**
 * 特定のセッションを破棄（切断）するサーバーアクション
 */
export async function deleteSessionAction(targetSessionId: string): Promise<SessionActionResult> {
  const currentUserId = await verifySession();
  if (!currentUserId) {
    return { success: false, message: "セッションが無効です。再度ログインしてください。" };
  }

  try {
    // 削除対象のセッションを取得し、所有者を確認
    const targetSession = await prisma.session.findUnique({
      where: { id: targetSessionId },
    });

    if (!targetSession) {
      return { success: false, message: "指定されたセッションが見つかりません。" };
    }

    if (targetSession.userId !== currentUserId) {
      return { success: false, message: "他のユーザーのセッションを切断する権限がありません。" };
    }

    // セッションを削除
    await prisma.session.delete({
      where: { id: targetSessionId },
    });

    // 削除したセッションが現在のセッション（自身が現在操作中のブラウザ）であれば Cookie もクリア
    const cookieStore = await cookies();
    const currentSessionId = cookieStore.get("session_id")?.value;

    if (currentSessionId === targetSessionId) {
      cookieStore.set("session_id", "", {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 0,
        secure: process.env.NODE_ENV === "production",
      });
    }

    revalidatePath("/dashboard");
    return { success: true, message: "セッションを切断しました。" };
  } catch (error) {
    console.error("Delete session error:", error);
    return { success: false, message: "セッションの切断処理中にエラーが発生しました。" };
  }
}

/**
 * 現在のデバイス以外のすべてのセッションを切断するサーバーアクション
 */
export async function deleteOtherSessionsAction(): Promise<SessionActionResult> {
  const currentUserId = await verifySession();
  if (!currentUserId) {
    return { success: false, message: "セッションが無効です。再度ログインしてください。" };
  }

  try {
    const cookieStore = await cookies();
    const currentSessionId = cookieStore.get("session_id")?.value;

    if (!currentSessionId) {
      return { success: false, message: "現在のセッションIDが特定できません。" };
    }

    // 現在のセッションID以外の、このユーザーのセッションをすべて削除
    await prisma.session.deleteMany({
      where: {
        userId: currentUserId,
        id: {
          not: currentSessionId,
        },
      },
    });

    revalidatePath("/dashboard");
    return { success: true, message: "他のデバイスのセッションをすべて切断しました。" };
  } catch (error) {
    console.error("Delete other sessions error:", error);
    return { success: false, message: "他のセッションの切断処理中にエラーが発生しました。" };
  }
}
