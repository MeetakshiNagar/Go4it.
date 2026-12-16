/**
 * Provider-independent AI Company Research interface & structured error types.
 * Never treat an AI model as a source of truth and never invent facts when retrieval fails.
 */

export class ResearchProviderError extends Error {
  constructor(message, { code = 'PROVIDER_ERROR', statusCode = 500, details = null } = {}) {
    super(message);
    this.name = 'ResearchProviderError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ResearchProviderInterface {
  constructor(name) {
    this.name = name;
  }

  isConfigured() {
    return false;
  }

  getMissingConfigFields() {
    return [];
  }

  async structureRetrievedText(_input) {
    throw new ResearchProviderError(`structureRetrievedText not implemented by provider ${this.name}`, {
      code: 'NOT_IMPLEMENTED',
      statusCode: 501,
    });
  }
}
