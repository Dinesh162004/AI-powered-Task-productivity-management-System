import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const AI_TIMEOUT_MS = 15000;

function hasLiveAiKey() {
  return Boolean(env.ai.apiKey && env.ai.provider !== 'mock');
}

async function callOpenAICompatible(systemPrompt, userPrompt) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const response = await fetch(`${env.ai.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ai.apiKey}`,
      },
      body: JSON.stringify({
        model: env.ai.model,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown upstream error');
      throw new AppError(`External AI provider error (${response.status}): ${errorText.slice(0, 180)}`, 502);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new AppError('External AI provider returned an empty response.', 502);
    }
    return JSON.parse(content);
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AppError('AI request timed out. Please try again.', 504);
    }
    if (err instanceof AppError) throw err;
    throw new AppError(`Failed to communicate with AI provider: ${err.message}`, 502);
  } finally {
    clearTimeout(timeout);
  }
}

async function callGemini(systemPrompt, userPrompt) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  const model = env.ai.model || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.ai.apiKey)}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown upstream error');
      throw new AppError(`Gemini API error (${response.status}): ${errorText.slice(0, 180)}`, 502);
    }

    const data = await response.json();
    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      throw new AppError('Gemini API returned an empty response.', 502);
    }
    return JSON.parse(content);
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AppError('AI request timed out. Please try again.', 504);
    }
    if (err instanceof AppError) throw err;
    throw new AppError(`Failed to communicate with Gemini API: ${err.message}`, 502);
  } finally {
    clearTimeout(timeout);
  }
}

async function requestStructuredAI(systemPrompt, userPrompt) {
  if (env.ai.provider === 'gemini') {
    return callGemini(systemPrompt, userPrompt);
  }
  return callOpenAICompatible(systemPrompt, userPrompt);
}

// ============================================================================
// Documented Mock AI Service (used when AI_PROVIDER=mock or AI_API_KEY is unset)
// ============================================================================

function inferCategoryFromText(text, fallback = 'General') {
  const lower = text.toLowerCase();
  if (/(api|bug|code|react|node|db|mongo|deploy|test|feature|auth|backend|frontend|ui)/.test(lower)) {
    return 'Development';
  }
  if (/(study|read|learn|course|exam|notes|research|lecture|practice)/.test(lower)) {
    return 'Learning';
  }
  if (/(meeting|report|client|presentation|email|review|deck|sprint|proposal)/.test(lower)) {
    return 'Work';
  }
  if (/(gym|workout|doctor|grocer|clean|bill|pay|family|errand|health)/.test(lower)) {
    return 'Personal';
  }
  return fallback || 'General';
}

function inferPriorityFromText(text, fallback = 'medium') {
  const lower = text.toLowerCase();
  if (/(urgent|asap|critical|immediately|blocker|production|hotfix|today)/.test(lower)) {
    return 'urgent';
  }
  if (/(important|deadline|submit|interview|exam|release|launch|security)/.test(lower)) {
    return 'high';
  }
  if (/(someday|optional|nice to have|cleanup|refactor|later)/.test(lower)) {
    return 'low';
  }
  return fallback || 'medium';
}

function mockGenerateDescription({ title, category, priority, context }) {
  const detectedCategory = category && category !== 'General' ? category : inferCategoryFromText(title, category);
  const detectedPriority = priority || inferPriorityFromText(title);

  const contextNote = context ? ` Context considered: ${context.trim()}.` : '';
  const templates = {
    Development: `Implement "${title}" with clean modular structure, input validation, and edge-case handling.${contextNote} Verify functionality with targeted tests and review code before marking complete.`,
    Learning: `Complete focused study session for "${title}".${contextNote} Summarize key concepts in your own words and work through practical examples to solidify understanding.`,
    Work: `Prepare and execute "${title}" aligned with stakeholder expectations.${contextNote} Confirm deliverables, share progress updates, and archive final notes upon completion.`,
    Personal: `Plan and complete "${title}" smoothly without last-minute rush.${contextNote} Gather any required items ahead of time and allocate a dedicated time block.`,
    General: `Define the concrete outcome for "${title}", gather necessary resources, and execute step by step.${contextNote} Review the final result against your acceptance criteria before closing.`,
  };

  return {
    description: templates[detectedCategory] || templates.General,
    suggestedCategory: detectedCategory,
    suggestedPriority: detectedPriority,
    estimatedMinutes: detectedPriority === 'urgent' || detectedPriority === 'high' ? 60 : 45,
    provider: 'mock-ai',
    isMock: true,
  };
}

