import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/components/home/home-page";
import { publicPageHead } from "@/lib/seo/head";

export const Route = createFileRoute("/")({
  head: publicPageHead,
  component: HomePage,
});
