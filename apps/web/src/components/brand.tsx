import { Link } from "@tanstack/react-router";

export function Brand() {
  return (
    <Link
      to="/"
      aria-label="Fugace"
      className="inline-flex min-h-9 w-fit shrink-0 items-center rounded-md"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 423 100"
        className="h-6 w-auto sm:h-7 lg:h-8"
      >
        <use href="/logo.svg#fugace" />
      </svg>
    </Link>
  );
}
