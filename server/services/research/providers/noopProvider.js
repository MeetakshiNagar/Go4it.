import { ResearchProviderInterface } from './baseProvider.js';

/**
 * Local deterministic fallback provider when no external AI provider is configured.
 * Inspects existing record fields honestly without fabricating facts.
 */
export class NoopResearchProvider extends ResearchProviderInterface {
  constructor() {
    super('noop');
  }

  isConfigured() {
    return true;
  }

  async structureRetrievedText({ companyName, roleTitle, sourceUrl, existingData }) {
    const missingFields = [];
    if (!existingData?.compensationText) missingFields.push('compensationText');
    if (!existingData?.applicationDeadline) missingFields.push('applicationDeadline');
    if (!existingData?.eligibility?.minCgpa) missingFields.push('eligibility.minCgpa');
    if (!existingData?.hasAnalytics) missingFields.push('aggregateSelectionAnalytics');

    return {
      provider: this.name,
      mode: 'local-audit',
      structuredPayload: {
        companyName,
        roleTitle: roleTitle || null,
        officialSourceUrl: sourceUrl || null,
        note: 'Audited using local schema completeness check (no external AI API key required). External live web extraction requires configuring Azure AI Foundry or OpenRouter.',
      },
      missingFields,
      evidenceValidated: Boolean(sourceUrl),
    };
  }
}