function mockBreakdownTask({ title, description, category }) {
  const lower = `${title} ${description}`.toLowerCase();
  const effectiveCategory = category && category !== 'General' ? category : inferCategoryFromText(lower);

  let steps;
  if (effectiveCategory === 'Development') {
    steps = [
      `Clarify requirements and acceptance criteria for "${title}"`,
      'Design data flow, component/module boundaries, and edge cases',
      'Implement core logic with proper validation and error handling',
      'Write or run tests to verify happy paths and failure states',
      'Review changes, clean up code, and update documentation',
    ];
  } else if (effectiveCategory === 'Learning') {
    steps = [
      `Gather core reading materials and references for "${title}"`,
      'Skim overview and outline the main concepts to master',
      'Study deeply in a focused 25–45 minute block and take concise notes',
      'Solve 2–3 hands-on exercises or explain concepts without notes',
      'Schedule a quick review session to reinforce retention',
    ];
  } else if (effectiveCategory === 'Work') {
    steps = [
      `Define the target deliverable and audience for "${title}"`,
      'Collect necessary data, inputs, or stakeholder feedback',
      'Create a structured first draft or execution plan',
      'Review for clarity, accuracy, and completeness',
      'Finalize, share with relevant teammates, and log next actions',
    ];
  } else {
    steps = [
      `Clarify the exact done state for "${title}"`,
      'List and gather any tools, links, or prerequisites needed',
      'Complete the primary action block without distractions',
      'Double-check details and wrap up any remaining loose ends',
    ];
  }

  return {
    steps: steps.map((stepTitle) => ({ title: stepTitle, completed: false })),
    tips: [
      'Start with the smallest concrete step to build momentum.',
      'Time-box the first step to 25 minutes to avoid overplanning.',
    ],
    provider: 'mock-ai',
    isMock: true,
  };
}

function mockProductivityInsights(tasks) {
  const now = new Date();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed');
  const active = tasks.filter((t) => t.status !== 'completed');
  const overdue = active.filter((t) => t.deadline && new Date(t.deadline) < now);
  const dueSoon = active.filter((t) => {
    if (!t.deadline) return false;
    const diffHours = (new Date(t.deadline) - now) / (1000 * 60 * 60);
    return diffHours >= 0 && diffHours <= 48;
  });
  const urgentOrHigh = active.filter((t) => t.priority === 'urgent' || t.priority === 'high');
  const missingDeadlines = active.filter((t) => !t.deadline);

  if (total === 0) {
    return {
      summary: 'Your workspace is fresh and ready. Add your first task with a priority and deadline to unlock personalized AI scheduling insights.',
      suggestions: [
        {
          type: 'getting-started',
          title: 'Start with 3 high-impact tasks',
          detail: 'Create your top 3 priorities for today and use "AI Break Into Steps" on any complex goal.',
        },
      ],
      focusTaskId: null,
      provider: 'mock-ai',
      isMock: true,
    };
  }

  const completionRate = Math.round((completed.length / total) * 100);
  const suggestions = [];

  if (overdue.length > 0) {
    suggestions.push({
      type: 'warning',
      title: `Resolve ${overdue.length} overdue ${overdue.length === 1 ? 'task' : 'tasks'} first`,
      detail: `"${overdue[0].title}" is past its deadline. Either complete it next or reschedule its deadline realistically.`,
    });
  }

  if (dueSoon.length > 0) {
    suggestions.push({
      type: 'deadline',
      title: `${dueSoon.length} ${dueSoon.length === 1 ? 'task is' : 'tasks are'} due within 48 hours`,
      detail: `Prioritize "${dueSoon[0].title}" today so upcoming deadlines stay comfortably on track.`,
    });
  }

  if (urgentOrHigh.length > 0) {
    const complexHigh = urgentOrHigh.find((t) => !t.subtasks || t.subtasks.length === 0) || urgentOrHigh[0];
    suggestions.push({
      type: 'focus',
      title: `Focus block recommendation: "${complexHigh.title}"`,
      detail:
        !complexHigh.subtasks || complexHigh.subtasks.length === 0
          ? 'This high-priority item has no subtasks yet. Break it into smaller steps to reduce friction.'
          : 'Tackle your highest-priority task during your peak energy window before checking low-priority items.',
    });
  }

  if (missingDeadlines.length >= 2) {
    suggestions.push({
      type: 'planning',
      title: `${missingDeadlines.length} active tasks have no deadline`,
      detail: 'Assign target dates to unscheduled tasks so they appear in your timeline and don’t linger indefinitely.',
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      type: 'momentum',
      title: 'Great workload balance!',
      detail: `You have completed ${completionRate}% of your tasks with no overdue items. Keep batching similar categories together.`,
    });
  }

  const focusCandidate = overdue[0] || dueSoon[0] || urgentOrHigh[0] || active[0] || null;

  return {
    summary:
      active.length === 0
        ? `All ${total} tasks are completed (${completionRate}%). Great work—plan your next milestone when ready.`
        : `You have ${active.length} active ${active.length === 1 ? 'task' : 'tasks'} (${completionRate}% completion rate)${overdue.length ? `, including ${overdue.length} overdue` : ''}.`,
    suggestions: suggestions.slice(0, 4),
    focusTaskId: focusCandidate ? String(focusCandidate._id) : null,
    provider: 'mock-ai',
    isMock: true,
  };
}

