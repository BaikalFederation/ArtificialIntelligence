export type SelectedTextFile = {
  name: string
  content: string
}

export type TextFileDraft = {
  name: string
  content: string
}

type WritableFile = {
  createWritable: () => Promise<{
    write: (contents: string) => Promise<void>
    close: () => Promise<void>
  }>
}

type WindowWithSavePicker = Window & {
  showSaveFilePicker?: (options: { suggestedName: string }) => Promise<WritableFile>
}

/** Read text only from a file explicitly selected by the user. */
export async function readSelectedFile(file: File): Promise<SelectedTextFile> {
  return { name: file.name, content: await file.text() }
}

/** Save text after the user explicitly invokes this function. */
export async function writeTextFile(draft: TextFileDraft): Promise<void> {
  const savePicker = (window as WindowWithSavePicker).showSaveFilePicker

  if (savePicker) {
    const handle = await savePicker({ suggestedName: draft.name })
    const writable = await handle.createWritable()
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
      description: 'Read text from a text file explicitly selected by the user in the chat.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'write_text_file',
      description: 'Prepare text for a file. Show the proposed text and wait for user confirmation before saving.',
      parameters: {
        type: 'object',
        properties: {
          filename: { type: 'string', description: 'Suggested output file name.' },
          content: { type: 'string', description: 'Full text to save.' },
        },
        required: ['content'],
        additionalProperties: false,
      },
    },
  },
] as const
