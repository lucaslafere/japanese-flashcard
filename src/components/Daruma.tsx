export function Daruma({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 32 32'
      aria-hidden='true'>
      <ellipse cx='16' cy='17' rx='12' ry='13' fill='#d62b2b' />
      <ellipse cx='16' cy='14' rx='7.5' ry='6.5' fill='#fbe9d7' />
      <circle cx='13' cy='13.5' r='2' fill='#fff' stroke='#222' strokeWidth='0.8' />
      <circle cx='19' cy='13.5' r='2' fill='#fff' stroke='#222' strokeWidth='0.8' />
      <circle cx='13' cy='13.5' r='0.9' fill='#222' />
      <path d='M10.5 10.5q2.5-1.5 4 0M17.5 10.5q2.5-1.5 4 0' stroke='#222' strokeWidth='0.9' fill='none' />
      <path d='M14 17.5q2 1 4 0' stroke='#222' strokeWidth='0.8' fill='none' />
      <path d='M12 25h8' stroke='#f3c64b' strokeWidth='1.6' strokeLinecap='round' />
    </svg>
  );
}
