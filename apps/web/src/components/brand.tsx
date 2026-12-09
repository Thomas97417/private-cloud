import { Link } from "@tanstack/react-router";

export function Brand() {
  return (
    <Link
      to="/"
      className="inline-flex w-fit shrink-0 items-center gap-2.5 rounded-md"
    >
      <span
        aria-hidden="true"
        className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[0.7rem] bg-primary text-primary-foreground"
      >
        <span className="absolute left-[6px] top-[15px] h-[5px] w-[17px] -rotate-45 rounded-full bg-current/65" />
        <span className="absolute left-[13px] top-[16px] h-[5px] w-[17px] -rotate-45 rounded-full bg-current" />
      </span>
      <span className="text-[0.98rem] font-bold tracking-[-0.06em] sm:text-[1.07rem]">
        Private Cloud
      </span>
    </Link>
  );
}
