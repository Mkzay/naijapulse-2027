import { useEffect, useState } from 'react';
import { ELECTION_DATE_ISO } from '../../shared/candidates';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

const TARGET_MS = new Date(ELECTION_DATE_ISO).getTime();

function computeCountdown(): CountdownParts {
  const diff = TARGET_MS - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isLive: false };
}

export function useElectionCountdown(): CountdownParts {
  const [parts, setParts] = useState<CountdownParts>(() => computeCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setParts(computeCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return parts;
}
