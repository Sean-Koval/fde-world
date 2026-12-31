// A byte map as text: runs of equal values, small enough to sit in the code. packRuns(bytes) -> string, readRuns(string, n) -> bytes.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function packRuns(d) {
  let out = '';
  for (let i = 0; i < d.length;) { // a value as two letters, then how many of it, five bits a letter, the last one with bit 32 clear
    const v = d[i]; let n = 1; while (i + n < d.length && d[i + n] === v) n++;
    i += n; out += A[v >> 6] + A[v & 63]; for (; n > 31; n >>>= 5) out += A[32 | (n & 31)]; out += A[n];
  }
  return out;
}
const B = new Uint8Array(128); for (let i = 0; i < 64; i++) B[A.charCodeAt(i)] = i;
export function readRuns(s, size) {
  const d = new Uint8Array(size);
  for (let i = 0, at = 0; i < s.length;) {
    const v = (B[s.charCodeAt(i)] << 6) | B[s.charCodeAt(i + 1)]; let n = 0, sh = 0, k; i += 2;
    do { k = B[s.charCodeAt(i++)]; n |= (k & 31) << sh; sh += 5; } while (k & 32);
    if (v) d.fill(v, at, at + n); at += n;
  }
  return d;
}
