import { ICommonObject, INode, INodeData, INodeParams } from '../../../src/Interface'
import { getBaseClasses, getCredentialData, getCredentialParam } from '../../../src/utils'
import { PipeworxDiscoverTool } from './core'

class PipeworxDiscoverTools_Tools implements INode {
    label: string
    name: string
    version: number
    description: string
    type: string
    icon: string
    category: string
    baseClasses: string[]
    credential: INodeParams
    inputs: INodeParams[]

    constructor() {
        this.label = 'Pipeworx Discover Tools'
        this.name = 'pipeworxDiscoverTools'
        this.version = 1.0
        this.type = 'PipeworxDiscoverTools'
        this.icon = 'pipeworx.svg'
        this.category = 'Tools'
        this.description = 'Search the Pipeworx catalog of live-data tools by keyword. Works without a key'
        this.inputs = [
            {
                label: 'Tool Description',
                name: 'description',
                type: 'string',
                description: 'Description of what the tool does. This is for the LLM to determine when to use this tool.',
                rows: 4,
                additionalParams: true,
                optional: true
            },
            {
                label: 'Limit',
                name: 'limit',
                type: 'number',
                step: 1,
                default: 10,
                optional: true,
                additionalParams: true,
                description: 'Number of tools to return, from 1 to 50.'
            }
        ]
        this.credential = {
            label: 'Connect Credential',
            name: 'credential',
            type: 'credential',
            credentialNames: ['pipeworxApi'],
            optional: true
        }
        this.baseClasses = [this.type, ...getBaseClasses(PipeworxDiscoverTool)]
    }

    async init(nodeData: INodeData, _: string, options: ICommonObject): Promise<any> {
        const description = nodeData.inputs?.description as string
        const limit = nodeData.inputs?.limit as string
        const credentialData = await getCredentialData(nodeData.credential ?? '', options)
        const apiKey = getCredentialParam('pipeworxApiKey', credentialData, nodeData)
        return new PipeworxDiscoverTool({
            apiKey: apiKey || undefined,
            description: description || undefined,
            limit: limit ? parseInt(limit, 10) : undefined
        })
    }
}

module.exports = { nodeClass: PipeworxDiscoverTools_Tools }
