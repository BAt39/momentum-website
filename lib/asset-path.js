// Next's basePath covers framework routes, not plain img/video public assets.
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

export function assetPath(path) {
  return basePath + path;
}
