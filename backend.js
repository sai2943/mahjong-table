// 記録の保存先（Claude の artifact の外で開いたとき）。artifact の中では使わない（window.claude の保存機能が先）。
// Supabase の表 docs（owner・coll・id・data）に、artifact の保存機能と同じ形（doc／collection）で読み書きする。
// url と key は、ページに入れて公開してよい値（publishable key）。表は、ログインした人の行だけ読み書きできる（RLS）。
window.SITE_VER = '1.06.281-202612300218';   // GitHub Pages に書き出すとき、tools/build_site.sh が版（日時）を入れる
window.MJ_BACKEND = { url: 'https://amcgciobmvhnmggpnuqw.supabase.co', key: 'sb_publishable_lEW-BXXu7nwZ8J3COFFJJA_AdUmSFUK' };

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
    if (sb) return sb;   // 読んでいる間に、別の所が先に作った
    sb = window.supabase.createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'mj_auth' } });
    return sb;
  }

  // artifact の保存機能と同じ使い方：db.doc('coll/id').get()/set()/update()、db.collection('coll').get()
  function makeDb(s, uid) {
    const row = (coll, id, data) => ({ owner: uid, coll, id, data, updated_at: new Date().toISOString() });
    const snap = (r) => ({ exists: !!r, id: r ? r.id : undefined, data: () => (r ? r.data : undefined), ver: r ? r.updated_at : undefined });   // ver＝読んだ時の版（setIf に渡す）
    async function getRow(coll, id) {
      const { data, error } = await s.from(T).select('id,data,updated_at').eq('owner', uid).eq('coll', coll).eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    }
    async function put(coll, id, data) {
      const { error } = await s.from(T).upsert(row(coll, id, data), { onConflict: 'owner,coll,id' });
      if (error) throw error;
    }
    // 読んだ時から変わっていなければ書く（読んで合わせてから書くまでの間に、ほかの端末やタブが書いた物を上書きしない）。
    //   ver＝読んだ時の版（updated_at）。行が無かった時は挿入だけ。書けた＝true、その間に変わっていた＝false。
    //   新しい版は、前の版より必ず後の時刻にする（端末の時計が遅れていても、同じ版にならないように）
    async function putIf(coll, id, data, ver) {
      if (!ver) {
        const { error } = await s.from(T).insert(row(coll, id, data));
        if (error && error.code !== '23505') throw error;   // 23505＝もう行がある
        return !error;
      }
      const at = new Date(Math.max(Date.now(), (Date.parse(ver) || 0) + 1)).toISOString();
      const { data: rows, error } = await s.from(T).update({ data, updated_at: at }).eq('owner', uid).eq('coll', coll).eq('id', id).eq('updated_at', ver).select('id');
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
          // 版（updated_at）を見て、その版のままの時だけ替える・消す。遅れて届いた古い書き込みは、何も変えない（買った音で使う）
          async ver() {
            const { data, error } = await s.from(T).select('updated_at').eq('owner', uid).eq('coll', coll).eq('id', id).maybeSingle();
            if (error) throw error;
            return data ? data.updated_at : null;
          },
          async create(body) {   // もう行があれば、何もしない
            const { error } = await s.from(T).insert(row(coll, id, body));
            if (error && error.code !== '23505') throw error;
          },
          async deleteIf(ver) {
            const { error } = await s.from(T).delete().eq('owner', uid).eq('coll', coll).eq('id', id).eq('updated_at', ver);
            if (error) throw error;
          },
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
    // 使えるか（設定があるか）
    configured() { const c = window.MJ_BACKEND; return !!(c && c.url && c.key); },
    // 部品を読む前でも分かる、今ログインしている人の番号（いなければ null、読めなければ undefined）
    kioku() { try { const o = JSON.parse(localStorage.getItem('mj_auth')); return o && o.user ? o.user.id : null; } catch (e) { return undefined; } },
    // ログインしていれば db を返す。していなければ null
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
      return !!(data && data.session);   // false＝確認メールのリンクを押してからログイン
    },
    async signOut() {
      const s = await client();
      if (s) await s.auth.signOut();
    },
  };
})();
