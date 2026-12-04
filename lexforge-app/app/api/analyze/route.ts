import { generateText, Output } from 'ai'
import { z } from 'zod'
import { CORPUS, verifyCitations } from '@/lib/lexforge'

export const maxDuration = 60

const inputSchema = z.object({ feature: z.string().trim().min(1).max(6000), amendment: z.string().trim().max(3000).optional() })
const citationSchema = z.object({ name: z.string(), clauseId: z.string(), verbatimQuote: z.string() })
const outputSchema = z.object({
  featureName: z.string(), summary: z.string(), dataFlowSteps: z.array(z.string()),
  guardrailStatus: z.enum(['PASSED', 'STATUTORY_VIOLATION_BLOCKED']), guardrailMessage: z.string(),
  conflictMatrix: z.array(z.object({ id: z.string(), conflictTitle: z.string(), jurisdictionA: citationSchema, jurisdictionB: citationSchema, contradictionExplanation: z.string(), technicalWorkaround: z.string() })),
})

export async function POST(request: Request) {
  let input: z.infer<typeof inputSchema>
  try {
    input = inputSchema.parse(await request.json())
  } catch {
    return Response.json({ error: 'Enter a feature description of up to 6,000 characters.' }, { status: 400 })
  }

  try {
    const { output } = await generateText({
      model: 'google/gemini-2.5-flash',
      output: Output.object({ schema: outputSchema }),
      system: `You are LexForge, a legal-engineering research assistant. Analyze the feature against only the supplied reference excerpts. They may be incomplete or inaccurate and are not authoritative. Never claim the analysis proves compliance. Explain conditional applicability, exceptions, uncertainty, and when counsel must review. Do not invent citations or quote text that does not appear exactly in the supplied excerpts. A conflict should be a potential tension, not a definitive legal conclusion. The amendment is a user-provided hypothetical scenario, not established law. Suggest practical technical mitigations without promising legal compliance. Flag a potential violation with STATUTORY_VIOLATION_BLOCKED; PASSED only means the model did not identify a potential violation in the limited excerpts, not that a guardrail actually enforced anything.`,
      prompt: `FEATURE:\n${input.feature}\n\nHYPOTHETICAL AMENDMENT:\n${input.amendment || 'None'}\n\nREFERENCE EXCERPTS:\n${JSON.stringify(CORPUS)}\n\nFor each potential conflict, include two non-empty exact substring quotations and their clause IDs from these excerpts. If there are no supported conflicts, return an empty matrix. Provide a concise summary and practical data flow steps.`,
    })
    return Response.json({ ...output, conflictMatrix: verifyCitations(output.conflictMatrix), generatedAt: new Date().toISOString() })
  } catch (error) {
    console.error('LexForge analysis failed:', error instanceof Error ? error.message : 'Unknown error')
    const message = error instanceof Error && error.name === 'GatewayAuthenticationError'
      ? 'AI Gateway authentication is unavailable in this environment. Analysis cannot run here yet.'
      : 'Analysis could not be completed. Please try again.'
    return Response.json({ error: message }, { status: 503 })
  }
}
