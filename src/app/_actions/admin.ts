"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/libs/prisma";
import { verifySession } from "@/libs/auth";

export type AdminActionResult = {
  success: boolean;
  message: string;
};

/**
 * 管理者権限をチェックする内部ヘルパー
 */
async function checkAdminAuth(): Promise<boolean> {
  const userId = await verifySession();
  if (!userId) return false;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  return user?.role === "ADMIN";
}

/**
 * ユーザーのアカウントステータス（ACTIVE / SUSPENDED）を切り替える
 */
export async function updateUserStatusAction(
  targetUserId: string,
  newStatus: "ACTIVE" | "SUSPENDED"
): Promise<AdminActionResult> {
  const isAdmin = await checkAdminAuth();
  if (!isAdmin) {
    return { success: false, message: "権限がありません。管理者のみ実行可能です。" };
  }

  try {
    // ターゲットユーザーの更新
    await prisma.user.update({
      where: { id: targetUserId },
      data: { status: newStatus },
    });

    // SUSPENDED（アカウント停止）にする場合、強制的に全セッションを破棄
    if (newStatus === "SUSPENDED") {
      await prisma.session.deleteMany({
        where: { userId: targetUserId },
      });
    }

    revalidatePath("/admin");
    return {
      success: true,
      message: `ユーザーを ${newStatus === "ACTIVE" ? "有効化" : "無効化"} しました。`,
    };
  } catch (error) {
    console.error("Update status error:", error);
    return { success: false, message: "アカウントステータス更新中にエラーが発生しました。" };
  }
}

/**
 * ログイン失敗回数超過によるアカウントロックを手動解除する
 */
export async function unlockUserAction(targetUserId: string): Promise<AdminActionResult> {
  const isAdmin = await checkAdminAuth();
  if (!isAdmin) {
    return { success: false, message: "権限がありません。管理者のみ実行可能です。" };
  }

  try {
    await prisma.user.update({
      where: { id: targetUserId },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    revalidatePath("/admin");
    return { success: true, message: "ユーザーのアカウントロックを解除しました。" };
  } catch (error) {
    console.error("Unlock user error:", error);
    return { success: false, message: "アカウントロック解除中にエラーが発生しました。" };
  }
}

/**
 * 特定ユーザーの全セッションを強制的に破棄（強制ログアウト）する
 */
export async function revokeUserSessionsAction(targetUserId: string): Promise<AdminActionResult> {
  const isAdmin = await checkAdminAuth();
  if (!isAdmin) {
    return { success: false, message: "権限がありません。管理者のみ実行可能です。" };
  }

  try {
    await prisma.session.deleteMany({
      where: { userId: targetUserId },
    });

    revalidatePath("/admin");
    return { success: true, message: "ユーザーのすべてのセッションを強制終了しました。" };
  } catch (error) {
    console.error("Revoke sessions error:", error);
    return { success: false, message: "セッション強制終了中にエラーが発生しました。" };
  }
}
