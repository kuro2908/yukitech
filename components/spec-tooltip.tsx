import { Info } from "lucide-react";

/** Giải thích thuật ngữ tại chỗ (F11) – hiện khi hover hoặc focus bàn phím. */
export function SpecTooltip({ text, label }: { text: string; label: string }) {
  return (
    <span className="group/tt relative inline-flex">
      <button type="button" className="text-subtle hover:text-primary focus:text-primary" aria-label={`Giải thích: ${label}`}>
        <Info className="size-3.5" />
      </button>
      <span
        role="tooltip"
        className="invisible absolute bottom-full left-1/2 z-30 mb-2 w-64 -translate-x-1/2 rounded-xl bg-ink p-3 text-xs leading-relaxed font-normal text-white opacity-0 shadow-pop transition group-hover/tt:visible group-hover/tt:opacity-100 group-focus-within/tt:visible group-focus-within/tt:opacity-100"
      >
        <strong className="mb-1 block text-[11px] tracking-wide text-sky-300 uppercase">{label}</strong>
        {text}
      </span>
    </span>
  );
}
