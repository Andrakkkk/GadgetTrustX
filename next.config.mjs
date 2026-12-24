import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const gzipAsync = promisify(gzip);
// Only use the prebuilt representation for an unweighted list starting with
// gzip. Respect explicit q-values (including gzip;q=0) via normal negotiation.
const chunks = process.env.NODE_ENV === 'production' ? [
  ['js', 'application/javascript; charset=utf-8'],
  ['css', 'text/css; charset=utf-8'],
].map(([ext, type]) => ({
  // Restrict the rewrite to fingerprinted Turbopack files, leaving other
  // paths (including unversioned 404 responses) to Next's own negotiation.
  source: '/_next/static/chunks/:name((?:turbopack-)?[a-z0-9_.~-]{13}).' + ext,
  has: [{ type: 'header', key: 'accept-encoding', value: 'gzip(?:\\s*,\\s*[a-zA-Z0-9_-]+)*' }],
  destination: '/_next/static/chunks/:name.' + ext + '.gz',
  type,
})) : [];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  compress: true,
  compiler: {
    async runAfterProductionCompile({ distDir }) {
      const dir = join(distDir, 'static', 'chunks');
      for (const name of await readdir(dir)) {
        if (!/\.(js|css)$/.test(name)) continue;
        const file = join(dir, name);
        await writeFile(file + '.gz', await gzipAsync(await readFile(file), { level: 9 }));
      }
    },
  },
  async rewrites() {
    return { beforeFiles: chunks.map(({ source, has, destination }) => ({ source, has, destination })) };
  },
  async headers() {
    // Only versioned build assets may live this long. HTML and API data must
    // retain their own cache policies. Next supplies immutable + max-age.
    const expires = new Date(Date.now() + 365 * 86400 * 1000).toUTCString();
    return [
      {
        source: '/_next/static/:path*',
        headers: [{ key: 'Expires', value: expires }, { key: 'Vary', value: 'Accept-Encoding' }],
      },
      {
        source: '/_next/image',
        // Only images imported from the build, never remote or user uploads.
        has: [{ type: 'query', key: 'url', value: '/_next/static/media/[^/]+[.][^/]+[.][a-zA-Z0-9]+' }],
        headers: [{ key: 'Expires', value: expires }],
      },
      ...chunks.map(({ source, has, type }) => ({
        source, has,
        headers: [
          { key: 'Content-Type', value: type },
          { key: 'Content-Encoding', value: 'gzip' },
        ],
      })),
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.mos.cms.futurecdn.net',
      },
      {
        protocol: 'https',
        hostname: 'cdn.dxomark.com',
      },
      {
        protocol: 'https',
        hostname: 'dlcdnwebimgs.asus.com',
      },
    ],
  },
};

export default nextConfig;
