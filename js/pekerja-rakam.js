// Mengumpul sampel mikrofon dan menghantarnya sebagai 16-bit setiap 4096 sampel (kira-kira 85 ms).
registerProcessor('rakam', class extends AudioWorkletProcessor {
  constructor() { super(); this.kumpul(); }
  kumpul() { this.isi = new Int16Array(4096); this.n = 0; this.puncak = 0; }
  process([masuk]) {
    const s = masuk[0]; if (!s) return true;
    for (let i = 0; i < s.length; i++) {
      const v = Math.max(-1, Math.min(1, s[i])); this.isi[this.n++] = v * 32767; if (Math.abs(v) > this.puncak) this.puncak = Math.abs(v);
      if (this.n === 4096) { this.port.postMessage({ isi: this.isi, puncak: this.puncak }, [this.isi.buffer]); this.kumpul(); }
    }
    return true;
  }
});
