// texlyre-busytex membatasi satu kompilasi (termasuk unduhan paket TeX Live
// yang belum ada di cache) dengan setTimeout 180 detik yang tertanam di
// BusyTexRunner.compileWithWorker dan tidak bisa diatur dari luar. Buku tebal
// dengan TikZ/pgfplots di perangkat biasa bisa melewati batas itu, lalu sesi
// compiler dibuang sehingga percobaan berikutnya mulai dari nol lagi.
//
// Pembungkus ini hanya mengganti tenggat yang nilainya persis batas pustaka;
// timer lain (misalnya batas inisialisasi worker 120 detik) tidak tersentuh.
// Test memeriksa bahwa pustaka masih memakai angka ini, supaya upgrade
// texlyre-busytex yang mengubahnya ketahuan.
export const BUSYTEX_LIBRARY_COMPILE_TIMEOUT_MS = 180_000;
export const LATEX_COMPILE_TIMEOUT_MS = 15 * 60_000;

type TimerScope = {
  setTimeout: (handler: TimerHandler, timeout?: number, ...args: unknown[]) => number;
};

const extendedScopes = new WeakSet<object>();

export function extendBusyTexCompileTimeout(
  scope: TimerScope,
  timeoutMs: number = LATEX_COMPILE_TIMEOUT_MS,
) {
  if (extendedScopes.has(scope)) return;
  extendedScopes.add(scope);
  const original = scope.setTimeout;
  scope.setTimeout = (handler, timeout, ...args) => {
    const delay = timeout === BUSYTEX_LIBRARY_COMPILE_TIMEOUT_MS ? timeoutMs : timeout;
    return original.call(scope, handler, delay, ...args);
  };
}
