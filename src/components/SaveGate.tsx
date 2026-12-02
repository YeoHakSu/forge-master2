import { useEffect, useState, type ReactNode } from "react";
export function SaveGate({ children }: { children: ReactNode }) {
  const [owner, set] = useState(false),
    [waiting, wait] = useState(false);
  useEffect(() => {
    let dead = false,
      release = () => {};
    const abort = new AbortController();
    if (!navigator.locks) {
      wait(true);
      return;
    }
    navigator.locks
      .request(
        "epoch-forge-world-writer",
        { signal: abort.signal },
        async () => {
          if (dead) return;
          set(true);
          await new Promise<void>((done) => {
            release = done;
          });
        },
      )
      .catch(() => {});
    const timer = setTimeout(() => wait(true), 400);
    return () => {
      dead = true;
      clearTimeout(timer);
      abort.abort();
      release();
    };
  }, []);
  if (owner) return <>{children}</>;
  return (
    <div className="dailyPage">
      <main>
        <h1>{waiting ? "본편 저장 보호" : "원정대 준비 중"}</h1>
        {waiting && (
          <p>
            {navigator.locks
              ? "다른 탭에서 본편을 플레이 중입니다. 그 탭을 닫으면 여기서 최신 진행을 이어갑니다."
              : "이 브라우저에서 안전한 저장 잠금을 사용할 수 없습니다. 최신 브라우저로 열어 주세요."}
          </p>
        )}
        <a href="/?daily=today">오늘의 대장간 열기 ↗</a>
      </main>
    </div>
  );
}
