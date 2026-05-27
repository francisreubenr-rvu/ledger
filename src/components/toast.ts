export function toast(msg: string, icon = '✅'): void {
  const tc = document.getElementById('toastContainer')!;
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${icon}</span><span>${msg}</span>`;
  tc.appendChild(t);
  setTimeout(() => {
    t.style.cssText += 'opacity:0;transform:translateX(20px);transition:all .3s';
    setTimeout(() => t.remove(), 300);
  }, 2800);
}
