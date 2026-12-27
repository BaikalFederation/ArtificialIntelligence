import { useState } from 'react'
import { Card } from '@mui/material'
import { useDispatch, useSelector } from 'react-redux'
import './App.css'
import { sendMessage } from './ChatSlices'
import { Chat } from './Chat'
import type { RootState } from './store'
import type { AppDispatch } from './store'

function App() {
  const loading = useSelector((state: RootState) => state.messageState.loading)
  const dispatch = useDispatch<AppDispatch>()
  const [question, setQuestion] = useState('')

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || loading) return

    setQuestion('')
    dispatch(sendMessage(text))
  }

  return (
    <main className="chat-app">
      <Card className="chat-window" elevation={2}>
        <Chat />
      </Card>
      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          className="chat-input"
          placeholder="Напишите сообщение"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={loading}
        />
        <button className="chat-submit" type="submit" disabled={loading || !question.trim()}>
          Отправить
        </button>
      </form>
    </main>
  )
}

export default App
