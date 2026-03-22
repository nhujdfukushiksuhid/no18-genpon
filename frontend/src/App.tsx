import { useState, useEffect } from 'react'
import './App.css'

interface PostData { id: number; username: string; content: string; }
interface AnnouncementData { id: number; title: string; content: string; created_at: string; }
interface ProfileData { username?: string; facility_name: string; service_type: string; pr_message: string; }

function App() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [adminCode, setAdminCode] = useState("")
  const [status, setStatus] = useState("")
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loggedInUser, setLoggedInUser] = useState("")
  const [isAdmin, setIsAdmin] = useState(false) 
  
  const [activeTab, setActiveTab] = useState("home") 

  const [posts, setPosts] = useState<PostData[]>([])
  const [newPost, setNewPost] = useState("")
  const [editingPostId, setEditingPostId] = useState<number | null>(null)
  const [editContent, setEditContent] = useState("")

  const [announcements, setAnnouncements] = useState<AnnouncementData[]>([])
  const [newAnnTitle, setNewAnnTitle] = useState("")
  const [newAnnContent, setNewAnnContent] = useState("")

  const [myProfile, setMyProfile] = useState<ProfileData>({ facility_name: "", service_type: "", pr_message: "" })
  const [allProfiles, setAllProfiles] = useState<ProfileData[]>([])
  const [profileMessage, setProfileMessage] = useState("")

  const fetchData = async (token: string) => {
    fetch('/api/posts', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json()).then(data => { if(Array.isArray(data)) setPosts(data); });
      
    fetch('/api/announcements', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json()).then(data => { if(Array.isArray(data)) setAnnouncements(data); });

    fetch('/api/profile/me', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json()).then(data => { if(data) setMyProfile(data); });

    fetch('/api/profiles', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json()).then(data => { if(Array.isArray(data)) setAllProfiles(data); });
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      fetch('/api/me', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => {
        if (data.username) {
          setIsLoggedIn(true);
          setLoggedInUser(data.username);
          setIsAdmin(data.is_admin);
          fetchData(token);
        }
      });
    }
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("登録中...");
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, admin_code: adminCode }),
    });
    const data = await res.json();
    setStatus(res.ok ? "✅ " + data.message : "❌ " + data.detail);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("認証中...");
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem("token", data.token);
      setIsLoggedIn(true);
      setLoggedInUser(data.username);
      setIsAdmin(data.is_admin);
      setStatus("");
      setActiveTab("home");
      fetchData(data.token);
    } else {
      setStatus("❌ " + data.detail);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsLoggedIn(false);
    setLoggedInUser("");
    setIsAdmin(false);
    setUsername(""); setPassword(""); setAdminCode("");
    setStatus("ログアウトしました");
  };

  const handleAddPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost) return;
    const token = localStorage.getItem("token");
    await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ content: newPost }) });
    setNewPost(""); if (token) fetchData(token);
  };
  const handleDeletePost = async (id: number) => {
    if (!window.confirm("本当にこの投稿を削除しますか？")) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/posts/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    if (res.ok && token) fetchData(token);
  };
  const handleUpdatePost = async (id: number) => {
    if (!editContent) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/posts/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ content: editContent }) });
    if (res.ok && token) { setEditingPostId(null); fetchData(token); }
  };
  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle || !newAnnContent) return;
    const token = localStorage.getItem("token");
    await fetch('/api/announcements', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ title: newAnnTitle, content: newAnnContent }) });
    setNewAnnTitle(""); setNewAnnContent(""); if (token) fetchData(token);
  };
  const handleDeleteAnnouncement = async (id: number) => {
    if (!window.confirm("このお知らせを削除しますか？")) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/announcements/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    if (res.ok && token) fetchData(token);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage("保存中...");
    const token = localStorage.getItem("token");
    const res = await fetch('/api/profile/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(myProfile),
    });
    if (res.ok) {
      setProfileMessage("✅ プロフィールを保存しました！");
      if (token) fetchData(token); 
    } else {
      setProfileMessage("❌ 保存に失敗しました");
    }
  };

  if (isLoggedIn) {
    return (
      <div className="container-wrapper"> {/* 💡 修正：ヘッダー画像のためにコンテナを囲む */}
        <header className="main-header">
          {/* 💡 ここに画面最上部のイラスト画像が入る（CSSで指定） */}
          <div className="header-content">
            <h3 className="association-name">一般社団法人 日本福祉事業者協会</h3>
            <h1>会員ポータル</h1>
          </div>
        </header>

        <div className="container" style={{ maxWidth: '900px' }}>
          <div className="card">
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
              <div className="user-status">
                ログインID：<strong>{loggedInUser}</strong>
                {isAdmin && <span className="admin-badge" style={{marginLeft: '10px'}}>本部権限</span>}
              </div>
              <button onClick={handleLogout} className="danger" style={{ padding: '8px 20px' }}>ログアウト</button>
            </div>

            {/* まるっこいタブメニュー */}
            <div className="tabs-container">
              <button onClick={() => setActiveTab("home")} className={`tab-button ${activeTab === "home" ? "active" : ""}`}>🌱 ホーム</button>
              <button onClick={() => setActiveTab("members")} className={`tab-button ${activeTab === "members" ? "active" : ""}`}>👥 会員名簿</button>
              <button onClick={() => setActiveTab("mypage")} className={`tab-button ${activeTab === "mypage" ? "active" : ""}`}>🏠 マイページ</button>
            </div>
            
            {/* ホームタブ */}
            {activeTab === "home" && (
              <div style={{display: 'flex', gap: '30px', flexDirection: 'row', flexWrap: 'wrap', width: '100%'}}>
                <div style={{flex: '1 1 350px'}}>
                  <h2 className="section-title">📢 本部からのお知らせ</h2>
                  {isAdmin && (
                    <form onSubmit={handleAddAnnouncement} className="post-form-card" style={{backgroundColor: '#FFF8E7', borderColor: '#F4A261'}}>
                      <p style={{fontSize: '0.85em', margin: '0 0 10px 0', color: 'var(--accent-color)', fontWeight: 'bold'}}>※本部専用 配信フォーム</p>
                      <input type="text" placeholder="タイトル" value={newAnnTitle} onChange={(e) => setNewAnnTitle(e.target.value)} />
                      <input type="text" placeholder="内容" value={newAnnContent} onChange={(e) => setNewAnnContent(e.target.value)} />
                      <button type="submit" className="primary" style={{backgroundColor: 'var(--accent-color)'}}>お知らせを配信</button>
                    </form>
                  )}
                  <div className="posts-timeline">
                    {announcements.map(ann => (
                      <div key={ann.id} className="post-item" style={{borderLeft: '5px solid var(--accent-color)'}}>
                        <div className="post-meta">
                          <span>{ann.created_at}</span>
                          {isAdmin && <button onClick={() => handleDeleteAnnouncement(ann.id)} style={{background: 'none', border: 'none', color: 'var(--accent-color)', cursor: 'pointer', padding: 0, boxShadow: 'none'}}>削除</button>}
                        </div>
                        <h4 style={{margin: '5px 0', fontSize: '1.1em'}}>{ann.title}</h4>
                        <p style={{margin: 0, color: 'var(--text-color)'}}>{ann.content}</p>
                      </div>
                    ))}
                    {announcements.length === 0 && <p style={{color: 'var(--sub-text-color)', textAlign: 'center'}}>現在お知らせはありません。</p>}
                  </div>
                </div>

                <div style={{flex: '1 1 350px'}}>
                  <h2 className="section-title">💬 会員情報交換</h2>
                  <div className="post-form-card">
                    <form onSubmit={handleAddPost} className="post-form" style={{gap: '10px'}}>
                      <input type="text" placeholder="会員への質問や情報共有をどうぞ..." value={newPost} onChange={(e) => setNewPost(e.target.value)} className="post-input" />
                      <button type="submit" className="primary">投稿</button>
                    </form>
                  </div>
                  <div className="posts-timeline">
                    {posts.map(post => (
                      <div key={post.id} className="post-item" style={{borderLeft: '5px solid var(--primary-color)'}}>
                        <div className="post-meta">
                          <span style={{fontWeight: 'bold'}}>🏢 {post.username}</span>
                          {(post.username === loggedInUser || isAdmin) && (
                            <div style={{ display: 'flex', gap: '10px' }}>
                              {post.username === loggedInUser && <button onClick={() => { setEditingPostId(post.id); setEditContent(post.content); }} style={{ padding: '4px 12px', fontSize: '0.8em', backgroundColor: '#F0F5ED', color: 'var(--primary-color)', boxShadow: 'none' }}>編集</button>}
                              <button onClick={() => handleDeletePost(post.id)} style={{ padding: '4px 12px', fontSize: '0.8em', backgroundColor: '#FFF0E5', color: 'var(--accent-color)', boxShadow: 'none' }}>削除</button>
                            </div>
                          )}
                        </div>
                        <div className="post-content">
                          {editingPostId === post.id ? (
                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                              <input type="text" value={editContent} onChange={(e) => setEditContent(e.target.value)} style={{ flex: 1 }} />
                              <button onClick={() => handleUpdatePost(post.id)} className="primary" style={{ padding: '10px 15px' }}>保存</button>
                              <button onClick={() => setEditingPostId(null)} className="secondary" style={{ padding: '10px 15px' }}>取消</button>
                            </div>
                          ) : (post.content)}
                        </div>
                      </div>
                    ))}
                    {posts.length === 0 && <p style={{color: 'var(--sub-text-color)', textAlign: 'center'}}>まだ投稿はありません。</p>}
                  </div>
                </div>
              </div>
            )}

            {/* マイページタブ */}
            {activeTab === "mypage" && (
              <div className="card" style={{ alignItems: 'center', backgroundColor: '#FAFCFA' }}>
                <h2 style={{color: 'var(--primary-color)'}}>🏠 事業所プロフィールの編集</h2>
                <p style={{ color: 'var(--sub-text-color)', marginBottom: '30px' }}>ここで登録した情報は、「会員名簿」で他の会員に公開されます。</p>
                <form onSubmit={handleSaveProfile} style={{ maxWidth: '600px', margin: '0 auto' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px', color: 'var(--primary-color)' }}>事業所・施設名</label>
                    <input type="text" value={myProfile.facility_name} onChange={(e) => setMyProfile({...myProfile, facility_name: e.target.value})} style={{ width: '100%', boxSizing: 'border-box' }} placeholder="例：さくら介護センター" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px', color: 'var(--primary-color)' }}>提供サービス</label>
                    <input type="text" value={myProfile.service_type} onChange={(e) => setMyProfile({...myProfile, service_type: e.target.value})} style={{ width: '100%', boxSizing: 'border-box' }} placeholder="例：訪問介護、就労移行支援" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px', color: 'var(--primary-color)' }}>PRメッセージ・特徴</label>
                    <textarea value={myProfile.pr_message} onChange={(e) => setMyProfile({...myProfile, pr_message: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', minHeight: '120px' }} placeholder="施設の強みや、他の事業所と連携したいことなどをご記入ください"></textarea>
                  </div>
                  <button type="submit" className="primary" style={{ marginTop: '10px' }}>プロフィールを保存・公開する</button>
                  {profileMessage && <p style={{ fontWeight: 'bold', textAlign: 'center', color: 'var(--accent-color)' }}>{profileMessage}</p>}
                </form>
              </div>
            )}

            {/* 会員名簿タブ */}
            {activeTab === "members" && (
              <div style={{ width: '100%' }}>
                <div className="middle-banner">
                  {/* 💡 ここに地図のような画像が入る（CSSで指定） */}
                  {/* ダミーの地図風デザインをCSSで表現 */}
                </div>
                
                <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                  <h2 style={{color: 'var(--primary-color)'}}>👥 協会 会員名簿</h2>
                  <p style={{ color: 'var(--sub-text-color)' }}>協会員のネットワークづくりにご活用ください。</p>
                </div>
                
                <div className="members-grid">
                  {allProfiles.map((prof, index) => (
                    <div key={index} className="member-card">
                      <div style={{ fontSize: '0.8em', color: 'var(--sub-text-color)', marginBottom: '15px' }}>ID: {prof.username}</div>
                      <h3 style={{ margin: '0 0 15px 0', color: 'var(--primary-color)' }}>{prof.facility_name || "(未登録)"}</h3>
                      <p style={{ fontSize: '0.95em', margin: '0 0 15px 0' }}><strong style={{color: 'var(--text-color)'}}>サービス:</strong><br/>{prof.service_type || "-"}</p>
                      <div style={{ fontSize: '0.9em', color: 'var(--text-color)', backgroundColor: '#F5F9F3', padding: '15px', borderRadius: '16px', lineHeight: '1.5' }}>
                        {prof.pr_message || "PRメッセージはまだありません。"}
                      </div>
                    </div>
                  ))}
                  {allProfiles.length === 0 && <p style={{ textAlign: 'center', width: '100%', color: 'var(--sub-text-color)' }}>登録されているプロフィールはありません。</p>}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container" style={{ maxWidth: '500px' }}>
      <div className="card">
        <h3 className="association-name">一般社団法人 日本福祉事業者協会</h3>
        <h1>会員ポータル</h1>
        <form>
          <input type="text" placeholder="ログインID (事業所名など)" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input type="password" placeholder="パスワード" value={password} onChange={(e) => setPassword(e.target.value)} />
          <input type="password" placeholder="管理者用コード (一般登録の場合は空欄)" value={adminCode} onChange={(e) => setAdminCode(e.target.value)} />
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', width: '100%' }}>
            <button onClick={handleLogin} className="primary" style={{flex: 1}}>ログイン</button>
            <button onClick={handleRegister} className="secondary" style={{flex: 1}}>新規登録</button>
          </div>
        </form>
        <p className="status-message">{status}</p>
      </div>
    </div>
  )
}

export default App