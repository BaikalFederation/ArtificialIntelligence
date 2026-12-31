import { useRef, useState } from 'react'
import { Card } from '@mui/material'
import { useDispatch, useSelector } from 'react-redux'
import './App.css'
import { clearFileWriteDraft, sendMessage } from './ChatSlices'
import { Chat } from './Chat'
import { pickExistingTextFile, readSelectedFile, writeTextFile } from './tools'
import type { WritableTextFileHandle } from './types'
import type { RootState } from './store'
import type { AppDispatch } from './store'

function App() {
  const chatState = useSelector((state: RootState) => state.messageState)
  const dispatch = useDispatch<AppDispatch>()
  const [question, setQuestion] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fileHandleRef = useRef<WritableTextFileHandle | null>(null)

  const handlePickFile = async () => {
    try {
      const selection = await pickExistingTextFile()
      if (selection) {
        setSelectedFile(selection.file)
        fileHandleRef.current = selection.handle
        setFileError(null)
      } else {
        fileInputRef.current?.click()
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setFileError('Не удалось открыть выбранный файл.')
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || chatState.loading) return

    try {
      const file = selectedFile ? await readSelectedFile(selectedFile) : null
      setQuestion('')
      dispatch(sendMessage({ text, selectedFile: file }))
      setFileError(null)
    } catch {
      setFileError('Не удалось прочитать выбранный файл как текст.')
    }
  }

  const handleConfirmWrite = async () => {
    const draft = chatState.fileWriteDraft
    if (!draft) return

    try {
      await writeTextFile(draft, fileHandleRef.current)
      dispatch(clearFileWriteDraft())
      setFileError(null)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setFileError('Не удалось записать файл. Проверьте разрешение на запись и попробуйте снова.')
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
            fileHandleRef.current = null
            setFileError(null)
          }}
        />
        <button
          className="file-tool-button"
          type="button"
          onClick={handlePickFile}
          disabled={chatState.loading}
        >
          {selectedFile ? `Выбран файл: ${selectedFile.name}` : 'Выбрать файл для инструментов'}
        </button>
        {selectedFile && (
          <button
            className="file-clear-button"
            type="button"
            onClick={() => {
              setSelectedFile(null)
              fileHandleRef.current = null
              if (fileInputRef.current) fileInputRef.current.value = ''
            }}
          >
            Убрать файл
          </button>
        )}
      </div>

      {chatState.fileWriteDraft && (
        <section className="file-write-draft" aria-label="Черновик записи файла">
          <strong>Модель предлагает записать: {chatState.fileWriteDraft.name}</strong>
          <pre>{chatState.fileWriteDraft.content}</pre>
          <div className="file-tools">
            <button className="chat-submit" type="button" onClick={handleConfirmWrite}>
              {fileHandleRef.current ? 'Подтвердить перезапись файла' : 'Подтвердить и сохранить как файл'}
            </button>
            <button
              className="file-clear-button"
              type="button"
              onClick={() => dispatch(clearFileWriteDraft())}
            >
              Отмена
            </button>
          </div>
          {fileHandleRef.current && <small>Текущий файл будет перезаписан только после подтверждения.</small>}
        </section>
      )}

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
