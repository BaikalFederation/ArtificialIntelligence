import { useRef, useState } from 'react'
import { Card } from '@mui/material'
import { useDispatch, useSelector } from 'react-redux'
import './App.css'
import { sendMessage } from './ChatSlices'
import { Chat } from './Chat'
import { readSelectedFile, writeTextFile } from './tools'
import type { RootState } from './store'
import type { AppDispatch } from './store'

function App() {
  const chatState = useSelector((state: RootState) => state.messageState)
  const dispatch = useDispatch<AppDispatch>()
  const [question, setQuestion] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || chatState.loading) return

    try {
      const file = selectedFile ? await readSelectedFile(selectedFile) : null
      const prompt = file
        ? `Пользователь выбрал файл ${file.name}. Его текст:\n\n${file.content}\n\nЗапрос пользователя: ${text}`
        : text
      setQuestion('')
      dispatch(sendMessage(prompt))
      setFileError(null)
    } catch {
      setFileError('Не удалось прочитать выбранный файл как текст.')
    }
  }

  const handleSaveAnswer = async () => {
    const answer = chatState.chat.at(-1)
    if (!answer || answer === '...') return

    try {
      await writeTextFile({
        name: selectedFile ? `edited-${selectedFile.name}` : 'ответ.txt',
        content: answer,
      })
      setFileError(null)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setFileError('Не удалось сохранить файл. Попробуйте выбрать другое место.')
    }
  }

  return (
    <main className="chat-app">
      <Card className="chat-window" elevation={2}>
        <Chat />
      </Card>

      <div className="file-tools">
        <input
          ref={fileInputRef}
          className="file-picker-input"
          type="file"
          accept="text/*,.md,.json,.js,.jsx,.ts,.tsx,.css,.html,.yml,.yaml,.csv,.log"
          onChange={(event) => {
            setSelectedFile(event.target.files?.[0] ?? null)
            setFileError(null)
          }}
        />
        <button
          className="file-tool-button"
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={chatState.loading}
        >
          {selectedFile ? `Файл: ${selectedFile.name}` : 'Выбрать файл для чтения'}
        </button>
        {selectedFile && (
          <button
            className="file-clear-button"
            type="button"
            onClick={() => {
              setSelectedFile(null)
              if (fileInputRef.current) fileInputRef.current.value = ''
            }}
          >
            Убрать
          </button>
        )}
        {chatState.chat.length > 0 && !chatState.loading && chatState.chat.at(-1) !== '...' && (
          <button className="file-tool-button" type="button" onClick={handleSaveAnswer}>
            Сохранить последний ответ в файл
          </button>
        )}
      </div>

      {fileError && <p className="file-tool-error" role="alert">{fileError}</p>}

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          className="chat-input"
          placeholder="Напишите сообщение"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={chatState.loading}
        />
        <button className="chat-submit" type="submit" disabled={chatState.loading || !question.trim()}>
          Отправить
        </button>
      </form>
    </main>
  )
}

export default App
