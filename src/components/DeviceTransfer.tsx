import { useEffect, useState } from "react";
import { useGameEngine } from "../hooks/useGameEngine";
import { validate } from "../engine/world";
import { stageName } from "../utils/format";
import { Dialog } from "./Controls";
async function pack(text: string) {
  const blob = await new Response(
    new Blob([text]).stream().pipeThrough(new CompressionStream("gzip")),
  ).arrayBuffer();
  return btoa(
    Array.from(new Uint8Array(blob), (n) => String.fromCharCode(n)).join(""),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
async function unpack(s: string) {
  if (s.length > 100000 || !/^[A-Za-z0-9_-]+$/.test(s))
    throw Error("이어하기 링크가 손상되었습니다.");
  const bytes = Uint8Array.from(
    atob(s.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
  const reader = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();
  let text = "",
    size = 0;
  const decoder = new TextDecoder();
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.length;
    if (size > 1000000) {
      await reader.cancel();
      throw Error("세이브 크기 초과");
    }
    text += decoder.decode(part.value, { stream: true });
  }
  return text + decoder.decode();
}
export function TransferOut() {
  const { game } = useGameEngine(),
    [url, set] = useState(""),
    [qr, image] = useState(""),
    [msg, note] = useState("");
  return (
    <div className="transfer">
      <button
        onClick={async () => {
          try {
            const link =
              location.origin +
              "/#continue=" +
              (await pack(JSON.stringify({ ...game, saved: Date.now() })));
            set(link);
            const QR = await import("qrcode");
            image(
              await QR.toDataURL(link, {
                width: 240,
                errorCorrectionLevel: "L",
              }),
            );
          } catch {
            note("QR을 만들 수 없으면 이어하기 링크 또는 JSON을 이용하세요.");
          }
        }}
      >
        다른 기기에서 이어하기
      </button>
      {url && (
        <>
          <p>현재 진행을 담은 링크입니다. 본인 기기로 보내세요.</p>
          {qr && <img src={qr} alt="기기 이어하기 QR 코드" />}
          <input
            aria-label="이어하기 링크"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
          />
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                note("복사했습니다.");
              } catch {
                note("링크를 선택해 복사하세요.");
              }
            }}
          >
            링크 복사
          </button>
        </>
      )}
      <small>{msg}</small>
    </div>
  );
}
export function TransferIn() {
  const { restore } = useGameEngine(),
    [text, set] = useState(""),
    [msg, note] = useState("");
  useEffect(() => {
    if (!location.hash.startsWith("#continue=")) return;
    const token = location.hash.slice(10);
    history.replaceState(null, "", location.pathname + location.search);
    unpack(token)
      .then((raw) => {
        const s = validate(JSON.parse(raw));
        set(raw);
        note("대장간 Lv." + s.level + " · 스테이지 " + stageName(s.stage));
      })
      .catch(() => note("이어하기 링크를 읽을 수 없습니다."));
  }, []);
  if (!msg) return null;
  return (
    <Dialog title="이 기기에서 이어하기" close={() => note("")}>
      <p>{msg}</p>
      {text && (
        <>
          <p>가져온 진행으로 이 기기의 세이브를 교체합니다.</p>
          <button
            className="primary"
            onClick={() => {
              restore(text);
              note("");
            }}
          >
            진행 가져오기
          </button>
        </>
      )}
    </Dialog>
  );
}
