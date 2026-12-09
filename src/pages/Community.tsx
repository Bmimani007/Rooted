import { useState } from 'react';
import { Link } from 'react-router-dom';
import { posts, designs, getProduct, productPath } from '../services/productService';
import { COMMUNITY_CATEGORIES } from '../data/content';
import { uid } from '../services/storage';
import { track } from '../services/analytics';
import { useSeo } from '../hooks/useSeo';
import { useStore } from '../context/Store';
import { artDataUrl } from '../lib/art';
import { PageHeader, fileToDataUrl, ProductImage } from '../components/ui';
import Icon from '../components/Icon';

const ago = (iso: string) => { const d = (Date.now() - new Date(iso).getTime()) / 864e5; return d < 1 ? 'today' : d < 2 ? 'yesterday' : `${Math.floor(d)} days ago`; };

export default function Community() {
  useSeo({ title: 'ROOTED Circle · Plant Community', description: 'Ask beginner questions, share your balcony and low-light wins, join the #MyRootedCorner challenge and see spaces designed by members.', path: '/community' });
  const { user, toast } = useStore();
  const [cat, setCat] = useState('All'); const [open, setOpen] = useState<string | null>(null); const [reply, setReply] = useState('');
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [pcat, setPcat] = useState(COMMUNITY_CATEGORIES[0]); const [img, setImg] = useState<string>(); const [shareDesign, setShareDesign] = useState(''); const [err, setErr] = useState('');
  const list = posts.all().filter((p) => cat === 'All' || p.category === cat);
  const myDesigns = designs.all();
  const potw = getProduct('calathea-orbifolia');
  const gallery = posts.all().filter((p) => p.category === 'Show Your Space' || p.image).slice(0, 6);
  const shared = posts.all().filter((p) => p.designId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault(); if (!user) return;
    if (title.trim().length < 5 || body.trim().length < 10) return setErr('Please add a title (5+ characters) and a few words in your post.');
    const d = myDesigns.find((x) => x.id === shareDesign);
    posts.add({ id: uid('p'), author: user.name, avatarHue: 140, category: d ? 'Show Your Space' : pcat, title, body, createdAt: new Date().toISOString(), likes: 0, replies: [], image: d?.image ?? img, designId: d?.id });
    track('community_post_created', { category: pcat, with_design: !!d }); setTitle(''); setBody(''); setImg(undefined); setShareDesign(''); setErr(''); toast('Posted to the ROOTED Circle');
  };
  return (
    <div className="container-r">
      <PageHeader eyebrow="ROOTED Circle" title="A calm corner for plant people" intro="Ask questions, share your wins, and see how others in India make space for green." />
      <div className="grid lg:grid-cols-[1fr_320px] gap-8">
        <div>
          <nav aria-label="Community categories" className="flex gap-2 overflow-x-auto pb-3">{['All', ...COMMUNITY_CATEGORIES].map((c) => <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={cat === c ? 'chip-on shrink-0' : 'chip-off shrink-0'}>{c}</button>)}</nav>
          {user ? (
            <form onSubmit={submit} className="card p-4 space-y-3 mt-2" aria-label="Create a post">
              <div className="flex gap-2"><label className="sr-only" htmlFor="pt">Title</label><input id="pt" className="input" placeholder="Share a win or ask a question" value={title} onChange={(e) => setTitle(e.target.value)} /><label className="sr-only" htmlFor="pc">Category</label><select id="pc" className="input w-auto" value={pcat} onChange={(e) => setPcat(e.target.value)}>{COMMUNITY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <label className="sr-only" htmlFor="pb">Post</label><textarea id="pb" className="input min-h-[80px] py-2" placeholder="Tell us more…" value={body} onChange={(e) => setBody(e.target.value)} />
              <div className="flex flex-wrap items-center gap-3">
                <label className="btn-outline btn-sm cursor-pointer"><Icon name="camera" className="w-4 h-4" />Photo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImg(await fileToDataUrl(f, 900, 0.75)); }} /></label>
                {myDesigns.length > 0 && <select className="input w-auto min-h-[36px] text-sm" value={shareDesign} onChange={(e) => setShareDesign(e.target.value)} aria-label="Share a saved design"><option value="">Share an AI design…</option>{myDesigns.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select>}
                {img && <img src={img} alt="Attached" className="w-12 h-12 rounded-lg object-cover" />}
                <button className="btn-forest btn-sm ml-auto">Post</button>
              </div>
              {err && <p className="text-sm text-terra-600" role="alert">{err}</p>}
            </form>
          ) : <div className="card p-4 mt-2 flex flex-wrap items-center justify-between gap-3"><p>Sign in to post, like and reply.</p><Link to="/login?next=/community" className="btn-forest btn-sm">Sign in</Link></div>}
          <ul className="mt-5 space-y-4">
            {list.map((p) => (
              <li key={p.id} className="card p-5">
                <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-full grid place-items-center text-white font-medium" style={{ background: `hsl(${p.avatarHue} 35% 42%)` }} aria-hidden="true">{p.author[0]}</span><div><p className="font-medium">{p.author}</p><p className="text-xs text-charcoal-500">{p.category} · {ago(p.createdAt)}</p></div>{p.designId && <span className="badge bg-forest text-cream ml-auto">AI-designed space</span>}</div>
                <h2 className="mt-3 text-2xl">{p.title}</h2><p className="mt-1 text-charcoal/85">{p.body}</p>
                {(p.image || p.art) && <div className="mt-3 rounded-xl overflow-hidden bg-sage-100 max-h-80 grid place-items-center">{p.image ? <img src={p.image} alt={`Photo shared by ${p.author}`} className="w-full object-cover" /> : <img src={artDataUrl(p.art!, p.id)} alt="" className="h-56" />}</div>}
                <div className="mt-3 flex gap-4 text-sm">
                  <button disabled={!user} onClick={() => posts.update(p.id, { liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) })} className={`inline-flex items-center gap-1 ${p.liked ? 'text-terra' : 'text-charcoal-500'} disabled:opacity-60`} aria-pressed={!!p.liked} aria-label={`Like, ${p.likes} likes`}><Icon name="heart" className={`w-5 h-5 ${p.liked ? 'fill-terra' : ''}`} />{p.likes}</button>
                  <button onClick={() => setOpen(open === p.id ? null : p.id)} className="inline-flex items-center gap-1 text-charcoal-500" aria-expanded={open === p.id}><Icon name="chat" className="w-5 h-5" />{p.replies.length} replies</button>
                </div>
                {open === p.id && (
                  <div className="mt-3 border-t border-cream-300 pt-3 space-y-3">
                    {p.replies.map((r, i) => <div key={i} className="text-sm bg-cream-200/60 rounded-xl p-3"><p className="font-medium">{r.author} <span className="text-xs text-charcoal-500 font-normal">· {ago(r.createdAt)}</span></p><p>{r.body}</p></div>)}
                    {user ? <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!reply.trim()) return; posts.update(p.id, { replies: [...p.replies, { author: user.name, body: reply.trim(), createdAt: new Date().toISOString() }] }); setReply(''); }}><label className="sr-only" htmlFor={`r-${p.id}`}>Reply</label><input id={`r-${p.id}`} className="input" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a kind reply" /><button className="btn-forest btn-sm">Reply</button></form> : <p className="text-sm"><Link className="underline" to="/login?next=/community">Sign in</Link> to reply.</p>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
        <aside className="space-y-5">
          {potw && <div className="card overflow-hidden"><ProductImage product={potw} className="aspect-[4/3]" /><div className="p-4"><p className="eyebrow">Plant of the Week</p><h2 className="text-2xl">{potw.name}</h2><p className="text-sm text-charcoal/80 mt-1">Silver-striped round leaves, pet-safe, and happiest in a humid bathroom or bedroom.</p><Link to={productPath(potw)} className="underline text-forest text-sm mt-2 inline-block">See the plant</Link></div></div>}
          <div className="rounded-2xl bg-forest text-cream p-5"><p className="text-sage text-sm">December challenge</p><h2 className="text-cream text-3xl mt-1">#MyRootedCorner</h2><p className="text-sm mt-2 text-cream/85">Show one corner of your home with plants. Any size, any budget. Our favourite three win a ₹1,000 gift card (sample).</p>{user ? <button className="btn-primary btn-sm mt-3" onClick={() => { setPcat('Show Your Space'); setTitle('#MyRootedCorner '); document.getElementById('pt')?.focus(); }}>Share your corner</button> : <Link to="/login?next=/community" className="btn-primary btn-sm mt-3">Sign in to join</Link>}</div>
          <div><h2 className="text-2xl">Member gallery</h2><div className="mt-3 grid grid-cols-3 gap-2">{gallery.map((p) => <div key={p.id} className="aspect-square rounded-xl bg-sage-100 overflow-hidden grid place-items-center">{p.image ? <img src={p.image} alt={p.title} className="w-full h-full object-cover" /> : p.art && <img src={artDataUrl(p.art, p.id)} alt={p.title} className="h-full" />}</div>)}</div></div>
          <div><h2 className="text-2xl">AI-designed spaces</h2><ul className="mt-2 text-sm space-y-1">{shared.map((p) => <li key={p.id}>{p.title} · <span className="text-charcoal-500">{p.author}</span></li>)}</ul><Link to="/design-my-space" className="btn-outline btn-sm mt-3">Design yours</Link></div>
          <p className="text-xs text-charcoal-500">Community guidelines: be kind, be honest, no selling. Posts and members shown are sample content.</p>
        </aside>
      </div>
    </div>
  );
}
