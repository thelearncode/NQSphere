// The frame of every /auth page: the name of the app and one centred card.
export function AuthPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-muted/40 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <p className="text-center text-xl font-semibold tracking-tight">NQSphere</p>
        {children}
      </div>
    </div>
  );
}
