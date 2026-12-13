declare module 'sherpa-onnx-node' {
  export interface OfflineTtsVitsModelConfig {
    model: string;
    lexicon?: string;
    tokens: string;
    dataDir?: string;
    dictDir?: string;
    noiseScale?: number;
    noiseScaleW?: number;
    lengthScale?: number;
  }

  export interface OfflineTtsModelConfig {
    vits?: OfflineTtsVitsModelConfig;
    numThreads?: number;
    debug?: number;
    provider?: string;
  }

  export interface OfflineTtsConfig {
    model: OfflineTtsModelConfig;
    ruleFsts?: string;
    ruleFars?: string;
    maxNumSentences?: number;
    silenceScale?: number;
  }

  export interface OfflineTtsGenerateOptions {
    text: string;
    sid: number;
    speed: number;
  }

  export interface OfflineTtsAudio {
    samples: Float32Array;
    sampleRate: number;
  }

  export class OfflineTts {
    constructor(config: OfflineTtsConfig);
    readonly sampleRate: number;
    readonly numSpeakers: number;
    generate(options: OfflineTtsGenerateOptions): OfflineTtsAudio;
  }

  const sherpaOnnx: {
    OfflineTts: typeof OfflineTts;
  };

  export default sherpaOnnx;
}
