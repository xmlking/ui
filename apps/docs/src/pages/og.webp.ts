import type { APIRoute } from "astro";
import { ImageResponse } from "takumi-js/response";

import { ogImage } from "#components/og-image";

/** The home page's Open Graph image, prerendered to og.webp. */
export const GET: APIRoute = () =>
  new ImageResponse(
    ogImage({
      title: "Component suites for shadcn",
      description: "Form fields, primitives and a Better Auth UI, built on Vercel UI SDK.",
    }),
    { width: 1200, height: 630, format: "webp" },
  );
