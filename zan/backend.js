
window.SITE_VER = '1.06.969-202701020834';
window.MJ_BACKEND = null;   // ザンのページ：保存先には送らない
(function () {
  const T = 'docs';
  let sb = null, loading = null;
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((ok, ng) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      s.onload = () => ok();
      s.onerror = () => { loading = null; ng(new Error('lib')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  async function client() {
    const c = window.MJ_BACKEND;
    if (!c || !c.url || !c.key) return null;
    if (sb) return sb;
    await loadLib();
    sb = window.supabase.createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'mj_auth' } });
    return sb;
  }
  function makeDb(s, uid) {
    const row = (coll, id, data) => ({ owner: uid, coll, id, data, updated_at: new Date().toISOString() });
    const snap = (r) => ({ exists: !!r, id: r ? r.id : undefined, data: () => (r ? r.data : undefined), ver: r ? r.updated_at : undefined });
    async function getRow(coll, id) {
      const { data, error } = await s.from(T).select('id,data,updated_at').eq('owner', uid).eq('coll', coll).eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    }
    async function put(coll, id, data) {
      const { error } = await s.from(T).upsert(row(coll, id, data), { onConflict: 'owner,coll,id' });
      if (error) throw error;
    }
    async function insertOnly(coll, id, data) {
      const { error } = await s.from(T).insert(row(coll, id, data));
      if (!error) return true;
      if (error.code === '23505') return false;
      throw error;
    }
    async function putIf(coll, id, data, ver) {
      if (ver === undefined || ver === null) return insertOnly(coll, id, data);
      let now = Date.now();
      const pv = Date.parse(ver);
      if (Number.isFinite(pv) && now <= pv) now = pv + 1;
      const { data: rows, error } = await s.from(T).update({ data, updated_at: new Date(now).toISOString() })
        .eq('owner', uid).eq('coll', coll).eq('id', id).eq('updated_at', ver).select('id');
      if (error) throw error;
      return Array.isArray(rows) && rows.length > 0;
    }
    return {
      owner: uid,
      doc(path) {
        const i = path.indexOf('/');
        const coll = path.slice(0, i), id = path.slice(i + 1);
        return {
          async get() { return snap(await getRow(coll, id)); },
          async set(body) { await put(coll, id, body); },
          async setIf(body, ver) { return putIf(coll, id, body, ver); },
          async create(body) { return insertOnly(coll, id, body); },
          async update(part) {
            const r = await getRow(coll, id);
            await put(coll, id, Object.assign({}, r ? r.data : {}, part));
          },
        };
      },
      collection(coll) {
        return {
          async get() {
            const rows = [];
            for (let from = 0; ; from += 1000) {
              const { data, error } = await s.from(T).select('id,data').eq('owner', uid).eq('coll', coll).order('id').range(from, from + 999);
              if (error) throw error;
              rows.push(...data);
              if (data.length < 1000) break;
            }
            return { docs: rows.map((r) => ({ id: r.id, data: () => r.data })) };
          },
        };
      },
    };
  }
  window.mjBackend = {
    configured() { const c = window.MJ_BACKEND; return !!(c && c.url && c.key); },
    async connect() {
      const s = await client();
      if (!s) return null;
      const { data } = await s.auth.getSession();
      const u = data && data.session ? data.session.user : null;
      return u ? makeDb(s, u.id) : null;
    },
    async user() {
      const s = await client();
      if (!s) return null;
      const { data } = await s.auth.getSession();
      return data && data.session ? data.session.user : null;
    },
    async signIn(email, password) {
      const s = await client();
      const { error } = await s.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signUp(email, password) {
      const s = await client();
      const { data, error } = await s.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      return !!(data && data.session);
    },
    async signOut() {
      const s = await client();
      if (s) await s.auth.signOut();
    },
  };
})();
