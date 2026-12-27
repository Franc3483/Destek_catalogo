/** @type {import('next').NextConfig} */
const nextConfig = {
  // Permite usar imágenes de cualquier origen externo (imágenes de Mercado Libre)
  // sin fallos de optimización de Next.js Image.
  images: {
    unoptimized: true,
  },
};

export default nextConfig;