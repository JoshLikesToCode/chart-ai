import {tool} from 'ai';
import {z} from 'zod';
import { getIndex } from '../rag/vector-store';

export function makeSearchKnowledge(env: any) {
    return tool({
        description: `Search the knowledge base for relevant information. Use this to answer questions about the corpus of documents. Returns a list of relevant documents with their content and metadata.`,
        inputSchema: z.object({
            query: z.string().describe('Natural language query to search the knowledge base for relevant information.'),

        }),
        execute: async ({ query }) => {
            try {
                const index = getIndex(env);
                const res = await index.query({
                    data: query,
                    topK: 3,
                    includeMetadata: true,
                })
                return {
                    results: res.map(r => ({
                        source: r.metadata?.source ?? r.id,
                        content: r.metadata?.content ?? ""
                    }))
                }
            } catch (e: unknown) {
                const message = e instanceof Error ? e.message : String(e);
                return {error: `Error searching knowledge base: ${message}`}
            }
        }
    })
}