// ============================================================================
// Public AI Service Interface
// ============================================================================

export async function generateTaskDescription(input) {
  if (!hasLiveAiKey()) {
    return mockGenerateDescription(input);
  }

  const systemPrompt =
    'You are a productivity assistant. Return valid JSON with keys: description (concise 2-3 sentence actionable description), suggestedCategory (one short word like Development, Work, Learning, Personal, General), suggestedPriority (one of low, medium, high, urgent), estimatedMinutes (number).';
  const userPrompt = `Task title: "${input.title}"\nCurrent category: ${input.category || 'General'}\nCurrent priority: ${input.priority || 'medium'}\nExtra context: ${input.context || 'None'}`;

  const result = await requestStructuredAI(systemPrompt, userPrompt);
  return {
    description: String(result.description || '').trim(),
    suggestedCategory: String(result.suggestedCategory || input.category || 'General').trim(),
    suggestedPriority: ['low', 'medium', 'high', 'urgent'].includes(result.suggestedPriority)
      ? result.suggestedPriority
      : input.priority || 'medium',
    estimatedMinutes: Number(result.estimatedMinutes) || 45,
    provider: env.ai.provider,
    isMock: false,
  };
}

export async function breakdownTask(input) {
  if (!hasLiveAiKey()) {
    return mockBreakdownTask(input);
  }

  const systemPrompt =
    'You are a productivity coach. Break the task into 4-6 small, concrete, actionable steps. Return valid JSON with keys: steps (array of short strings) and tips (array of 1-2 short productivity tips).';
  const userPrompt = `Task title: "${input.title}"\nDescription: "${input.description || 'None'}"\nCategory: "${input.category || 'General'}"`;

  const result = await requestStructuredAI(systemPrompt, userPrompt);
  const steps = Array.isArray(result.steps)
    ? result.steps
        .map((s) => (typeof s === 'string' ? s : s?.title || ''))
        .filter(Boolean)
        .slice(0, 8)
        .map((title) => ({ title, completed: false }))
    : [];

  if (steps.length === 0) {
    throw new AppError('AI did not return actionable steps. Please try again.', 502);
  }

  return {
    steps,
    tips: Array.isArray(result.tips) ? result.tips.slice(0, 3).map(String) : [],
    provider: env.ai.provider,
    isMock: false,
  };
}

export async function generateProductivityInsights(tasks) {
  if (!hasLiveAiKey() || tasks.length === 0) {
    return mockProductivityInsights(tasks);
  }

  const compactTasks = tasks.slice(0, 25).map((t) => ({
    id: String(t._id),
    title: t.title,
    priority: t.priority,
    status: t.status,
    category: t.category,
    deadline: t.deadline,
    subtasksCount: t.subtasks?.length || 0,
  }));

  const systemPrompt =
    'You are an executive productivity assistant. Analyze the user tasks and return valid JSON with keys: summary (1-2 sentence overview), suggestions (array of up to 4 objects with keys: type [warning|deadline|focus|planning|momentum], title, detail), focusTaskId (string ID of best next task or null).';
  const userPrompt = `Current time: ${new Date().toISOString()}\nTasks:\n${JSON.stringify(compactTasks)}`;

  const result = await requestStructuredAI(systemPrompt, userPrompt);
  return {
    summary: String(result.summary || 'Review your highest-priority active tasks below.'),
    suggestions: Array.isArray(result.suggestions) ? result.suggestions.slice(0, 4) : [],
    focusTaskId: result.focusTaskId || null,
    provider: env.ai.provider,
    isMock: false,
  };
}

