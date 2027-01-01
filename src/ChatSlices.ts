import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { ApiMessage, ChatState, SelectedTextFile, TextFileDraft, ToolCall } from './types'
import type { RootState } from './store'
import { fileTools } from './tools'

const initialState: ChatState = {
  person: [],
  chat: [],
  loading: false,
  error: null,
  fileWriteDraft: null,
}

export const sendMessage = createAsyncThunk<
  { answer: string; fileWriteDraft: TextFileDraft | null },
  { text: string; selectedFile: SelectedTextFile | null },
  { state: RootState; rejectValue: string }
>('Chat/sendMessage', async ({ text, selectedFile }, { getState, rejectWithValue }) => {
  const state = getState().messageState
  if (!state) return rejectWithValue('Ошибка Redux: state.messageState не найден')

  const messages: ApiMessage[] = state.person.slice(0, -1).flatMap((message, index) => {
    const answer = state.chat[index]
    return answer && answer !== '...'
      ? [{ role: 'user', content: message }, { role: 'assistant', content: answer }]
      : [{ role: 'user', content: message }]
  })
  messages.push({ role: 'user', content: text })

  let fileWriteDraft: TextFileDraft | null = null

  try {
    for (let round = 0; round < 5; round += 1) {
      const apiUrl = import.meta.env.VITE_API_URL || '/openai/v1/chat/completions'
      const apiKey = import.meta.env.VITE_GOOGLE_API_KEY
      const model = import.meta.env.VITE_GOOGLE_MODEL || 'gemini-3.5-flash-lite'

      if (apiUrl.startsWith('http') && !apiKey) {
        return rejectWithValue('Ключ API не настроен. Добавьте VITE_GOOGLE_API_KEY в Secrets GitHub Actions и повторно запустите деплой.')
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' }

      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`
        headers['x-goog-api-key'] = apiKey
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages,
          tools: fileTools,
          tool_choice: 'auto',
        }),
      })

      const rawResponse = await response.text()
      let data: any
      try {
        data = JSON.parse(rawResponse)
      } catch {
        const preview = rawResponse.trim().slice(0, 200)
        return rejectWithValue(
          response.ok
            ? `Сервис API вернул ответ не в формате JSON: ${preview || 'пустой ответ'}`
            : `API недоступен (${response.status}). GitHub Pages не должен использовать локальный Vite-прокси. Проверьте VITE_API_URL и VITE_GOOGLE_API_KEY.`,
        )
      }

      console.log('Google AI response status:', response.status)
      console.log('Google AI response body:', data)

      if (!response.ok) {
        const apiMessage = data.error?.message
        const apiDetails = data.error?.details
        const detailsText = apiDetails ? ` Данные API: ${JSON.stringify(apiDetails)}` : ''
        const fallbackDetails = data.message || data.error || JSON.stringify(data)
        return rejectWithValue(
          apiMessage
            ? `${apiMessage}${detailsText}`
            : `Ошибка запроса (${response.status}): ${typeof fallbackDetails === 'string' ? fallbackDetails : JSON.stringify(fallbackDetails)}`,
        )
      }

      const assistantMessage = data.choices?.[0]?.message
      const toolCalls = assistantMessage?.tool_calls as ToolCall[] | undefined
      if (!toolCalls?.length) {
        const answer = assistantMessage?.content
        if (typeof answer !== 'string' || !answer.trim()) {
          return rejectWithValue('Google AI вернул пустой ответ')
        }
        return { answer: answer.trim(), fileWriteDraft }
      }

      messages.push({
        role: 'assistant',
        content: assistantMessage.content ?? null,
        tool_calls: toolCalls,
      })

      for (const toolCall of toolCalls) {
        let result: string
        let args: { content?: unknown } = {}
        try {
          args = JSON.parse(toolCall.function.arguments || '{}')
        } catch {
          result = 'Ошибка: аргументы инструмента имеют некорректный JSON.'
          messages.push({ role: 'tool', tool_call_id: toolCall.id, content: result })
          continue
        }

        if (toolCall.function.name === 'read_selected_file') {
          result = selectedFile
            ? JSON.stringify(selectedFile)
            : 'Файл не выбран. Попросите пользователя выбрать текстовый файл в приложении.'
        } else if (toolCall.function.name === 'write_selected_file') {
          if (typeof args.content !== 'string') {
            result = 'Ошибка: параметр content должен содержать текст.'
          } else {
            fileWriteDraft = {
              name: selectedFile?.name ?? 'ответ.txt',
              content: args.content,
            }
            result = selectedFile
              ? `Черновик для замены файла ${selectedFile.name} подготовлен. Файл еще не записан: нужно явное подтверждение пользователя.`
              : 'Черновик подготовлен, но файл не выбран. Попросите пользователя выбрать существующий файл; ничего не записано.'
          }
        } else {
          result = `Неизвестный инструмент: ${toolCall.function.name}`
        }

        messages.push({ role: 'tool', tool_call_id: toolCall.id, content: result })
      }
    }

    return {
      answer: fileWriteDraft
        ? 'Черновик записи подготовлен. Проверьте его и подтвердите перезапись выбранного файла.'
        : 'Не удалось завершить вызов инструмента за допустимое число шагов.',
      fileWriteDraft,
    }
  } catch (error) {
    console.error('Google AI fetch/tool error:', error)
    return rejectWithValue(
      error instanceof Error ? `Не удалось получить ответ: ${error.message}` : 'Не удалось получить ответ',
    )
  }
})

const chatSlices = createSlice({
  name: 'Chat',
  initialState,
  reducers: {
    clearFileWriteDraft: (state) => {
      state.fileWriteDraft = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendMessage.pending, (state, action) => {
        state.person.push(action.meta.arg.text)
        state.chat.push('...')
        state.loading = true
        state.error = null
        state.fileWriteDraft = null
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        const lastIndex = state.chat.length - 1
        if (lastIndex >= 0) state.chat[lastIndex] = action.payload.answer
        state.fileWriteDraft = action.payload.fileWriteDraft
        state.loading = false
      })
      .addCase(sendMessage.rejected, (state, action) => {
        const errorMessage = action.payload || action.error.message || 'Не удалось получить ответ'
        const lastIndex = state.chat.length - 1
        if (lastIndex >= 0) state.chat[lastIndex] = errorMessage
        state.loading = false
        state.error = errorMessage
      })
  },
})

export const { clearFileWriteDraft } = chatSlices.actions
export default chatSlices.reducer