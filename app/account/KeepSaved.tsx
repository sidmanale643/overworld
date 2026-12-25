'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { lookAgain } from './session';
import { startSync } from './sync';

/** Saves what people do on any page to their account. It shows nothing. */
export function KeepSaved() {
  const path = usePathname();
  useEffect(startSync, []);
  useEffect(() => { lookAgain(); }, [path]);
  return null;
}
