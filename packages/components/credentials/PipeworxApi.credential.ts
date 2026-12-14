import { INodeParams, INodeCredential } from '../src/Interface'

class PipeworxApi implements INodeCredential {
    label: string
    name: string
    version: number
    description: string
    inputs: INodeParams[]

    constructor() {
        this.label = 'Pipeworx API'
        this.name = 'pipeworxApi'
        this.version = 1.0
        this.description =
            'Optional. Pipeworx works without a key; a key from <a target="_blank" href="https://pipeworx.io">pipeworx.io</a> raises the anonymous limits'
        this.inputs = [
            {
                label: 'Pipeworx API Key',
                name: 'pipeworxApiKey',
                type: 'password',
                optional: true
            }
        ]
    }
}

module.exports = { credClass: PipeworxApi }
