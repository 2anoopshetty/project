import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { setAuth, logout } from './slices/authSlice'
import { api } from './api'
import { getSocket, disconnectSocket } from './socket'
import { setConversations, addMessage, setMessages, typingUpdate, presenceUpdate } from './slices/chatSlice'
import { initFirebaseAndGetFcmToken } from './firebase'

function useAuthSocket() {
  const token = useSelector((s) => s.auth.token)
  const dispatch = useDispatch()
  useEffect(() => {
    if (!token) return
    const socket = getSocket(token)
    socket.on('message:new', (m) => dispatch(addMessage(m)))
    socket.on('typing:update', (t) => dispatch(typingUpdate(t)))
    socket.on('presence:update', (p) => dispatch(presenceUpdate(p)))
    return () => {
      socket.off('message:new')
      socket.off('typing:update')
      socket.off('presence:update')
      disconnectSocket()
    }
  }, [token, dispatch])
}

function AuthGate({ children }) {
  const token = useSelector((s) => s.auth.token)
  if (!token) return <Navigate to="/login" replace />
  return children
}

function Login() {
  const dispatch = useDispatch()
  const [email, setEmail] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')

  async function googleSignIn() {
    /* global google */
    // Using Google Identity Services One Tap or popup
    // Expect window.google.accounts.id.initialize configured in index.html
  }

  async function requestOtp(e) {
    e.preventDefault()
    await api.post('/api/auth/otp/request', { email })
    setOtpSent(true)
  }
  async function verifyOtp(e) {
    e.preventDefault()
    const { data } = await api.post('/api/auth/otp/verify', { email, otp })
    dispatch(setAuth({ token: data.token, user: data.user }))
  }

  return (
    <div style={{ maxWidth: 420, margin: '40px auto', padding: 20 }}>
      <h2>Sign in</h2>
      <div id="g_id_onload" data-client_id={import.meta.env.VITE_GOOGLE_CLIENT_ID} data-context="signin" data-ux_mode="popup" data-callback="onGoogle" />
      <div className="g_id_signin" data-type="standard" data-shape="rectangular" data-theme="outline" data-text="sign_in_with" data-size="large" data-logo_alignment="left" />
      <hr />
      <form onSubmit={otpSent ? verifyOtp : requestOtp}>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required type="email" />
        {otpSent && <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit code" required />}
        <button type="submit">{otpSent ? 'Verify OTP' : 'Send OTP'}</button>
      </form>
      <button onClick={() => initFirebaseAndGetFcmToken()}>Enable push notifications</button>
    </div>
  )
}

function Conversations() {
  const dispatch = useDispatch()
  const token = useSelector((s) => s.auth.token)
  const conversations = useSelector((s) => s.chat.conversations)
  useAuthSocket()
  useEffect(() => {
    async function load() {
      const { data } = await api.get('/api/chat/conversations')
      dispatch(setConversations(data))
    }
    if (token) load()
  }, [token, dispatch])
  return (
    <div>
      <header style={{ display: 'flex', gap: 12, padding: 8, borderBottom: '1px solid #eee' }}>
        <Link to="/">Chats</Link>
        <Link to="/compose">Compose</Link>
        <Spacer />
        <LogoutButton />
      </header>
      <ul>
        {conversations.map((c) => (
          <li key={c._id}>
            <Link to={`/c/${c._id}`}>{c.title || (c.isGroup ? 'Group chat' : 'Direct message')}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Spacer() {
  return <div style={{ flex: 1 }} />
}

function LogoutButton() {
  const dispatch = useDispatch()
  return <button onClick={() => dispatch(logout())}>Logout</button>
}

function Thread({ conversationId }) {
  const dispatch = useDispatch()
  const messages = useSelector((s) => s.chat.messagesByConvId[conversationId] || [])
  useAuthSocket()
  useEffect(() => {
    const socket = getSocket(localStorage.getItem('token'))
    socket.emit('conversation:join', conversationId)
    return () => socket.emit('conversation:leave', conversationId)
  }, [conversationId])
  useEffect(() => {
    async function load() {
      const { data } = await api.get(`/api/chat/messages/${conversationId}`)
      dispatch(setMessages({ conversationId, messages: data }))
    }
    load()
  }, [conversationId, dispatch])
  return (
    <div>
      <ul>
        {messages.map((m) => (
          <li key={m._id}>{m.text || m.attachments?.map((a) => a.url).join(', ')}</li>
        ))}
      </ul>
      <Composer conversationId={conversationId} />
    </div>
  )
}

function Composer({ conversationId }) {
  const [text, setText] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [audioFile, setAudioFile] = useState(null)
  const socket = getSocket(localStorage.getItem('token'))
  async function send(e) {
    e.preventDefault()
    let attachments = []
    if (imageFile) {
      const fd = new FormData()
      fd.append('file', imageFile)
      const res = await fetch((import.meta.env.VITE_API_BASE || 'http://localhost:4000') + '/api/upload/image', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
        body: fd,
      })
      const att = await res.json()
      attachments.push(att)
      setImageFile(null)
    }
    if (audioFile) {
      const fd = new FormData()
      fd.append('file', audioFile)
      const res = await fetch((import.meta.env.VITE_API_BASE || 'http://localhost:4000') + '/api/upload/audio', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
        body: fd,
      })
      const att = await res.json()
      attachments.push(att)
      setAudioFile(null)
    }
    await api.post('/api/chat/messages', { conversationId, text, attachments })
    setText('')
  }
  return (
    <form onSubmit={send} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input value={text} onChange={(e) => setText(e.target.value)} onFocus={() => socket.emit('typing:start', { conversationId })} onBlur={() => socket.emit('typing:stop', { conversationId })} placeholder="Type a message" />
      <label>
        Image
        <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
      </label>
      <label>
        Audio
        <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} />
      </label>
      <button type="submit">Send</button>
    </form>
  )
}

function Compose() {
  const [memberIds, setMemberIds] = useState('')
  const [title, setTitle] = useState('')
  async function createConv(e) {
    e.preventDefault()
    const members = memberIds.split(',').map((s) => s.trim()).filter(Boolean)
    await api.post('/api/chat/conversations', { memberIds: members, title })
    window.location.href = '/'
  }
  return (
    <form onSubmit={createConv} style={{ display: 'grid', gap: 8 }}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" />
      <input value={memberIds} onChange={(e) => setMemberIds(e.target.value)} placeholder="Member IDs (comma separated)" />
      <button type="submit">Create</button>
    </form>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <AuthGate>
              <Conversations />
            </AuthGate>
          }
        />
        <Route
          path="/compose"
          element={
            <AuthGate>
              <Compose />
            </AuthGate>
          }
        />
        <Route
          path="/c/:conversationId"
          element={
            <AuthGate>
              <ThreadWrapper />
            </AuthGate>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

function ThreadWrapper() {
  const parts = window.location.pathname.split('/')
  const id = parts[2]
  return <Thread conversationId={id} />
}

export default App
