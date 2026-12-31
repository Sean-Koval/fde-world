// Imported first by the painting workers: every canvas in them is painted by the processor. The pictures are read and copied
// far more than they are drawn to a screen, and without a graphics card the browser's imitation of one is fifty times slower.
const plain = OffscreenCanvas.prototype.getContext;
OffscreenCanvas.prototype.getContext = function (kind, o) { return plain.call(this, kind, kind === '2d' ? { ...o, willReadFrequently: true } : o); };
