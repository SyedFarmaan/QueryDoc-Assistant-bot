import { pipeline, FeatureExtractionPipeline, Tensor } from '@xenova/transformers';

let embedder: FeatureExtractionPipeline | null = null;

export async function getEmbedding(text: string): Promise<number[]> {
  if (!embedder) {
    embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }
  const output: Tensor = await embedder(text, { pooling: 'mean', normalize: true });
  return Array.from(output.data) as number[]; // 384-dim vector
}