'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { renderAlbumCards } from '../../../lib/albumCard';

// Página pública de visualização: mostra só os cards dos discos do link,
// enquanto o link estiver dentro da validade.
export default function Visualizacao({ params }) {
  const [estado, setEstado] = useState('carregando');
  const [cards, setCards] = useState([]);
  const [verso, setVerso] = useState({});

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc('get_shared_albums', { p_token: params.token });
      if (error || !data || !data.length) { setEstado('expirado'); return; }
      const out = [];
      for (const album of data) {
        const [f, b] = await renderAlbumCards(album);
        out.push({ id: album.id, frente: URL.createObjectURL(f), verso: URL.createObjectURL(b), nome: `${album.artist} — ${album.title}` });
      }
      setCards(out);
      setEstado('ok');
    })();
  }, [params.token]);

  return (
    <div style={{ minHeight: '100vh', background: '#EDE3D0', padding: '24px 16px' }}>
      <div style={{ maxWidth: 540, margin: '0 auto' }}>
        <div style={{ fontSize: 28, fontWeight: 700, color: '#14100D' }}>SONHO</div>
        <div style={{ fontSize: 12, color: '#5A4E3A', fontStyle: 'italic', marginBottom: 20 }}>Fichário de Samba</div>

        {estado === 'carregando' && <div style={{ fontSize: 13, color: '#5A4E3A' }}>Carregando…</div>}
        {estado === 'expirado' && (
          <div style={{ fontSize: 14, color: '#8C2F1B' }}>Este link expirou ou não existe.</div>
        )}
        {estado === 'ok' && cards.map(c => (
          <div key={c.id} style={{ marginBottom: 28 }}>
            <img src={verso[c.id] ? c.verso : c.frente} alt={c.nome}
              onClick={() => setVerso(v => ({ ...v, [c.id]: !v[c.id] }))}
              style={{ width: '100%', display: 'block', cursor: 'pointer', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.25))' }} />
            <div style={{ textAlign: 'center', fontSize: 12, color: '#5A4E3A', marginTop: 8 }}>
              Toque no card para ver {verso[c.id] ? 'a frente' : 'o verso'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
