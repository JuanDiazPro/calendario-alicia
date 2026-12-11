import { useEffect, useState } from "react";
import { getMediaUrl } from "../../lib/api";
import type { MediaRef } from "../../types";

interface MediaState {
  url: string | null;
  loading: boolean;
  error: boolean;
}

export function useMediaUrl(
  master: CryptoKey,
  ref: MediaRef | undefined,
): MediaState {
  const [state, setState] = useState<MediaState>({
    url: null,
    loading: Boolean(ref),
    error: false,
  });

  useEffect(() => {
    if (!ref) {
      setState({ url: null, loading: false, error: false });
      return;
    }
    let alive = true;
    setState({ url: null, loading: true, error: false });
    getMediaUrl(master, ref)
      .then((url) => {
        if (alive) setState({ url, loading: false, error: false });
      })
      .catch(() => {
        if (alive) setState({ url: null, loading: false, error: true });
      });
    return () => {
      alive = false;
    };
  }, [master, ref]);

  return state;
}
