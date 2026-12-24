'use client';

import { useEffect, useRef, useState } from 'react';

const SHORTEST = 300;
/** Dictate takes up to 30 seconds. */
const LONGEST = 29_000;

/** `short`: let go too soon. `ready`: the mic opened after they let go, as it does the first time. `blocked`: there is no mic to use. */
export type Problem = 'short' | 'ready' | 'blocked';
type Take = { recorder?: MediaRecorder; since: number; keep: boolean; limit?: number };

/** Records from the mic between `start` and `finish`. */
export function useRecorder({ onRecording, onProblem }: { onRecording: (recording: Blob) => void; onProblem: (problem: Problem) => void }) {
  const [listening, setListening] = useState(false);
  const take = useRef<Take | null>(null);

  async function start() {
    if (take.current) return;
    const mine: Take = { since: 0, keep: false };
    take.current = mine;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      if (take.current === mine) take.current = null;
      onProblem('blocked');
      return;
    }
    const close = () => stream.getTracks().forEach((track) => track.stop());
    if (take.current !== mine) {
      close();
      if (!take.current) onProblem('ready');
      return;
    }

    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onstop = () => {
      close();
      if (mine.keep) onRecording(new Blob(parts, { type: recorder.mimeType }));
    };
    recorder.start();
    mine.recorder = recorder;
    mine.since = performance.now();
    mine.limit = window.setTimeout(finish, LONGEST);
    setListening(true);
  }

  function end(keep: boolean) {
    const mine = take.current;
    if (!mine) return;
    take.current = null;
    setListening(false);
    window.clearTimeout(mine.limit);
    if (!mine.recorder) return;
    mine.keep = keep && performance.now() - mine.since >= SHORTEST;
    if (keep && !mine.keep) onProblem('short');
    if (mine.recorder.state !== 'inactive') mine.recorder.stop();
  }
  const finish = () => end(true);
  const cancel = () => end(false);

  useEffect(() => () => {
    const mine = take.current;
    take.current = null;
    window.clearTimeout(mine?.limit);
    if (mine?.recorder?.state === 'recording') mine.recorder.stop();
  }, []);

  return { listening, start, finish, cancel };
}
