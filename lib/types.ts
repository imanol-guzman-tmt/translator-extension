import type { DefinitionResult } from './providers/IDefinitionProvider';

/** Message sent from content script to background to request a definition. */
export interface GetDefinitionMessage {
  type: 'GET_DEFINITION';
  text: string;
  contextSentence?: string;
}

/** Message sent from content script to background to validate an API key. */
export interface ValidateApiKeyMessage {
  type: 'VALIDATE_API_KEY';
  providerId: string;
  apiKey: string;
}

export type ExtensionMessage = GetDefinitionMessage | ValidateApiKeyMessage;

export interface DefinitionSuccessResponse {
  success: true;
  result: DefinitionResult;
}

export interface DefinitionErrorResponse {
  success: false;
  errorMessage: string;
  errorType: string;
}

export type DefinitionResponse = DefinitionSuccessResponse | DefinitionErrorResponse;

export interface ValidateApiKeySuccessResponse {
  success: true;
  isValid: boolean;
}

export interface ValidateApiKeyErrorResponse {
  success: false;
  errorMessage: string;
}

export type ValidateApiKeyResponse =
  | ValidateApiKeySuccessResponse
  | ValidateApiKeyErrorResponse;
