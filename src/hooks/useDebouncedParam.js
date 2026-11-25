import { useEffect, useRef, useState } from 'react';

// Keeps a fast-changing text draft locally and writes it to the URL only after the user pauses typing.
// When the URL changes from somewhere else (back button, "Clear filters") the draft follows it.
export default function useDebouncedParam(value, commit, delay = 350) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const latest = useRef(commit);
  useEffect(() => { latest.current = commit; });
  if (value !== seen) { setSeen(value); setDraft(value); }

  useEffect(() => {
    if (draft === value) return undefined;
    const timer = setTimeout(() => latest.current(draft), delay);
    return () => clearTimeout(timer);
  }, [draft, value, delay]);

  return [draft, setDraft];
}
