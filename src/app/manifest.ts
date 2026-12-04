import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KORTA — By CJTP Systems",
    short_name: "KORTA",
    description:
      "Guarda tu corte, suma premios y recibe recordatorios de tu barbero sin instalar apps.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#f59e0b",
    icons: [
      {
        src: "/korta-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
