/* Блокировка скролла body */
let locks = 0;
export const lockScroll = () => { locks++; document.body.style.overflow = 'hidden'; };
export const unlockScroll = () => { locks = Math.max(0, locks - 1); if (!locks) document.body.style.overflow = ''; };
