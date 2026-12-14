import axios from 'axios'
import { answerPayload, PipeworxAskTool, PipeworxDiscoverTool, PIPEWORX_GATEWAY } from './core'

jest.mock('axios')
const mockedAxios = axios as jest.Mocked<typeof axios>

const API_KEY = 'test-pipeworx-key-placeholder'

const askBody = {
    question: 'population of Norway',
    answer: [{ ask_pipeworx: { tool_selected: 'get_population' } }, { country: 'NO', population: 5550203 }]
}

describe('answerPayload', () => {
    it('drops the routing metadata block', () => {
        expect(answerPayload(askBody.answer)).toEqual([{ country: 'NO', population: 5550203 }])
    })

    it('keeps the answer when only metadata is present', () => {
        const only = [{ ask_pipeworx: { tool_selected: 'x' } }]
        expect(answerPayload(only)).toEqual(only)
    })

    it('passes a plain string through', () => {
        expect(answerPayload('42')).toBe('42')
    })
})

describe('PipeworxAskTool', () => {
    beforeEach(() => jest.resetAllMocks())

    it('posts the question anonymously and returns the answer data', async () => {
        mockedAxios.post.mockResolvedValue({ data: askBody })
        const result = await new PipeworxAskTool()._call('  population of Norway ')
        expect(mockedAxios.post).toHaveBeenCalledWith(
            `${PIPEWORX_GATEWAY}/ask`,
            { question: 'population of Norway' },
            expect.objectContaining({ headers: expect.not.objectContaining({ 'X-API-Key': expect.anything() }) })
        )
        expect(JSON.parse(result)).toEqual([{ country: 'NO', population: 5550203 }])
    })

    it('sends the key as X-API-Key', async () => {
        mockedAxios.post.mockResolvedValue({ data: askBody })
        await new PipeworxAskTool({ apiKey: API_KEY })._call('q')
        const headers = (mockedAxios.post.mock.calls[0][2] as any).headers
        expect(headers['X-API-Key']).toBe(API_KEY)
    })

    it('makes no request for an empty question', async () => {
        await expect(new PipeworxAskTool()._call('   ')).rejects.toThrow('needs a question')
        expect(mockedAxios.post).not.toHaveBeenCalled()
    })

    it('reports an HTTP error and redacts the key', async () => {
        mockedAxios.post.mockRejectedValue({ response: { status: 429, data: { error: { message: `slow down ${API_KEY}` } } } })
        const error = await new PipeworxAskTool({ apiKey: API_KEY })._call('q').catch((e) => e)
        expect(error.message).toContain('(429)')
        expect(error.message).not.toContain(API_KEY)
    })
})

describe('PipeworxDiscoverTool', () => {
    beforeEach(() => jest.resetAllMocks())

    const toolsBody = {
        tools: [
            { name: 'weather_get_forecast', pack: 'weather', description: 'Forecast.', inputSchema: { type: 'object' } },
            { name: 'weather_now', pack: 'weather', description: 'Now.' }
        ]
    }

    it('sends query and limit and returns slim tool rows', async () => {
        mockedAxios.get.mockResolvedValue({ data: toolsBody })
        const result = await new PipeworxDiscoverTool({ limit: 5 })._call('weather')
        expect(mockedAxios.get).toHaveBeenCalledWith(
            `${PIPEWORX_GATEWAY}/tools`,
            expect.objectContaining({ params: { q: 'weather', limit: 5 } })
        )
        expect(JSON.parse(result)).toEqual([
            { name: 'weather_get_forecast', pack: 'weather', description: 'Forecast.' },
            { name: 'weather_now', pack: 'weather', description: 'Now.' }
        ])
    })

    it('clamps the limit to 1-50', async () => {
        mockedAxios.get.mockResolvedValue({ data: toolsBody })
        await new PipeworxDiscoverTool({ limit: 500 })._call('weather')
        expect((mockedAxios.get.mock.calls[0][1] as any).params.limit).toBe(50)
    })

    it('makes no request for an empty query', async () => {
        await expect(new PipeworxDiscoverTool()._call('')).rejects.toThrow('needs a search query')
        expect(mockedAxios.get).not.toHaveBeenCalled()
    })

    it('returns an empty array when the response has no tools list', async () => {
        mockedAxios.get.mockResolvedValue({ data: {} })
        expect(await new PipeworxDiscoverTool()._call('x')).toBe('[]')
    })
})
