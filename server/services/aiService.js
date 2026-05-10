import OpenAI from 'openai'
import { analyzeFinance } from './financeAnalyzer.js'

const hasOpenAIKey = () => {
  const key = process.env.OPENAI_API_KEY
  return Boolean(key && key.trim() && !key.includes('your-api-key'))
}

const buildFallbackInsights = (analysis) => [...(analysis.insights || []), ...(analysis.recommendations || [])].slice(0, 8)

const createClient = () => new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export const generateAIInsights = async ({ transactions, budget }) => {
  const analysis = analyzeFinance({ transactions, budget })
  const fallbackInsights = buildFallbackInsights(analysis)

  if (!hasOpenAIKey()) {
    return {
      provider: 'heuristic',
      insights: fallbackInsights,
      summary: analysis
    }
  }

  try {
    const client = createClient()
    const prompt = [
      'You are a personal finance assistant. Return 6-8 short actionable insights as a JSON array of strings.',
      'Keep the tone practical and specific. Do not wrap the JSON in markdown.',
      JSON.stringify({
        totalIncome: analysis.totalIncome,
        totalExpense: analysis.totalExpense,
        savings: analysis.savings,
        budgetRemaining: analysis.budgetRemaining,
        monthlyBudget: analysis.monthlyBudget,
        categoryBreakdown: analysis.categoryBreakdown.slice(0, 5),
        monthlyTrend: analysis.monthlyTrend.slice(-6),
        budgetBreakdown: analysis.budgetBreakdown.slice(0, 5)
      })
    ].join('\n')

    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You generate concise finance insights.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.4
    })

    const content = response.choices?.[0]?.message?.content || '[]'
    const parsed = JSON.parse(content)
    const insights = Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string' && item.trim()) : fallbackInsights

    return {
      provider: 'openai',
      insights: insights.slice(0, 8),
      summary: analysis
    }
  } catch (error) {
    return {
      provider: 'heuristic',
      insights: fallbackInsights,
      summary: analysis
    }
  }
}

export const predictExpense = async ({ transactions, budget }) => {
  const analysis = analyzeFinance({ transactions, budget })
  const predictedExpense = Number(analysis.predictedExpense || analysis.totalExpense || 0)
  const monthlyBudget = Number(analysis.monthlyBudget || 0)
  const budgetRisk = monthlyBudget > 0 ? predictedExpense > monthlyBudget : analysis.budgetRemaining < 0

  return {
    predictedExpense,
    confidence: analysis.confidence || 0,
    budgetRisk,
    recommendations: analysis.recommendations || [],
    summary: analysis
  }
}