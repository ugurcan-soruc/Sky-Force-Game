import { SPEAKERS, type Speaker } from '@gokpence/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type CSSProperties } from 'react';
import type { Controller } from '../game/controller';
import { Shell } from './Panels';
import { Badge, fullBodyUrl } from './Story';
import './crew.css';

/** Karakterler sayfası: çağrı adı, gerçek ad, görev ve kısa tanıtım (hikâyeyi ele vermeden). */
const CREW: { id: Speaker; call: string; name: string; role: string; text: string }[] = [
  { id: 'kontrol', call: 'Kontrol', name: 'Sevda Yazıcı', role: 'Hat ve harekât', text: 'Eski hava trafik kontrolörü. Ekranlara artık güvenmiyor; her şeyi kurşun kalemle bir deftere de yazıyor. Sesi hiç yükselmez, hangarda en geç yatan ve en erken kalkan odur.' },
  { id: 'koca', call: 'Koca', name: 'Rıza', role: 'Silah ve sensör operatörü', text: 'Yıllarca donanmada çarkçıbaşı olarak çalıştı. Yemeği herkese o pişirir, kavgaları o ayırır, en zor işi o ister. Kendi derdini hiç masaya koymaz.' },
  { id: 'caylak', call: 'Çaylak', name: 'Damla Yıldız', role: 'Teknisyen', text: 'On dokuz yaşında, tulumu ona büyük gelen teknisyen. Dronların en dar yerine bir tek onun eli girer. Tamir ettiği her drona bir isim takar.' },
  { id: 'usta', call: 'Usta', name: 'Nurettin', role: 'Akıl hocası', text: 'Yetmişine yaklaşmış eski bir İHA operatörü. Gözleri artık ekranları eskisi gibi okumasına izin vermiyor ama hangarda herkes ona danışır. Çay demlemeden konuşmaya başlamaz.' },
  { id: 'ece', call: 'Doktor', name: 'Ece Tuna', role: 'Bilim', text: "Öz'ü ilk bulan araştırmacı. Hangarın kristal dolabının başında durur; Öz'den bir canlıdan söz eder gibi \"o\" diye bahseder." },
  { id: 'kurtarma', call: 'Kurtarma', name: 'Ayla Şen', role: 'Kurtarma helikopteri operatörü', text: 'Beyaz-kırmızı helikopterin neşeli operatörü. Kimin bindiğini, kaç kişi olduğunu hep söyler; kendinden de üçüncü kişi diye söz eder: "Kurtarma, iş başında!"' },
  { id: 'deniz', call: 'Tanık', name: 'Deniz Yıldız', role: "Fener Burnu'ndan", text: 'Fener bekçisi dedesinin yanında kalan on yaşında bir kız. Her gece fenerin ışığını yakar; dedesi "biri bakıyorsa ışığı görsün" der.' },
];

export function CrewScreen({ c }: { c: Controller }) {
  const [sel, setSel] = useState(0);
  const m = CREW[sel]!;
  return (
    <Shell c={c} title="Karakterler" kicker="Gökpençe ekibi" className="crew">
      <div className="crew-pick" role="tablist">
        {CREW.map((p, i) => (
          <button key={p.id} role="tab" aria-selected={i === sel} className={`crew-tab${i === sel ? ' on' : ''}`} style={{ '--sp': SPEAKERS[p.id].color } as CSSProperties} onClick={() => setSel(i)}>
            <Badge who={p.id} large />
            <span>{p.call}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={m.id} className="crew-card panel" style={{ '--sp': SPEAKERS[m.id].color } as CSSProperties} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <img className="crew-full" src={fullBodyUrl(m.id)} alt={m.call} draggable={false} />
          <div className="crew-info">
            <div className="crew-call">{m.call}</div>
            <div className="crew-name">{m.name}</div>
            <div className="label crew-role">{m.role}</div>
            <p>{m.text}</p>
          </div>
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
}
