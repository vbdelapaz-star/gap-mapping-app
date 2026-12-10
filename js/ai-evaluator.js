/**
 * AI Evaluation & Quality Assurance Engine (Grounded with Reference Library)
 * Supports:
 * 1) Built-in deterministic TVET Heuristic Evaluator (offline-ready + Reference Library grounding)
 * 2) External OpenAI-Compatible REST API (OpenAI, Gemini OpenAI endpoint, OpenRouter, Groq, Ollama)
 * 3) Native Anthropic Claude Messages API (direct browser access)
 * STRICT RULE: AI output is strictly advisory; human intervention is mandatory for finalization.
 */

class AIEvaluatorService {
  async evaluateProgram(program, gaps, opportunities, settings) {
    if (!program) {
      throw new Error('No program selected for evaluation.');
    }
    if (!settings.aiEnabled) {
      throw new Error('AI Evaluation module is disabled in System Admin settings.');
    }

    const libContext = window.libraryStore
      ? await window.libraryStore.buildEvaluationContext(program.id, 4500)
      : { docs: [], units: [], keywords: [], contextExcerpt: '' };

    const hasKey = (settings.aiApiKey || '').trim().length > 0;
    let result;

    if (settings.aiProvider === 'anthropic' && hasKey) {
      result = await this.callAnthropicLLM(program, gaps, opportunities, settings, libContext);
    } else if (settings.aiProvider === 'openai_compatible' && hasKey) {
      result = await this.callExternalLLM(program, gaps, opportunities, settings, libContext);
    } else {
      result = await this.runHeuristicEngine(program, gaps, opportunities, settings, libContext);
    }

    // Enforce Human-in-the-Loop (HITL) safeguard: AI can NEVER set humanVerified = true
    result.humanVerified = false;
    result.verifiedBy = null;
    result.verifiedAt = null;
    result.referencedDocs = libContext.docs.map(d => `${d.code} - ${d.title}`);
    result.qaNotes = 'AI advisory evaluation complete. Mandatory Human QA verification required before finalization.';

    return result;
  }

  async runHeuristicEngine(program, gaps, opportunities, settings, libContext) {
    await new Promise(r => setTimeout(r, 350));

    let score = 35;
    const strengths = [];
    const recommendations = [];

    // 1. Baseline vs. Industry Demand depth (+12 pts)
    if ((program.currentQualificationBaseline || '').length > 45 && (program.industrySkillDemands || '').length > 45) {
      score += 12;
      strengths.push('Comprehensive comparison between existing qualification baseline and emerging industry demands.');
    } else {
      recommendations.push('Expand descriptions of current qualification limits and specific industry skill demands.');
    }

    // 2. Theme Paper 4 Pillars (+24 pts)
    const combinedCorpus = `${program.currentQualificationBaseline || ''} ${program.industrySkillDemands || ''} ${program.learnerProfile || ''} ${gaps.map(g => g.title + ' ' + g.currentState + ' ' + g.desiredState).join(' ')} ${opportunities.map(o => o.title + ' ' + o.description).join(' ')}`.toLowerCase();

    const pillars = [
      { key: 'Industry 4.0 / Automation', regex: /(industry 4\.0|iiot|iot|automation|robotics|digital twin|plc|smart|sensor|ai)/ },
      { key: 'Green Economy & Sustainability', regex: /(green|solar|renewable|energy|carbon|efficiency|waste|circular|sustainability|vfd)/ },
      { key: 'Competency-Based TVET', regex: /(competenc|micro-credential|badge|rpl|assessment|mastery|modular)/ },
      { key: 'Flexible Learning Modes', regex: /(blended|online|modular|distance|asynchronous|mobile|weekend|remote)/ }
    ];

    let pillarHits = 0;
    pillars.forEach(p => {
      if (p.regex.test(combinedCorpus)) {
        pillarHits++;
      } else {
        recommendations.push(`Consider strengthening alignment with theme pillar: "${p.key}".`);
      }
    });
    score += pillarHits * 6;
    if (pillarHits >= 3) {
      strengths.push(`Strong alignment across ${pillarHits}/4 core pillars of "TVET in the Future of Work".`);
    }

    // 3. Reference Library & National Qualification Standard Grounding (+10 pts)
    if (libContext.docs.length > 0 && libContext.keywords.length > 0) {
      const matchedKeywords = libContext.keywords.filter(kw => combinedCorpus.includes(kw));
      const coverageRatio = matchedKeywords.length / libContext.keywords.length;
      if (coverageRatio >= 0.25) {
        score += 10;
        strengths.push(`Grounded against ${libContext.docs.length} Reference Library standard(s) (${Math.round(coverageRatio * 100)}% competency keyword coverage: ${matchedKeywords.slice(0, 5).join(', ')}).`);
      } else {
        score += 4;
        recommendations.push(`Low alignment (${Math.round(coverageRatio * 100)}%) with uploaded Reference Library standards (${libContext.docs.map(d => d.code).join(', ')}). Incorporate specific standard terms: ${libContext.keywords.slice(0, 6).join(', ')}.`);
      }
    } else {
      recommendations.push('Upload National Qualification Standards (TRs) into the Reference Library for automated regulatory benchmarking.');
    }

    // 4. Gap Mapping Completeness (+9 pts)
    if (gaps.length >= 3) {
      score += 9;
      strengths.push(`Identified ${gaps.length} structured capability & delivery gaps across qualification and learner needs.`);
    } else {
      recommendations.push('Map at least 3 distinct gaps covering competency, technology, and learner access.');
    }

    // 5. Workshop 3-5 Innovation Opportunities Target (+10 pts)
    if (opportunities.length >= settings.minOpportunities && opportunities.length <= settings.maxOpportunities) {
      score += 10;
      strengths.push(`Meets workshop target of ${settings.minOpportunities}–${settings.maxOpportunities} prioritized innovation opportunities (${opportunities.length} defined).`);
    } else if (opportunities.length < settings.minOpportunities) {
      recommendations.push(`Workshop requires ${settings.minOpportunities}–${settings.maxOpportunities} innovation opportunities (currently ${opportunities.length}).`);
    } else {
      recommendations.push(`Prioritize down to ${settings.minOpportunities}–${settings.maxOpportunities} highest-impact opportunities (currently ${opportunities.length}).`);
    }

    // 6. One-Page Problem Statement Completeness (+10 pts)
    const ps = program.problemStatement || {};
    const filledSections = ['coreProblem', 'targetLearners', 'industryDriver', 'proposedIntervention', 'expectedOutcomes']
      .filter(k => (ps[k] || '').trim().length >= 25).length;

    if (filledSections === 5) {
      score += 10;
      strengths.push('One-page Problem Statement is fully articulated with measurable intervention outcomes.');
    } else {
      recommendations.push(`Complete all 5 sections of the One-Page Problem Statement (${filledSections}/5 sections meet detail threshold).`);
    }

    return {
      score: Math.min(100, score),
      evaluatedAt: new Date().toISOString(),
      engine: libContext.docs.length > 0
        ? `TVET Heuristic Evaluator v1.1 + ${libContext.docs.length} Library Standard(s)`
        : 'Built-in TVET Heuristic Evaluator v1.1',
      strengths,
      recommendations
    };
  }

