export type DataChat = {
    person: string[]
    chat: string[]
}

export type SelectedTextFile = {
    name: string
    content: string
}

export type TextFileDraft = {
    name: string
    content: string
}

export type WritableTextFileHandle = {
    getFile: () => Promise<File>
    createWritable: () => Promise<{
        write: (contents: string) => Promise<void>
        close: () => Promise<void>
    }>
}

export type WindowWithFilePickers = Window & {
    showOpenFilePicker?: (options: {
        multiple: boolean
        types: Array<{ description: string; accept: Record<string, string[]> }>
    }) => Promise<WritableTextFileHandle[]>
    showSaveFilePicker?: (options: { suggestedName: string }) => Promise<WritableTextFileHandle>
}

export type ToolCall = {
    id: string
    type: 'function'
    function: { name: string; arguments: string }
}

export type ApiMessage = {
    role: 'user' | 'assistant' | 'tool'
    content: string | null
    tool_call_id?: string
    tool_calls?: ToolCall[]
}

export type ChatState = DataChat & {
    loading: boolean
    error: string | null
    fileWriteDraft: TextFileDraft | null
}