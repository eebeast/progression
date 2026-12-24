import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function PlanSheet({ title, close, children }: { title: string; close(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => dialog.close?.();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}
      className="mx-auto my-auto max-h-[90dvh] w-[min(28rem,94vw)] rounded-2xl border-2 border-border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/70">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="min-w-0 break-words text-3xl">{title}</h2>
        <button className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-muted" onClick={close} aria-label="Close"><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}
