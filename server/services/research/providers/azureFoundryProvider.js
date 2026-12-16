import { ResearchProviderError, ResearchProviderInterface } from './baseProvider.js';

const DEFAULT_API_VERSION = '2025-01-01-preview';
const REQUEST_TIMEOUT_MS = 25000;

/**
 * Azure AI Foundry research provider targeting the user's GPT-4.1-mini deployment
 * (e.g., AZURE_AI_FOUNDRY_DEPLOYMENT=go4it-research).
 *
 * Supports Azure OpenAI / Cognitive Services resource endpoints, Azure AI Foundry
 * project endpoints, /openai/v1, /models, or full Target URI chat/completions URLs,
 * authenticating with the `api-key` header.
 */
export class AzureFoundryResearchProvider extends ResearchProviderInterface {
  constructor() {
    super('azure-ai-foundry');
    this.endpoint = (process.env.AZURE_AI_FOUNDRY_ENDPOINT || '').trim();
    this.apiKey = (process.env.AZURE_AI_FOUNDRY_API_KEY || '').trim();
    this.deployment = (process.env.AZURE_AI_FOUNDRY_DEPLOYMENT || '').trim();
    this.apiVersion = (process.env.AZURE_AI_FOUNDRY_API_VERSION || DEFAULT_API_VERSION).trim();
  }

  getMissingConfigFields() {
    const missing = [];
    if (!this.endpoint) missing.push('AZURE_AI_FOUNDRY_ENDPOINT');
    if (!this.apiKey) missing.push('AZURE_AI_FOUNDRY_API_KEY');
    if (!this.deployment) missing.push('AZURE_AI_FOUNDRY_DEPLOYMENT');
    return missing;
  }

  isConfigured() {
    return this.getMissingConfigFields().length === 0;
  }

  resolveRequestConfig() {
    let parsedUrl;
    try {
      parsedUrl = new URL(this.endpoint);
    } catch {
      throw new ResearchProviderError(
        'AZURE_AI_FOUNDRY_ENDPOINT must be a valid URL starting with https://.',
        { code: 'INVALID_ENDPOINT', statusCode: 400 }
      );
    }

    if (!['https:', 'http:'].includes(parsedUrl.protocol)) {
      throw new ResearchProviderError(
        'AZURE_AI_FOUNDRY_ENDPOINT must use the https:// protocol.',
        { code: 'INVALID_ENDPOINT', statusCode: 400 }
      );
    }

    const cleanPath = parsedUrl.pathname.replace(/\/+$/, '');
    const apiVersion = parsedUrl.searchParams.get('api-version') || this.apiVersion;

    // Case 1: Full Target URI copied directly from Azure AI Foundry portal
    if (cleanPath.endsWith('/chat/completions')) {
      const target = new URL(parsedUrl.toString());
      if (target.pathname.includes('{deployment-name}')) {
        target.pathname = target.pathname.replace('{deployment-name}', encodeURIComponent(this.deployment));
      }
      const isV1Endpoint = target.pathname.includes('/openai/v1/');
      if (!isV1Endpoint && !target.searchParams.has('api-version')) {
        target.searchParams.set('api-version', apiVersion);
      }
      return {
        requestUrl: target.toString(),
        includeModelInBody: target.pathname.includes('/openai/v1/') || target.pathname.includes('/models/'),
      };
    }

    // Case 2: Azure AI Foundry /openai/v1 base URL
    if (cleanPath.endsWith('/openai/v1')) {
      return {
        requestUrl: `${parsedUrl.origin}${cleanPath}/chat/completions`,
        includeModelInBody: true,
      };
    }

    // Case 3: Azure AI Model Inference /models endpoint
    if (cleanPath.endsWith('/models')) {
      return {
        requestUrl: `${parsedUrl.origin}${cleanPath}/chat/completions?api-version=${encodeURIComponent(apiVersion)}`,
        includeModelInBody: true,
      };
    }

    // Case 4: Resource root or Foundry project URL -> standard Azure OpenAI deployment path
    return {
      requestUrl: `${parsedUrl.origin}/openai/deployments/${encodeURIComponent(
        this.deployment
      )}/chat/completions?api-version=${encodeURIComponent(apiVersion)}`,
      includeModelInBody: false,
    };
  }

