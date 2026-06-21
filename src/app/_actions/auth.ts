"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/libs/prisma";
import { comparePassword, hashPassword, createSession, logout } from "@/libs/auth";

export type AuthActionResult = {
  success: boolean;
  message: string;
};

/**
 * パスワード強度の判定ロジック (サーバー側での最終チェック)
 */
function isPasswordStrong(password: string): boolean {
  if (password.length < 8) return false;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasNonalphas = /[^A-Za-z0-9]/.test(password);
  return hasUpperCase && hasLowerCase && hasNumbers && hasNonalphas;
}

/**
 * ユーザー登録 (サインアップ) のサーバーアクション
 */
export async function signupAction(
  prevState: any,
  formData: FormData
): Promise<AuthActionResult> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;
  const name = formData.get("name") as string;

  if (!email || !password || !confirmPassword || !name) {
    return { success: false, message: "すべての項目を入力してください。" };
  }

  // メールアドレス簡易バリデーション
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, message: "有効なメールアドレスを入力してください。" };
  }

  // 確認用パスワード一致チェック
  if (password !== confirmPassword) {
    return { success: false, message: "確認用パスワードが一致しません。" };
  }

  // パスワード強度チェック
  if (!isPasswordStrong(password)) {
    return {
      success: false,
      message: "パスワード強度が不足しています。(8文字以上、大文字・小文字・数字・記号を全て含む必要があります)",
    };
  }

  try {
    // 重複チェック
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { success: false, message: "このメールアドレスは既に登録されています。" };
    }

    // ハッシュ化
    const hashedPassword = await hashPassword(password);

    // ユーザー作成
    await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: "USER", // デフォルトは一般ユーザー
      },
    });

    // 登録成功時は直接ログイン画面に促すか、ログイン状態にするが、安全のために一度ログイン画面にリダイレクトさせる
  } catch (error) {
    console.error("Signup error:", error);
    return { success: false, message: "ユーザー登録中にエラーが発生しました。" };
  }

  redirect("/?registered=true");
}

/**
 * ログインのサーバーアクション
 */
export async function loginAction(
  prevState: any,
  formData: FormData
): Promise<AuthActionResult> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const rememberMe = formData.get("rememberMe") === "on";

  if (!email || !password) {
    return { success: false, message: "メールアドレスとパスワードを入力してください。" };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // ユーザーが存在しない場合も、タイミング攻撃防御のためにハッシュ比較を行い、一般的なメッセージを返す
      await comparePassword(password, "$2b$10$invalidhashedpasswordplaceholder");
      return { success: false, message: "メールアドレスまたはパスワードが正しくありません。" };
    }

    // アカウントロック状態の確認
    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000);
      return {
        success: false,
        message: `ログイン失敗が連続したため、アカウントがロックされています。あと ${minutesLeft} 分後に再試行してください。`,
      };
    }

    // アカウント停止状態の確認
    if (user.status === "SUSPENDED") {
      return {
        success: false,
        message: "このアカウントは管理者によって停止されています。管理者にお問い合わせください。",
      };
    }

    // パスワード比較
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      // ログイン失敗回数を増やす
      const newAttempts = user.failedLoginAttempts + 1;
      let lockedUntil: Date | null = null;
      let message = "メールアドレスまたはパスワードが正しくありません。";

      if (newAttempts >= 5) {
        lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15分ロック
        message = "ログイン失敗が5回に達したため、アカウントを15分間ロックしました。";
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: newAttempts,
          lockedUntil,
        },
      });

      return { success: false, message };
    }

    // ログイン成功: ロック情報リセット
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    // セッション作成
    await createSession(user.id, rememberMe);

  } catch (error) {
    console.error("Login error:", error);
    return { success: false, message: "ログイン処理中にエラーが発生しました。" };
  }

  // ログイン成功時にダッシュボードへリダイレクト
  redirect("/dashboard");
}

/**
 * ログアウトのサーバーアクション
 */
export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/");
}
