import { useEffect, useRef, useState } from "react";
import styles from "./Cow.module.css";

const moo = "Moooooiiiii, amo você!";

const heart = "M0 4C-9-2-6-11 0-6C6-11 9-2 0 4Z";

export function Cow() {
  const [taps, setTaps] = useState(0);
  const [isTalking, setIsTalking] = useState(false);
  const timeout = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timeout.current), []);

  const handleTap = () => {
    setTaps((current) => current + 1);
    setIsTalking(true);
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setIsTalking(false), 3500);
  };

  return (
    <button
      type='button'
      className={`${styles.cow} ${isTalking ? styles.talking : ""}`}
      onClick={handleTap}
      aria-label='Vaquinha'>
      <span
        className={styles.bubble}
        role='status'>
        {isTalking && <span>{moo}</span>}
      </span>

      <span
        className={styles.stage}
        aria-hidden='true'>
        <span className={styles.rays} />
        <span className={styles.glow} />
        <span className={`${styles.sparkle} ${styles.sparkleOne}`}>✦</span>
        <span className={`${styles.sparkle} ${styles.sparkleTwo}`}>✦</span>
        <span className={`${styles.sparkle} ${styles.sparkleThree}`}>✦</span>

        <svg
          className={styles.art}
          viewBox='0 0 120 116'>
          <g
            stroke='#5a4038'
            strokeWidth='2.5'
            strokeLinejoin='round'
            strokeLinecap='round'>
            {/* tail */}
            <g className={styles.tail}>
              <path d='M86 88c14 2 20-6 18-18' fill='none' />
              <path d='M104 72c-7-3-7-11-1-15 7 4 8 12 1 15Z' fill='#5a4038' />
            </g>

            {/* body and hooves */}
            <path d='M34 72c-8 10-9 30-2 36h56c7-6 6-26-2-36Z' fill='#fffdf8' />
            <path d='M80 76c-9 4-10 18 1 21 6-2 9-12 5-21Z' fill='#5a4038' />
            <path d='M38 100h16v8a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4Z' fill='#8a6a5e' />
            <path d='M66 100h16v8a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4Z' fill='#8a6a5e' />

            {/* horns and ears */}
            <path d='M38 22c-6-4-7-12-2-16 1 7 6 9 11 10Z' fill='#f3d9a4' />
            <path d='M82 22c6-4 7-12 2-16-1 7-6 9-11 10Z' fill='#f3d9a4' />
            <g className={styles.earLeft}>
              <path d='M28 34C16 24 4 28 4 36c4 10 16 12 26 6Z' fill='#fffdf8' />
              <path d='M24 36c-6-5-12-4-14 0 3 4 9 5 14 3Z' fill='#f7a8c4' stroke='none' />
            </g>
            <g className={styles.earRight}>
              <path d='M92 34c12-10 24-6 24 2-4 10-16 12-26 6Z' fill='#5a4038' />
              <path d='M96 36c6-5 12-4 14 0-3 4-9 5-14 3Z' fill='#f7a8c4' stroke='none' />
            </g>

            {/* head */}
            <path
              d='M60 14c24 0 36 14 36 34 0 24-14 38-36 38S24 72 24 48c0-20 12-34 36-34Z'
              fill='#fffdf8'
            />
            <path
              d='M70 15c16 4 26 15 26 31-8 6-22 2-24-11-1-7 0-15-2-20Z'
              fill='#5a4038'
            />
            <path d='M52 15c2-8 10-8 9-2 4-5 10-1 5 4' fill='#fffdf8' />

            {/* muzzle */}
            <ellipse cx='60' cy='70' rx='27' ry='17' fill='#ffc2d4' />
            <ellipse cx='50' cy='66' rx='3' ry='4' fill='#c4627f' stroke='none' />
            <ellipse cx='70' cy='66' rx='3' ry='4' fill='#c4627f' stroke='none' />
            {isTalking ? (
              <ellipse cx='60' cy='77' rx='6' ry='5' fill='#8e3b52' />
            ) : (
              <path d='M52 76q8 6 16 0' fill='none' />
            )}
          </g>

          {/* eyes: happy arcs while talking, big shiny eyes otherwise */}
          {isTalking ? (
            <path
              d='M36 48q7-9 14 0M70 48q7-9 14 0'
              fill='none'
              stroke='#2f201c'
              strokeWidth='3.5'
              strokeLinecap='round'
            />
          ) : (
            <g className={styles.eyes}>
              <ellipse cx='43' cy='45' rx='6' ry='7.5' fill='#2f201c' />
              <ellipse cx='77' cy='45' rx='6' ry='7.5' fill='#2f201c' />
              <circle cx='45' cy='42' r='2.6' fill='#fff' />
              <circle cx='79' cy='42' r='2.6' fill='#fff' />
              <circle cx='41' cy='48' r='1.2' fill='#fff' />
              <circle cx='75' cy='48' r='1.2' fill='#fff' />
            </g>
          )}
          <ellipse cx='33' cy='57' rx='6' ry='3.5' fill='#ff8fb0' opacity='0.55' />
          <ellipse cx='87' cy='57' rx='6' ry='3.5' fill='#ff8fb0' opacity='0.55' />

          {/* bell */}
          <path d='M42 87q18 9 36 0' fill='none' stroke='#d9485f' strokeWidth='5' strokeLinecap='round' />
          <g stroke='#5a4038' strokeWidth='2'>
            <circle cx='60' cy='97' r='7' fill='#ffc93c' />
            <path d='M54 97h12M60 98v5' fill='none' />
          </g>
        </svg>
      </span>

      {/* A new key on every tap restarts the floating hearts. */}
      {isTalking && (
        <span
          key={taps}
          className={styles.hearts}
          aria-hidden='true'>
          {Array.from({ length: 8 }, (_, index) => (
            <svg
              key={index}
              viewBox='-9 -11 18 17'
              style={{
                left: `${(index * 41) % 90}%`,
                animationDelay: `${index * 0.14}s`,
              }}>
              <path
                d={heart}
                fill={index % 2 === 0 ? "#ff5c8a" : "#ff9dbb"}
              />
            </svg>
          ))}
        </span>
      )}
    </button>
  );
}
