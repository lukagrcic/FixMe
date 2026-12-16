/** Jezički model (Gemini ili mock) koji koriste servisi. */
export const LANGUAGE_MODEL = Symbol('LANGUAGE_MODEL');
/** Podešavanja AI-ja pročitana iz .env. */
export const AI_CONFIG = Symbol('AI_CONFIG');

export interface AiConfig {
  /** true kad nema API ključa ili je AI_MOCK=true: vraćaju se unapred zadati odgovori. */
  mock: boolean;
  modelId: string;
}
