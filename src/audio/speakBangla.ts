/** Say a Bangla line slowly (nothing happens if the device has no Bangla voice: the text is on screen). */
export function speakBangla(text: string): void {
  if (!('speechSynthesis' in window)) return;
  const v = speechSynthesis.getVoices().find((o) => o.lang.toLowerCase().startsWith('bn'));
  if (!v) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v;
  u.lang = v.lang;
  u.rate = 0.7;
  speechSynthesis.speak(u);
}
