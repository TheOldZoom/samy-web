export function PageIntro({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="grid gap-3 pb-8 pt-12 sm:gap-4 sm:pb-11 sm:pt-18">
      <h1 className="text-[38px] leading-[1.07] font-bold tracking-[-.055em] sm:text-[51px]">
        {title}
      </h1>
      {children && (
        <p className="max-w-[60ch] text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]">
          {children}
        </p>
      )}
    </header>
  );
}
