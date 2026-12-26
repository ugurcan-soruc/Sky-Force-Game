/**
 * GPU yükünü karelere bölme ayarları (telefon A/B ölçümü çalışma anında değiştirir):
 *  - albedoStrips: oyunda zemin albedosu kaç karede (yatay şeritte) çizilir; 1 = hepsi tek karede.
 *  - warmDraw: görev perdesi altında o haritanın efekt/düşman çizimleri bir kez gerçekten yapılır (ilk çizimde sürücü derlemesi oyuna kalmaz).
 */
export const TUNE = { albedoStrips: 16, warmDraw: true };
