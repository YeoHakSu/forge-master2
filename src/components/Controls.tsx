import { useEffect, useRef, type ReactNode } from "react";
import {
  Sword,
  HardHat,
  Shirt,
  Hand,
  Footprints,
  Shield,
  Orbit,
  Gem,
  X,
} from "lucide-react";
export const itemIcons = [
  Sword,
  HardHat,
  Shirt,
  Hand,
  Footprints,
  Shield,
  Orbit,
  Gem,
];
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close?.();
      }}
    >
      <div className="dialogHead">
        <h2>{title}</h2>
        {close && (
          <button aria-label="닫기" onClick={close}>
            <X size={19} />
          </button>
        )}
      </div>
      {children}
    </dialog>
  );
}
export function Title({
  over,
  title,
  side,
}: {
  over: string;
  title: string;
  side?: ReactNode;
}) {
  return (
    <div className="sectionTitle">
      <div>
        <small>{over}</small>
        <h1>{title}</h1>
      </div>
      {side}
    </div>
  );
}
