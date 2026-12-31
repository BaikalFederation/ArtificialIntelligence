import type {
  SelectedTextFile,
  TextFileDraft,
  WritableTextFileHandle,
  WindowWithFilePickers,
} from './types'

/** Read text only from a file explicitly selected by the user. */
export async function readSelectedFile(file: File): Promise<SelectedTextFile> {
  return { name: file.name, content: await file.text() }
}

/** Open a user-authorized existing file, preserving its writable handle where supported. */
export async function pickExistingTextFile(): Promise<{
  file: File
  handle: WritableTextFileHandle
} | null> {
  const picker = (window as WindowWithFilePickers).showOpenFilePicker
  if (!picker) return null

  const [handle] = await picker({
    multiple: false,
    types: [{
      description: 'Текстовые файлы',
      accept: { 'text/*': ['.txt', '.md', '.csv', '.log', '.json', '.js', '.ts', '.tsx', '.css', '.html'] },
    }],
  })
  const file = await handle.getFile()
  return { file, handle }
}

/** Write into the chosen existing file, or ask the user to select a save destination. */
export async function writeTextFile(draft: TextFileDraft, handle?: WritableTextFileHandle | null): Promise<void> {
  if (handle) {
    const writable = await handle.createWritable()
    await writable.write(draft.content)
    await writable.close()
    return
  }

  const savePicker = (window as WindowWithFilePickers).showSaveFilePicker
  if (savePicker) {
    const destination = await savePicker({ suggestedName: draft.name })
    const writable = await destination.createWritable()
    await writable.write(draft.content)
    await writable.close()
    return
  }

  const url = URL.createObjectURL(new Blob([draft.content], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = draft.name
  link.click()
  URL.revokeObjectURL(url)
}

/** Function declarations for providers that support OpenAI-compatible tools. */
export const fileTools = [
  {
    type: 'function',
    function: {
      name: 'read_selected_file',
      description: 'Read text from the file explicitly selected by the user in the chat.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'write_selected_file',
      description: 'Prepare complete replacement text for the selected file. Do not claim it was saved; the user must approve the write in the app.',
      parameters: {
        type: 'object',
        properties: {
          content: { type: 'string', description: 'Full text to write into the selected file.' },
        },
        required: ['content'],
        additionalProperties: false,
      },
    },
  },
] as const
