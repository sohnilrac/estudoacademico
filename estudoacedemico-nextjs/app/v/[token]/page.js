'use client';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import MyCollection from './MyCollection';
import NewAlbumForm from './NewAlbumForm';
import Statistics from './Statistics';
import YearView from './YearView';
import ArtistView from './ArtistView';
import { SelectionContext } from '../lib/selection';

export const dynamic = 'force-dynamic';

export default function Home() {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('colecao');
  const [session, setSession] = useState(undefined);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loginErro, setLoginErro] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [validade, setValidade] = useState('24');
  const [link, setLink] = useState('');
  const [gerando, setGerando] = useState(false);

  const toggle = (id) => setSelected(prev => {
    const n = new Set(prev);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const entrar = async (e) => {
    e.preventDefault();
    setLoginErro('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) setLoginErro('Não foi possível entrar: confira e-mail e senha.');
  };

  const sair = async () => {
    await supabase.auth.signOut();
    setAlbums([]);
  };

  const gerarLink = async () => {
    setGerando(true);
    setLink('');
    try {
      const bytes = new Uint8Array(18);
      crypto.getRandomValues(bytes);
      const token = Array.from(bytes, b => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join('');
      const expires = new Date(Date.now() + Number(validade) * 3600 * 1000).toISOString();
      const { error } = await supabase.from('share_links').insert({ token, album_ids: Array.from(selected), expires_at: expires });
      if (error) throw error;
      const url = `${window.location.origin}/v/${token}`;
      setLink(url);
      if (navigator.share) {
        try { await navigator.share({ title: 'SONHO — Fichário de Samba', url }); } catch (_) {}
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
    } catch (e) {
      alert('Erro ao gerar link: ' + e.message);
    } finally {
      setGerando(false);
    }
  };

  const loadAlbums = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('albums').select('*');
    if (error) {
      setError(error.message);
    } else {
      setAlbums(data || []);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => { if (session) loadAlbums(); }, [session, loadAlbums]);

  if (session === undefined) {
    return <div style={{ minHeight: '100vh', background: '#EDE3D0' }} />;
  }

  if (!session) {
    return (
      <div style={{ minHeight: '100vh', background: '#EDE3D0', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <form onSubmit={entrar} style={{ background: '#F7F2E7', border: '1px solid #D8CBA8', borderRadius: 12, padding: 24, width: '100%', maxWidth: 340 }}>
          <div style={{ fontSize: 32, fontWeight: 700, color: '#14100D' }}>SONHO</div>
          <div style={{ fontSize: 12, color: '#5A4E3A', fontStyle: 'italic', marginBottom: 20 }}>🔒 Acesso restrito</div>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="E-mail" autoComplete="username" required
            style={{ width: '100%', boxSizing: 'border-box', padding: 10, fontSize: 16, marginBottom: 10, border: '1px solid #D8CBA8', borderRadius: 6 }} />
          <input type="password" value={senha} onChange={e => setSenha(e.target.value)} placeholder="Senha" autoComplete="current-password" required
            style={{ width: '100%', boxSizing: 'border-box', padding: 10, fontSize: 16, marginBottom: 12, border: '1px solid #D8CBA8', borderRadius: 6 }} />
          {loginErro && <div style={{ fontSize: 12, color: '#8C2F1B', marginBottom: 10 }}>{loginErro}</div>}
          <button type="submit" style={{ width: '100%', padding: 10, fontSize: 15, background: '#8C2F1B', color: '#F7F2E7', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
            Entrar
          </button>
        </form>
      </div>
    );
  }

  return (
    <SelectionContext.Provider value={{ selected, toggle }}>
    <div style={{ minHeight: '100vh', background: '#EDE3D0', padding: '32px 24px', paddingBottom: selected.size ? 140 : 32 }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ marginBottom: 24, position: 'relative' }}>
          <button onClick={sair} style={{ position: 'absolute', right: 0, top: 6, background: 'none', border: '1px solid #D8CBA8', color: '#5A4E3A', borderRadius: 4, padding: '4px 10px', fontSize: 11, cursor: 'pointer' }}>Sair</button>
          <div style={{ fontSize: 40, fontWeight: 700, color: '#14100D' }}>SONHO</div>
          <div style={{ fontSize: 12, color: '#5A4E3A', fontStyle: 'italic' }}>
            Fichário de Samba — {albums.length} Álbuns Validados
          </div>
        </div>

        {error && (
          <div style={{ background: '#F8D7DA', border: '1px solid #DC3545', borderRadius: 6, padding: 12, fontSize: 12, color: '#721C24', marginBottom: 16 }}>
            Erro ao carregar do Supabase: {error}
            <br />Confira se a tabela <code>albums</code> existe e se as políticas de acesso (RLS) foram criadas.
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 20, borderBottom: '1px solid #D8CBA8', paddingBottom: 8 }}>
          <button onClick={() => setTab('colecao')} style={{ background: 'none', border: tab === 'colecao' ? '2px solid #8C2F1B' : 'none', color: tab === 'colecao' ? '#8C2F1B' : '#5A4E3A', cursor: 'pointer', fontSize: 12, padding: '6px 12px', fontWeight: tab === 'colecao' ? 700 : 400 }}>
            📚 Minha Coleção
          </button>
          <button onClick={() => setTab('ano')} style={{ background: 'none', border: tab === 'ano' ? '2px solid #8C2F1B' : 'none', color: tab === 'ano' ? '#8C2F1B' : '#5A4E3A', cursor: 'pointer', fontSize: 12, padding: '6px 12px', fontWeight: tab === 'ano' ? 700 : 400 }}>
            📅 Por Ano
          </button>
          <button onClick={() => setTab('artista')} style={{ background: 'none', border: tab === 'artista' ? '2px solid #8C2F1B' : 'none', color: tab === 'artista' ? '#8C2F1B' : '#5A4E3A', cursor: 'pointer', fontSize: 12, padding: '6px 12px', fontWeight: tab === 'artista' ? 700 : 400 }}>
            🎤 Por Artista
          </button>
          <button onClick={() => setTab('novo')} style={{ background: 'none', border: tab === 'novo' ? '2px solid #8C2F1B' : 'none', color: tab === 'novo' ? '#8C2F1B' : '#5A4E3A', cursor: 'pointer', fontSize: 12, padding: '6px 12px', fontWeight: tab === 'novo' ? 700 : 400 }}>
            📷 Novo Disco
          </button>
          <button onClick={() => setTab('stats')} style={{ background: 'none', border: tab === 'stats' ? '2px solid #8C2F1B' : 'none', color: tab === 'stats' ? '#8C2F1B' : '#5A4E3A', cursor: 'pointer', fontSize: 12, padding: '6px 12px', fontWeight: tab === 'stats' ? 700 : 400 }}>
            📊 Estatísticas
          </button>
        </div>

        {loading && <div style={{ fontSize: 12, color: '#5A4E3A' }}>Carregando…</div>}

        {!loading && tab === 'colecao' && <MyCollection albums={albums} onRefresh={loadAlbums} />}
        {!loading && tab === 'ano' && <YearView albums={albums} onRefresh={loadAlbums} />}
        {!loading && tab === 'artista' && <ArtistView albums={albums} onRefresh={loadAlbums} />}
        {!loading && tab === 'novo' && <NewAlbumForm onSaved={loadAlbums} />}
        {!loading && tab === 'stats' && <Statistics albums={albums} />}
      </div>

      {selected.size > 0 && (
        <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: '#14100D', color: '#F7F2E7', padding: '12px 16px', boxShadow: '0 -2px 10px rgba(0,0,0,.3)' }}>
          <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>🔗 {selected.size} disco{selected.size > 1 ? 's' : ''} · válido por</span>
            <select value={validade} onChange={e => setValidade(e.target.value)} style={{ fontSize: 13, padding: 4, borderRadius: 4 }}>
              <option value="1">1 hora</option>
              <option value="24">24 horas</option>
              <option value="168">7 dias</option>
              <option value="720">30 dias</option>
            </select>
            <button onClick={gerarLink} disabled={gerando} style={{ background: '#8C2F1B', color: '#F7F2E7', border: 'none', borderRadius: 4, padding: '6px 12px', fontSize: 13, cursor: 'pointer' }}>
              {gerando ? 'Gerando…' : 'Gerar link'}
            </button>
            <button onClick={() => { setSelected(new Set()); setLink(''); }} style={{ background: 'none', color: '#D8CBA8', border: '1px solid #5A4E3A', borderRadius: 4, padding: '6px 10px', fontSize: 12, cursor: 'pointer' }}>
              Limpar
            </button>
            {link && (
              <input readOnly value={link} onFocus={e => e.target.select()}
                style={{ flexBasis: '100%', fontSize: 12, padding: 6, borderRadius: 4, border: 'none' }} />
            )}
          </div>
        </div>
      )}
    </div>
    </SelectionContext.Provider>
  );
}

