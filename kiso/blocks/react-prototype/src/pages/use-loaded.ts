import { useEffect, useState } from "react";

export function useLoaded<T>(key: string, load: () => Promise<T>) {
  const [value, setValue] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setFailed(false);
    load().then(
      (loaded) => { if (current) setValue(loaded); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [key, attempt]);

  return { value, failed, retry: () => setAttempt((count) => count + 1) };
}