  buildPromptPayload(program, gaps, opportunities, libContext) {
    return {
      program: {
        code: program.code,
        title: program.title,
        baseline: program.currentQualificationBaseline,
        industryDemands: program.industrySkillDemands,
        learnerProfile: program.learnerProfile,
        problemStatement: program.problemStatement
      },
      gaps: gaps.map(g => ({ category: g.category, title: g.title, current: g.currentState, desired: g.desiredState })),
      opportunities: opportunities.map(o => ({ title: o.title, mode: o.learningMode, pillar: o.themePillar, impact: o.impactScore, feasibility: o.feasibilityScore })),
      referenceStandardsExcerpt: libContext.contextExcerpt || 'None uploaded.'
    };
  }

  getSystemInstruction() {
    return 'You are a TVET Curriculum & Innovation QA Evaluator assessing a Gap Mapping workshop submission based on "TVET in the Future of Work" (Industry 4.0, Green & Digital Economy, Competency-Based TVET, Flexible Learning Modes, 3-5 Innovation Opportunities, and a One-Page Problem Statement) AND any provided referenceStandardsExcerpt (National Qualification Standards / Training Regulations). Respond ONLY in valid JSON with keys: {"score": number (0-100), "strengths": string[], "recommendations": string[]}.';
  }

  async callExternalLLM(program, gaps, opportunities, settings, libContext) {
    const promptPayload = this.buildPromptPayload(program, gaps, opportunities, libContext);
    const endpoint = (settings.aiEndpoint || '').trim() || 'https://api.openai.com/v1/chat/completions';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.aiApiKey.trim()}`
      },
      body: JSON.stringify({
        model: settings.aiModel || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          { role: 'system', content: this.getSystemInstruction() },
          { role: 'user', content: JSON.stringify(promptPayload) }
        ]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`External AI API Error (${response.status}): ${errText.slice(0, 180)}`);
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content || '{}';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      throw new Error('External AI returned non-JSON response. Switch to Built-in Heuristic Engine or verify model output.');
    }

    return {
      score: Math.min(100, Math.max(0, Number(parsed.score) || 75)),
      evaluatedAt: new Date().toISOString(),
      engine: `External LLM (${settings.aiModel || 'gpt-4o-mini'}) + ${libContext.docs.length} Library Standard(s)`,
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : ['AI evaluation completed.'],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : ['Proceed to Human QA review.']
    };
  }

  async callAnthropicLLM(program, gaps, opportunities, settings, libContext) {
    const promptPayload = this.buildPromptPayload(program, gaps, opportunities, libContext);
    const endpoint = (settings.aiEndpoint || '').includes('anthropic.com')
      ? settings.aiEndpoint.trim()
      : 'https://api.anthropic.com/v1/messages';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': settings.aiApiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: settings.aiModel || 'claude-sonnet-4-6',
        max_tokens: 1024,
        temperature: 0.2,
        system: this.getSystemInstruction(),
        messages: [
          { role: 'user', content: JSON.stringify(promptPayload) }
        ]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Anthropic API Error (${response.status}): ${errText.slice(0, 180)}`);
    }

    const data = await response.json();
    const rawText = data.content?.[0]?.text || '{}';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      throw new Error('Anthropic returned non-JSON response. Switch to Built-in Heuristic Engine or verify model output.');
    }

    return {
      score: Math.min(100, Math.max(0, Number(parsed.score) || 75)),
      evaluatedAt: new Date().toISOString(),
      engine: `Anthropic Claude (${settings.aiModel || 'claude-sonnet-4-6'}) + ${libContext.docs.length} Library Standard(s)`,
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : ['AI evaluation completed.'],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : ['Proceed to Human QA review.']
    };
  }
}

window.aiEvaluator = new AIEvaluatorService();
