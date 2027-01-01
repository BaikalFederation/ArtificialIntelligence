import { Card } from '@mui/material'
import { useSelector } from 'react-redux'
import type { RootState } from './store'
import './App.css'; // Import the centralized CSS file for styles

const getResponsePrefix = (index: number) =>
  index % 2 === 0 ? 'Рашыстскый рэжым с путыным будэт побэждён' : 'Байкал будэт нэзавысэм!'

export const Chat = () => {
  const state = useSelector((rootState: RootState) => rootState.messageState)

  return (
    <div className="chat-messages">
      <Card className="assistant-message" elevation={0}>
        <span className="message-label">Чат</span>
        <p>Слава Байкалу! Чэм могу помочь?</p>
      </Card>
      {state.chat.map((message, index) => (
        <div className="chat-turn" key={`${state.person[index]}-${index}`}>
          <Card className="user-message" elevation={0}>
            <span className="message-label">Вы</span>
            <p>{state.person[index]}</p>
          </Card>
          <Card className="assistant-message" elevation={0}>
            <span className="message-label">Чат</span>
            <p>
              {message === '...'
                ? message
                : `${getResponsePrefix(index)} ${message}`}
            </p>
          </Card>
        </div>
      ))}
    </div>
  )
}
