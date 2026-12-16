import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import styles from "./SwipeCard.module.css";

const swipeThreshold = 90;
const exitDuration = 220;

export type SwipeDirection = "left" | "right";

interface SwipeCardProps {
  children: ReactNode;
  /** Called after the card has flown off screen. */
  onSwipe: (direction: SwipeDirection) => void;
  /** Lets buttons outside the card trigger the same fly-off animation. */
  pendingSwipe?: SwipeDirection | null;
}

export function SwipeCard({ children, onSwipe, pendingSwipe }: SwipeCardProps) {
  const [offset, setOffset] = useState(0);
  const [exiting, setExiting] = useState<SwipeDirection | null>(null);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const exit = (direction: SwipeDirection) => {
    if (exiting) {
      return;
    }
    setExiting(direction);
    timeoutRef.current = window.setTimeout(() => onSwipe(direction), exitDuration);
  };

  useEffect(() => {
    if (pendingSwipe) {
      exit(pendingSwipe);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSwipe]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || exiting) {
      return;
    }
    gestureRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || !event.isPrimary) {
      return;
    }
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (!gesture.moved) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) {
        return;
      }
      gesture.moved = true;
      // Capture only once it is clearly a swipe, so taps on the card's
      // buttons (audio, bookmark) still reach them.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setOffset(dx);
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    gestureRef.current = null;
    if (!gesture?.moved || !event.isPrimary) {
      return;
    }
    suppressClickRef.current = true;
    const dx = event.clientX - gesture.startX;
    if (Math.abs(dx) >= swipeThreshold) {
      exit(dx > 0 ? "right" : "left");
    } else {
      setOffset(0);
    }
  };

  const handleClickCapture = (event: MouseEvent) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      event.stopPropagation();
      event.preventDefault();
    }
  };

  const shownOffset = exiting
    ? (exiting === "right" ? 1 : -1) * window.innerWidth
    : offset;
  const strength = exiting ? 1 : Math.min(1, Math.abs(offset) / swipeThreshold);
  const direction: SwipeDirection | null = exiting ?? (offset > 0 ? "right" : offset < 0 ? "left" : null);

  return (
    <div
      className={`${styles.swipe} ${gestureRef.current?.moved ? styles.dragging : ""}`}
      style={{
        transform: `translateX(${shownOffset}px) rotate(${shownOffset / 25}deg)`,
        transitionDuration: exiting ? `${exitDuration}ms` : undefined,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={() => {
        gestureRef.current = null;
        setOffset(0);
      }}
      onClickCapture={handleClickCapture}>
      {children}
      {direction && strength > 0 && (
        <span
          className={`${styles.stampLabel} ${direction === "right" ? styles.know : styles.dontKnow}`}
          style={{ opacity: strength }}
          aria-hidden='true'>
          {direction === "right" ? "Já sei" : "Ainda não sei"}
        </span>
      )}
    </div>
  );
}
