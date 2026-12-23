const paths: Record<string, string> = {
  book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21 M5 9L9 10 M5 13L9 14 M15 10L19 9 M15 14L19 13',
  cup: 'M6 3H18V9C18 18 6 18 6 9Z M6 5H2V7Q2 12 7 12 M18 5H22V7Q22 12 17 12 M12 16V20 M7 21H17',
  gear: 'M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5Z M15.5 12A3.5 3.5 0 1 1 8.5 12A3.5 3.5 0 1 1 15.5 12Z',
  volume: 'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 5Q25 12 19 19',
  mute: 'M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M16 15L22 9',
  target:'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12 M12 1V6 M12 18V23 M1 12H6 M18 12H23 M11 12H13',
  go: 'M1 4H7L14 12L7 20H1L8 12Z M11 4H17L24 12L17 20H11L18 12Z',
  pause:'M5 4H10V20H5Z M14 4H19V20H14Z',
  down: 'M3 3L12 9L21 3V9L12 15L3 9Z M3 12L12 18L21 12V17L12 23L3 17Z',
  close:'M5 5L19 19M5 19L19 5',
  heart:'M2 5H5V3H10V5H14V3H19V5H22V12L12 22L2 12Z',
  back:'M12 4L4 12L12 20M4 12H21',
  shield:'M12 2L21 5V12L18 18L12 22L6 18L3 12V5Z M8 12L11 15L16 9',
  bolt:'M11 2H21L14 10H20L6 23L9 14H3Z',
  reload:'M4 9A8 8 0 1 1 5 17 M4 3V10H11'
}

export function icon(name: string) {
  const fill = ['go', 'pause', 'down', 'heart', 'bolt'].includes(name)
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}" fill="${fill?'currentColor':'none'}" stroke="${fill?'none':'currentColor'}" stroke-width="2.1" /></svg>`
}

export function icons() {
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon!))
}
