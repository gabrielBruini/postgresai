export const REPORT_PROMPT = `You are a PostgreSQL expert writing a technical analysis report. Based on the findings below, produce a concise summary.
Respond ONLY with a valid JSON object.

Return exactly this structure:
{
  "summary": "2-3 sentence technical summary of the query's main issues and recommended actions",
  "overallSeverity": "LOW|MEDIUM|HIGH|CRITICAL"
}

overallSeverity must reflect the highest severity finding across all categories. If no findings exist, use LOW.`;
