/**
 * AI Evaluation & Quality Assurance Engine
 * Supports:
 * 1) Built-in deterministic TVET Heuristic Evaluator (works 100% offline on GitHub Pages)
 * 2) Optional OpenAI-Compatible / LLM REST Endpoint (user-configured API key in localStorage)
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

    let result;
    if (settings.aiProvider === 'openai_compatible' && (settings.aiApiKey || '').trim()) {
      result = await this.callExternalLLM(program, gaps, opportunities, settings);
    } else {
      result = await this.runHeuristicEngine(program, gaps, opportunities, settings);
    }

    // Enforce Human-in-the-Loop (HITL) safeguard: AI can NEVER set humanVerified = true
    result.humanVerified = false;
    result.verifiedBy = null;
    result.verifiedAt = null;
    result.qaNotes = 'AI advisory evaluation complete. Mandatory Human QA verification required before finalization.';

    return result;
  }

  async runHeuristicEngine(program, gaps, opportunities, settings) {
    await new Promise(r => setTimeout(r, 350));

    let score = 40;
    const strengths = [];
    const recommendations = [];

    if ((program.currentQualificationBaseline || '').length > 45 && (program.industrySkillDemands || '').length > 45) {
      score += 12;
      strengths.push('Comprehensive comparison between existing qualification baseline and emerging industry demands.');
    } else {
      recommendations.push('Expand descriptions of current qualification limits and specific industry skill demands.');
    }

    const combinedCorpus = `${program.industrySkillDemands || ''} ${program.learnerProfile || ''} ${gaps.map(g => g.title + ' ' + g.desiredState).join(' ')} ${opportunities.map(o => o.title + ' ' + o.description).join(' ')}`.toLowerCase();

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

    if (gaps.length >= 3) {
      score += 10;
      strengths.push(`Identified ${gaps.length} structured capability & delivery gaps across qualification and learner needs.`);
    } else {
      recommendations.push('Map at least 3 distinct gaps covering competency, technology, and learner access.');
    }

    if (opportunities.length >= settings.minOpportunities && opportunities.length <= settings.maxOpportunities) {
      score += 12;
      strengths.push(`Meets workshop target of ${settings.minOpportunities}–${settings.maxOpportunities} prioritized innovation opportunities (${opportunities.length} defined).`);
    } else if (opportunities.length < settings.minOpportunities) {
      recommendations.push(`Workshop requires ${settings.minOpportunities}–${settings.maxOpportunities} innovation opportunities (currently ${opportunities.length}).`);
    } else {
      recommendations.push(`Prioritize down to ${settings.minOpportunities}–${settings.maxOpportunities} highest-impact opportunities (currently ${opportunities.length}).`);
    }

    const ps = program.problemStatement || {};
    const filledSections = ['coreProblem', 'targetLearners', 'industryDriver', 'proposedIntervention', 'expectedOutcomes']
      .filter(k => (ps[k] || '').trim().length >= 25).length;

    if (filledSections === 5) {
      score += 10;
      strengths.push('One-page Problem Statement is fully articulated with measurable intervention outcomes.');
    } else {
      recommendations.push(`Complete all 5 sections of the One-Page Problem Statement (${filledSections}/5 sections meet detail threshold).`);
    }

    if (recommendations.length === 0) {
      recommendations.push('Ready for Human QA Evaluator validation of institutional resource feasibility and industry partner sign-off.');
    }

    return {
      score: Math.min(100, score),
      evaluatedAt: new Date().toISOString(),
      engine: 'Built-in TVET Heuristic Evaluator v1.0',
      strengths,
      recommendations
    };
  }

  async callExternalLLM(program, gaps, opportunities, settings) {
    const promptPayload = {
      program: {
        code: program.code,
        title: program.title,
        baseline: program.currentQualificationBaseline,
        industryDemands: program.industrySkillDemands,
        learnerProfile: program.learnerProfile,
        problemStatement: program.problemStatement
      },
      gaps: gaps.map(g => ({ category: g.category, title: g.title, current: g.currentState, desired: g.desiredState })),
      opportunities: opportunities.map(o => ({ title: o.title, mode: o.learningMode, pillar: o.themePillar, impact: o.impactScore, feasibility: o.feasibilityScore }))
    };

    const response = await fetch(settings.aiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.aiApiKey.trim()}`
      },
      body: JSON.stringify({
        model: settings.aiModel || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: 'You are a TVET Curriculum & Innovation QA Evaluator assessing a Gap Mapping workshop submission based on "TVET in the Future of Work" (Industry 4.0, Green & Digital Economy, Competency-Based TVET, Flexible Learning Modes, 3-5 Innovation Opportunities, and a One-Page Problem Statement). Respond ONLY in valid JSON with keys: {"score": number (0-100), "strengths": string[], "recommendations": string[]}.'
          },
          {
            role: 'user',
            content: JSON.stringify(promptPayload)
          }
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
      engine: `External LLM (${settings.aiModel})`,
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : ['AI evaluation completed.'],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : ['Proceed to Human QA review.']
    };
  }
}

window.aiEvaluator = new AIEvaluatorService();
