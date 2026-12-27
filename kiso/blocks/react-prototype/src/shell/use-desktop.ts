import { useEffect, useState } from "react";

export function useDesktop() {
  const [desktop, setDesktop] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const media = matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return desktop;
}
