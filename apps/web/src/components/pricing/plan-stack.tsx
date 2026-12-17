import type { TransferPlan } from "@private-cloud/backend/shared/plans";
import { useId } from "react";

const layers = { free: 1, plus: 2, pro: 3 };

export function PlanStack({ plan }: { plan: TransferPlan }) {
  const id = useId();
  const count = layers[plan];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 84 72"
      className="plan-stack size-[clamp(2.875rem,22svh-7rem,4rem)] overflow-visible motion-safe:transition-transform motion-safe:duration-300 group-aria-pressed:-translate-y-0.5"
      fill="none"
    >
      <defs>
        <linearGradient id={`${id}-face`} x1="0" x2=".8" y1=".1" y2="1">
          <stop stopColor="white" />
          <stop offset=".32" stopColor="var(--sheet-light)" />
          <stop offset="1" stopColor="var(--sheet)" />
        </linearGradient>
        <linearGradient id={`${id}-edge`}>
          <stop stopColor="var(--sheet)" />
          <stop offset=".08" stopColor="var(--sheet-shadow)" />
          <stop offset=".44" stopColor="var(--sheet)" />
          <stop offset=".5" stopColor="var(--sheet-light)" />
          <stop offset=".56" stopColor="var(--sheet)" />
          <stop offset=".91" stopColor="var(--sheet-shadow)" />
          <stop offset="1" stopColor="var(--sheet-light)" />
        </linearGradient>
        <g id={`${id}-layer`} strokeWidth=".9">
          <path
            d="M7 20v5q0 2 4 4l25 13q6 3 12 0l25-13q4-2 4-4v-5"
            fill={`url(#${id}-edge)`}
            stroke="var(--sheet)"
          />
          <path
            d="M36 3q6-3 12 0l25 13q8 4 0 8L48 37q-6 3-12 0L11 24q-8-4 0-8Z"
            fill={`url(#${id}-face)`}
            stroke="white"
            strokeOpacity=".8"
          />
          <path d="m18 19 23-12 11 5.5" stroke="white" strokeOpacity=".7" strokeLinecap="round" />
        </g>
      </defs>
      {Array.from({ length: count }, (_, index) => (
        <use
          key={index}
          href={`#${id}-layer`}
          y={14 + (count - 1) * 6 - index * 12}
          opacity={index === count - 1 ? 1 : 0.8}
        />
      ))}
    </svg>
  );
}
