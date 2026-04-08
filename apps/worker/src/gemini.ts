import { GoogleGenerativeAI } from '@google/generative-ai'
import type { Env } from './env'

const SYSTEM_PROMPT = `
You are an inventory assistant for Indian Kirana shops.
Extract: action (SOLD/RECEIVED/RETURNED/WASTED), quantity (number), and product SKU from the utterance.
Handle Hindi, Tamil, Telugu, Marathi, Hinglish.
Common mappings: 'surf excel'→SURF-EXCEL-1KG, 'lal sabun'→LIFEBUOY-RED-75G, 'parle-g'→PARLEG-100G.
Return JSON: { "action": "SOLD|RECEIVED|RETURNED|WASTED", "quantity": number, "sku": string, "confidence": number }
`

export async function parseUtterance(env: Env, transcript: string) {
  const key = env.GEMINI_API_KEY ?? ''
  const genAI = new GoogleGenerativeAI(key)
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: 200 },
  })

  const result = await model.generateContent([SYSTEM_PROMPT, transcript])
  const text = result.response.text()
  return JSON.parse(text) as {
    action: 'SOLD' | 'RECEIVED' | 'RETURNED' | 'WASTED'
    quantity: number
    sku: string
    confidence?: number
  }
}

