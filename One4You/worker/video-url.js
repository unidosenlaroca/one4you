const publicVideoUrlError = 'Cole a URL pública do vídeo no Supabase Storage.';

function supabaseVideoUrl(value) {
  if (typeof value !== 'string') return null;

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  // Custom Supabase domains expose the same public object path.
  if (url.protocol !== 'https:' || url.username || url.password ||
      !/^\/storage\/v1\/object\/public\/[^/]+\/.+/.test(url.pathname)) {
    return null;
  }

  url.searchParams.delete('download');
  url.hash = '';
  return url.href;
}