  parseJsonContent(rawContent) {
    if (!rawContent || typeof rawContent !== 'string') {
      throw new ResearchProviderError('Azure AI Foundry returned an empty completion payload.', {
        code: 'INVALID_RESPONSE',
        statusCode: 502,
      });
    }

    const stripped = rawContent
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(stripped);
    } catch {
      throw new ResearchProviderError(
        'Azure AI Foundry returned a response that could not be parsed as valid JSON.',
        { code: 'INVALID_RESPONSE', statusCode: 502 }
      );
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new ResearchProviderError(
        'Azure AI Foundry returned an unexpected JSON structure (expected an object).',
        { code: 'INVALID_RESPONSE', statusCode: 502 }
      );
    }

    return parsed;
  }

  sanitizeSourceUrlList(urls, allowedSet) {
    if (!Array.isArray(urls)) return [];
    const cleaned = [];
    for (const u of urls) {
      if (typeof u !== 'string') continue;
      const trimmed = u.trim();
      if (!/^https?:\/\//i.test(trimmed)) continue;
      if (allowedSet.size === 0 || allowedSet.has(trimmed)) {
        cleaned.push(trimmed);
      }
    }
    return Array.from(new Set(cleaned));
  }

  async structureRetrievedText({
    companyName,
    roleTitle,
    sourceUrl,
    specificOpportunityUrls = [],
    generalCompanyUrls = [],
    sourceUrls = [],
    rawText,
    sourceRecords = [],
    existingData = {},
  }) {
    const missingConfig = this.getMissingConfigFields();
    if (missingConfig.length > 0) {
      throw new ResearchProviderError(
        `Azure AI Foundry credentials are incomplete. Missing environment variable(s): ${missingConfig.join(', ')}.`,
        {
          code: 'MISSING_CREDENTIALS',
          statusCode: 503,
          details: { missingEnvVars: missingConfig },
        }
      );
    }

    const { requestUrl, includeModelInBody } = this.resolveRequestConfig();

    const requestBody = {
      temperature: 0,
      max_tokens: 1100,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: [
            'You are a strict career research structuring assistant for Go4it.',
            'Extract ONLY facts explicitly supported by the supplied role description text and documented sources.',
            'NEVER assume or copy unverified fields; NEVER fabricate company details, academic years, degrees, branches, graduation years, CGPA cutoffs, deadlines, compensation, or selection statistics.',
            'Distinguish specific official opportunity URLs from general company careers pages; a general company careers page alone does NOT verify vacancy-specific eligibility or deadlines.',
            'If a field is not explicitly stated in the supplied text/sources, set its value to null and include the field name in "unavailableFields".',
            'Never invent new URLs; only reference URLs from the supplied documented sources.',
            'Always return a valid JSON object with exactly these keys:',
            '{',
            '  "companyName": string,',
            '  "roleTitle": string | null,',
            '  "officialSourceUrl": string | null,',
            '  "eligibilitySummary": {',
            '    "academicYears": string[] | null,',
            '    "degrees": string[] | null,',
            '    "branches": string[] | null,',
            '    "graduationYears": number[] | null,',
            '    "minCgpa": number | null,',
            '    "cgpaScale": string | null',
            '  },',
            '  "requiredSkills": string[] | null,',
            '  "compensationText": string | null,',
            '  "durationText": string | null,',
            '  "applicationDeadline": string | null,',
            '  "selectionStatisticsNote": string,',
            '  "unavailableFields": string[],',
            '  "fieldEvidence": {',
            '    "<fieldName>": { "supportedByUrls": string[], "evidenceNote": string }',
            '  },',
            '  "sourceNotes": string',
            '}',
          ].join('\n'),
        },
        {
          role: 'user',
          content: JSON.stringify({
            companyName,
            roleTitle,
            primarySpecificOpportunityUrl: sourceUrl,
            specificOpportunityUrls,
            generalCompanyUrls,
            documentedSources: sourceRecords,
            noteAboutManuallyEnteredFields:
              'Treat existingManuallyEnteredFields strictly as user-provided context for comparison; DO NOT treat them as source-verified unless explicitly stated in sourceText or documentedSources.',
            existingManuallyEnteredFields: existingData,
            sourceText: rawText,
          }),
        },
      ],
    };

    if (includeModelInBody) {
      requestBody.model = this.deployment;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response;
    try {
      response = await fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': this.apiKey,
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new ResearchProviderError(
          `Azure AI Foundry request timed out after ${REQUEST_TIMEOUT_MS / 1000}s.`,
          { code: 'TIMEOUT', statusCode: 504 }
        );
      }
      throw new ResearchProviderError(
        `Failed to reach Azure AI Foundry endpoint: ${err?.message || 'Network error'}`,
        { code: 'NETWORK_ERROR', statusCode: 502 }
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      let errorDetail = '';
      try {
        const errBody = await response.json();
        errorDetail = errBody?.error?.message || errBody?.message || '';
      } catch {
        errorDetail = '';
      }

      if (response.status === 401 || response.status === 403) {
        throw new ResearchProviderError(
          `Azure AI Foundry authentication failed (${response.status}). Verify AZURE_AI_FOUNDRY_API_KEY and resource permissions.${
            errorDetail ? ` Detail: ${errorDetail}` : ''
          }`,
          { code: 'AUTH_ERROR', statusCode: 502 }
        );
      }

      if (response.status === 404) {
        throw new ResearchProviderError(
          `Azure AI Foundry deployment or endpoint not found (404). Verify AZURE_AI_FOUNDRY_ENDPOINT and AZURE_AI_FOUNDRY_DEPLOYMENT (${this.deployment}).${
            errorDetail ? ` Detail: ${errorDetail}` : ''
          }`,
          { code: 'DEPLOYMENT_NOT_FOUND', statusCode: 502 }
        );
      }

      if (response.status === 429) {
        const retryAfter = response.headers.get('retry-after');
        throw new ResearchProviderError(
          `Azure AI Foundry rate limit exceeded (429).${
            retryAfter ? ` Retry after ${retryAfter}s.` : ' Please wait and try again.'
          }${errorDetail ? ` Detail: ${errorDetail}` : ''}`,
          { code: 'RATE_LIMITED', statusCode: 429, details: { retryAfter } }
        );
      }

      throw new ResearchProviderError(
        `Azure AI Foundry request failed with status ${response.status}.${
          errorDetail ? ` Detail: ${errorDetail}` : ''
        }`,
        { code: 'UPSTREAM_ERROR', statusCode: 502 }
      );
    }

    let apiPayload;
    try {
      apiPayload = await response.json();
    } catch {
      throw new ResearchProviderError('Azure AI Foundry returned a non-JSON HTTP response.', {
        code: 'INVALID_RESPONSE',
        statusCode: 502,
      });
    }

    const firstChoice = apiPayload?.choices?.[0];
    if (!firstChoice) {
      throw new ResearchProviderError('Azure AI Foundry response contained no completion choices.', {
        code: 'INVALID_RESPONSE',
        statusCode: 502,
      });
    }

    if (firstChoice.finish_reason === 'content_filter') {
      throw new ResearchProviderError('Azure AI Foundry content filter blocked the completion.', {
        code: 'CONTENT_FILTERED',
        statusCode: 502,
      });
    }

    const structuredPayload = this.parseJsonContent(firstChoice.message?.content);
    const allowedSourceSet = new Set(sourceUrls);

    const sanitizedFieldEvidence = {};
    if (structuredPayload.fieldEvidence && typeof structuredPayload.fieldEvidence === 'object') {
      for (const [fieldKey, ev] of Object.entries(structuredPayload.fieldEvidence)) {
        if (!ev || typeof ev !== 'object') continue;
        sanitizedFieldEvidence[fieldKey] = {
          supportedByUrls: this.sanitizeSourceUrlList(ev.supportedByUrls, allowedSourceSet),
          evidenceNote: typeof ev.evidenceNote === 'string' ? ev.evidenceNote : '',
        };
      }
    }

    const modelUnavailableFields = Array.isArray(structuredPayload.unavailableFields)
      ? structuredPayload.unavailableFields.filter((item) => typeof item === 'string' && item.trim())
      : [];

    const validSpecificUrl =
      specificOpportunityUrls.length > 0
        ? specificOpportunityUrls[0]
        : null;

    return {
      provider: this.name,
      deployment: this.deployment,
      mode: 'azure-ai-foundry',
      structuredPayload: {
        ...structuredPayload,
        companyName: structuredPayload.companyName || companyName,
        officialSourceUrl: validSpecificUrl || sourceUrl || null,
        specificOpportunityUrls,
        generalCompanyUrls,
        preservedSourceUrls: sourceUrls,
        fieldEvidence: sanitizedFieldEvidence,
      },
      missingFields: modelUnavailableFields,
      evidenceValidated: specificOpportunityUrls.length > 0,
    };
  }
}
