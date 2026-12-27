import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { DataChat } from './types'
import type { RootState } from './store'

const initialState: DataChat & { loading: boolean; error: string | null } = {
  person: [],
  chat: [],
  loading: false,
  error: null,
}

export const sendMessage = createAsyncThunk<string, string, { state: RootState }>(
  'Chat/sendMessage',
  async (text, { getState, rejectWithValue }) => {
    const state = getState().messageState

    if (!state) {
      return rejectWithValue('Ошибка Redux: state.messageState не найден')
    }

    // pending добавил текущее сообщение и '...' в конец массива.
    // Поэтому предыдущее сообщение и ответ берём без последнего элемента.
    const history = state.person.slice(0, -1).flatMap((message, index) => {
      const answer = state.chat[index]
      return answer && answer !== '...'
        ? [
            { role: 'user' as const, content: message },
            { role: 'assistant' as const, content: answer },
          ]
        : [{ role: 'user' as const, content: message }]
    })

    try {
      const response = await fetch('/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-3.5-flash-lite',
          messages: [...history, { role: 'user', content: text }],
        }),
      })

      const data = await response.json()
      console.log('Google AI response status:', response.status)
      console.log('Google AI response body:', data)

      if (!response.ok) {
        const message = data.error?.message || `Ошибка запроса (${response.status})`
        return rejectWithValue(message)
      }

      const answer = data?.choices?.[0]?.message?.content
      if (typeof answer !== 'string' || !answer.trim()) {
        return rejectWithValue('Google AI вернул пустой ответ')
      }

      console.log('Google AI answer:', answer)
      return answer.trim()
    } catch (error) {
      console.error('Google AI fetch error:', error)
      return rejectWithValue(
        error instanceof Error ? `Не удалось получить ответ: ${error.message}` : 'Не удалось получить ответ',
      )
    }
  },
)

const chatSlices = createSlice({
  name: 'Chat',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(sendMessage.pending, (state, action) => {
        state.person.push(action.meta.arg)
        state.chat.push('...')
        state.loading = true
        state.error = null
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        console.log('sendMessage.fulfilled:', action.payload)
        if (state.chat.length > 0) {
          state.chat[state.chat.length - 1] = action.payload
        }
        state.loading = false
      })
      .addCase(sendMessage.rejected, (state, action) => {
        const errorMessage =
          (typeof action.payload === 'string' && action.payload) ||
          action.error.message ||
          'Не удалось получить ответ'

        console.log('sendMessage.rejected:', errorMessage)
        if (state.chat.length > 0) {
          state.chat[state.chat.length - 1] = errorMessage
        }
        state.loading = false
        state.error = errorMessage
      })
  },
})

export default chatSlices.reducer