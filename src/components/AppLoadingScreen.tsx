export function AppLoadingScreen({ message }: { message: string }) {
  return (
    <main className="app-shell-background flex min-h-[100dvh] items-center justify-center bg-background px-6 text-foreground">
      <section role="status" aria-live="polite" className="flex w-full max-w-xs flex-col items-center text-center">
        <img src="/favicon.svg" alt="" className="h-20 w-20 rounded-[1.35rem] shadow-lg shadow-black/15" />
        <h1 className="mt-6 text-4xl leading-none">Progression</h1>
        <p className="mt-3 text-sm font-semibold text-muted-foreground">{message}</p>
        <div aria-hidden="true" className="mt-7 flex items-center gap-1.5">
          <span className="h-1.5 w-7 animate-pulse rounded-full bg-primary" />
          <span className="h-1.5 w-7 animate-pulse rounded-full bg-primary [animation-delay:150ms]" />
          <span className="h-1.5 w-7 animate-pulse rounded-full bg-primary [animation-delay:300ms]" />
        </div>
      </section>
    </main>
  );
}
