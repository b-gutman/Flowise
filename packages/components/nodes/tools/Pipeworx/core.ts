import axios from 'axios'
import { Tool } from '@langchain/core/tools'

export const PIPEWORX_GATEWAY = 'https://gateway.pipeworx.io'
const USER_AGENT = 'flowise-pipeworx-node'
const MAX_DISCOVER_LIMIT = 50

interface PipeworxToolFields {
    apiKey?: string
    description?: string
    timeoutMs?: number
}

const requestHeaders = (apiKey?: string): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'User-Agent': USER_AGENT }
    if (apiKey) headers['X-API-Key'] = apiKey
    return headers
}

/** Turn a failed request into an Error that never carries the API key. */
const toError = (error: any, apiKey?: string): Error => {
    const status = error?.response?.status
    const body = error?.response?.data
    let detail = typeof body === 'string' ? body : body?.error?.message ?? body?.message ?? body?.error ?? error?.message ?? ''
    if (typeof detail !== 'string') detail = JSON.stringify(detail)
    if (apiKey) detail = detail.split(apiKey).join('***')
    return new Error(`Pipeworx request failed${status ? ` (${status})` : ''}: ${detail.slice(0, 300)}`)
}

/** `ask` prepends a routing-metadata block; keep only the answer data. */
export const answerPayload = (answer: unknown): unknown => {
    const items = Array.isArray(answer) ? answer : [answer]
    const data = items.filter((item) => !(item && typeof item === 'object' && 'ask_pipeworx' in (item as object)))
    if (!data.length) return answer
    return Array.isArray(answer) ? data : data[0]
}

export class PipeworxAskTool extends Tool {
    static lc_name() {
        return 'PipeworxAskTool'
    }

    name = 'pipeworx_ask'
    description =
        'Ask a plain-language question that live public data can answer (SEC filings, FDA records, economic statistics, weather and more). Input should be the question. Returns the answer as JSON.'
    private apiKey?: string
    private timeoutMs: number

    constructor(fields: PipeworxToolFields = {}) {
        super()
        this.apiKey = fields.apiKey
        this.timeoutMs = fields.timeoutMs ?? 90000
        if (fields.description) this.description = fields.description
    }

    async _call(question: string): Promise<string> {
        const q = (question ?? '').trim()
        if (!q) throw new Error('Pipeworx Ask needs a question')
        try {
            const response = await axios.post(
                `${PIPEWORX_GATEWAY}/ask`,
                { question: q },
                {
                    headers: requestHeaders(this.apiKey),
                    timeout: this.timeoutMs
                }
            )
            return JSON.stringify(answerPayload(response.data?.answer))
        } catch (error) {
            throw toError(error, this.apiKey)
        }
    }
}

export class PipeworxDiscoverTool extends Tool {
    static lc_name() {
        return 'PipeworxDiscoverTool'
    }

    name = 'pipeworx_discover_tools'
    description =
        'Search the Pipeworx catalog of live-data tools. Input should be keywords for the task, such as "weather forecast". Returns a JSON array of matching tools with name, pack and description.'
    private apiKey?: string
    private limit: number
    private timeoutMs: number

    constructor(fields: PipeworxToolFields & { limit?: number } = {}) {
        super()
        this.apiKey = fields.apiKey
        this.limit = Math.min(Math.max(Math.trunc(fields.limit ?? 10) || 10, 1), MAX_DISCOVER_LIMIT)
        this.timeoutMs = fields.timeoutMs ?? 30000
        if (fields.description) this.description = fields.description
    }

    async _call(query: string): Promise<string> {
        const q = (query ?? '').trim()
        if (!q) throw new Error('Pipeworx Discover Tools needs a search query')
        try {
            const response = await axios.get(`${PIPEWORX_GATEWAY}/tools`, {
                headers: requestHeaders(this.apiKey),
                params: { q, limit: this.limit },
                timeout: this.timeoutMs
            })
            const tools = Array.isArray(response.data?.tools) ? response.data.tools : []
            return JSON.stringify(tools.map((t: any) => ({ name: t.name, pack: t.pack, description: t.description })))
        } catch (error) {
            throw toError(error, this.apiKey)
        }
    }
}
