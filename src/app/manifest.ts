import type { MetadataRoute } from "next";

// Lets parents add the app to the home screen so child mode runs without browser controls.
// No service worker: the MVP streams audio online (plan R22, R25).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Audio Stories",
    short_name: "Stories",
    start_url: "/parent",
    display: "standalone",
    background_color: "#fef3c7",
    theme_color: "#4f46e5",
    icons: [{ src: "/icons/book.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
