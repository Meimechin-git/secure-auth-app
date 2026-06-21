import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/libs/prisma";
import { verifySession } from "@/libs/auth";
import {
  updateUserStatusAction,
  unlockUserAction,
  revokeUserSessionsAction,
} from "../_actions/admin";

// キャッシュを無効化
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const userId = await verifySession();
  
  if (!userId) {
    redirect("/");
  }

  // 管理者権限のチェック
  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (currentUser?.role !== "ADMIN") {
    // 管理者でなければ一般ダッシュボードへリダイレクト
    redirect("/dashboard");
  }

  // 全ユーザーの一覧と、セッション数の集計を取得
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { sessions: true },
      },
    },
  });

  const now = new Date();

  return (
    <div className="flex-1 flex flex-col max-w-6xl w-full mx-auto p-4 md:p-8 bg-bg-gray">
      {/* ヘッダー */}
      <header className="flex justify-between items-center pb-6 border-b border-border-light">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-text-primary">
            管理者制御パネル
          </h1>
          <p className="text-text-secondary text-sm mt-1">
            システム全体のユーザーの監視、アカウント停止、ロック解除、セッションの強制終了を行えます。
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/dashboard"
            className="px-4 py-2 text-sm font-bold rounded-none bg-white hover:bg-slate-50 text-text-dark border border-gray-300 shadow-none transition duration-200"
          >
            ダッシュボードへ戻る
          </Link>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="flex-1 mt-8">
        <div className="p-6 bg-panel-white border border-border-light rounded-none shadow-none overflow-x-auto">
          <h2 className="text-base font-bold text-text-primary mb-6 flex items-center gap-2">
            <span className="h-2 w-2 bg-black"></span>
            登録ユーザー一覧 ({users.length}名)
          </h2>

          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-300 text-xs text-gray-600 uppercase tracking-wider">
                <th className="pb-3 font-bold">ユーザー情報</th>
                <th className="pb-3 font-bold">権限</th>
                <th className="pb-3 font-bold">セッション数</th>
                <th className="pb-3 font-bold">ステータス</th>
                <th className="pb-3 font-bold">ログインロック</th>
                <th className="pb-3 font-bold text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {users.map((u) => {
                const isLocked = u.lockedUntil && u.lockedUntil > now;
                const isSuspended = u.status === "SUSPENDED";
                const isSelf = u.id === userId;

                return (
                  <tr key={u.id} className="hover:bg-gray-50/50 transition">
                    {/* ユーザー情報 */}
                    <td className="py-4 pr-3">
                      <div className="font-bold text-text-primary">
                        {u.name} {isSelf && <span className="text-[9px] bg-black text-white px-1.5 py-0.5 ml-1 font-bold border border-black rounded-none">自分</span>}
                      </div>
                      <div className="text-slate-500 text-xs mt-0.5">{u.email}</div>
                    </td>

                    {/* 権限 */}
                    <td className="py-4 pr-3">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-bold rounded-none border ${
                        u.role === "ADMIN" ? "bg-gray-100 text-gray-800 border-gray-350" : "bg-white text-gray-500 border-gray-200"
                      }`}>
                        {u.role === "ADMIN" ? "管理者" : "一般"}
                      </span>
                    </td>

                    {/* セッション数 */}
                    <td className="py-4 pr-3 text-slate-700">
                      <span className="font-bold">{u._count.sessions}</span> 個の接続
                    </td>

                    {/* ステータス */}
                    <td className="py-4 pr-3">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-bold rounded-none border ${
                        isSuspended ? "bg-black text-white border-black" : "bg-gray-100 text-gray-850 border-gray-300"
                      }`}>
                        {isSuspended ? "停止中" : "アクティブ"}
                      </span>
                    </td>

                    {/* ログインロック */}
                    <td className="py-4 pr-3">
                      {isLocked ? (
                        <div className="text-black text-xs font-bold">
                          <span>ロック中</span>
                          <div className="text-slate-500 text-[10px] mt-0.5 font-normal">
                            期限: {new Date(u.lockedUntil!).toLocaleTimeString("ja-JP")}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-xs">なし (失敗: {u.failedLoginAttempts}回)</span>
                      )}
                    </td>

                    {/* 操作ボタン */}
                    <td className="py-4 text-right space-x-2">
                      {/* ロック解除ボタン */}
                      {isLocked && (
                        <form action={async () => {
                          "use server";
                          await unlockUserAction(u.id);
                        }} className="inline">
                          <button
                            type="submit"
                            className="px-2.5 py-1 text-xs font-bold rounded-none bg-white hover:bg-gray-50 text-black border border-gray-300 transition duration-200"
                          >
                            ロック解除
                          </button>
                        </form>
                      )}

                      {/* アカウント停止 / 有効化ボタン */}
                      {!isSelf && (
                        <form
                          action={async () => {
                            "use server";
                            await updateUserStatusAction(u.id, isSuspended ? "ACTIVE" : "SUSPENDED");
                          }}
                          className="inline"
                        >
                          <button
                            type="submit"
                            className="px-2.5 py-1 text-xs font-bold rounded-none bg-white hover:bg-gray-50 text-black border border-gray-300 transition duration-200"
                          >
                            {isSuspended ? "有効化" : "アカウント停止"}
                          </button>
                        </form>
                      )}

                      {/* 全セッション強制切断ボタン */}
                      {u._count.sessions > 0 && (
                        <form action={async () => {
                          "use server";
                          await revokeUserSessionsAction(u.id);
                        }} className="inline">
                          <button
                            type="submit"
                            className="px-2.5 py-1 text-xs font-bold rounded-none bg-white hover:bg-gray-50 text-black border border-gray-300 transition duration-200"
                          >
                            セッション強制切断
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
