export function PageHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header>
      <h1 className="text-[clamp(2.35rem,5vw,3.8rem)] leading-[1.05] font-semibold tracking-[-0.065em]">
        {title}
      </h1>
      {description && (
        <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
      )}
    </header>
  );
}
