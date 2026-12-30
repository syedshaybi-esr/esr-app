import Image, { type ImageProps } from "next/image";

// Photos from our Supabase bucket and Unsplash go through Next.js image optimisation (resized to the size they're
// shown at, served as WebP and cached). Anything else (e.g. an old external link) is shown as-is.
const OPTIMISED = [`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`, "https://images.unsplash.com/"];

export function Photo({ src, alt, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  return <Image src={src} alt={alt} unoptimized={!OPTIMISED.some((p) => src.startsWith(p))} {...props} />;
}
