// Screen sizes for the browser tests. The game is for laptops and desktops only (Sean, Dec 22 2026), so the phone sizes
// are left out. The phone code still works; FDE_PHONE=1 runs its checks too.
export const PHONES = !!process.env.FDE_PHONE;
export const LAPTOP = { width: 1280, height: 800 }, HD = { width: 1920, height: 1080 }, WIDE = { width: 2560, height: 1080 };
const isPhone = v => Array.isArray(v) ? v.some(isPhone) : !!v && typeof v === 'object' && !!(v.isMobile || v.hasTouch);
// A list of sizes, as { name, width, height } or ['name', { width, height }], without the phones.
export const sizes = list => PHONES ? list : list.filter(v => !isPhone(v));
