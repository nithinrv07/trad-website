const paths: Record<string, string> = {
  home: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h5v-5h3v5h5V9.5',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z',
  gallery: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z',
  bag: 'M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  soundOn: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4v-5Zm11 .5a3 3 0 0 1 0 4m2.5-6.5a6.5 6.5 0 0 1 0 9',
  soundOff: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4v-5Zm11.5 0 5 5m0-5-5 5',
  exit: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  back: 'M19 12H5m5-5-5 5 5 5',
  trash: 'M5 7h14M10 7V5h4v2m-6 0 1 12h6l1-12',
  check: 'M5 12.5 10 17l9-10',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  wall: 'M3 4h18v16H3zM7.5 8h9v6.5h-9z',
  download: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19h14',
  map: 'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5ZM9 4v13.5m6-11V20',
};

export function Icon({ name, size = 20, className = '', stroke = 1.6 }: { name: keyof typeof paths | string; size?: number; className?: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={paths[name] ?? ''} />
    </svg>
  );
}
