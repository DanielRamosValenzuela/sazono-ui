const CHUNK_ERROR_PATTERN =
  /Loading chunk .* failed|Failed to load chunk|Failed to fetch dynamically imported module|error loading dynamically imported module/i;

export function isChunkLoadError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "ChunkLoadError" || CHUNK_ERROR_PATTERN.test(error.message))
  );
}
